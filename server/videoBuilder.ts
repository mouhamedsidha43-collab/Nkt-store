import {execFile} from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {promisify} from 'util';

const execFileAsync = promisify(execFile);

const SAMPLE_RATE = 48000;

function dbToGain(db: number): number {
  return Math.pow(10, db / 20);
}

interface WavData {
  sampleRate: number;
  channels: number;
  samples: Float32Array;
}

/**
 * Parses any valid PCM WAV buffer (including non-standard chunks before `data`) into mono Float32Array samples.
 */
function parseWavBuffer(buf: Buffer): WavData {
  if (buf.length < 44 || buf.toString('ascii', 0, 4) !== 'RIFF') {
    throw new Error('Invalid WAV header');
  }
  let channels = 1;
  let sampleRate = 24000;
  let bitsPerSample = 16;
  let dataStart = -1;
  let dataSize = 0;

  let offset = 12;
  while (offset + 8 <= buf.length) {
    const chunkId = buf.toString('ascii', offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);
    const bodyStart = offset + 8;

    if (chunkId === 'fmt ') {
      if (chunkSize >= 16 && bodyStart + 16 <= buf.length) {
        channels = buf.readUInt16LE(bodyStart + 2);
        sampleRate = buf.readUInt32LE(bodyStart + 4);
        bitsPerSample = buf.readUInt16LE(bodyStart + 14);
      }
    } else if (chunkId === 'data') {
      dataStart = bodyStart;
      dataSize = Math.min(chunkSize, buf.length - bodyStart);
      break;
    }

    offset = bodyStart + chunkSize + (chunkSize % 2);
  }

  if (dataStart < 0 || dataSize <= 0) {
    throw new Error('Missing WAV data chunk');
  }

  const bytesPerSample = Math.max(1, bitsPerSample / 8);
  const totalFrames = Math.floor(dataSize / (bytesPerSample * channels));
  const mono = new Float32Array(totalFrames);

  for (let i = 0; i < totalFrames; i++) {
    let sum = 0;
    for (let ch = 0; ch < channels; ch++) {
      const pos = dataStart + (i * channels + ch) * bytesPerSample;
      if (bitsPerSample === 16) {
        sum += buf.readInt16LE(pos) / 32768;
      } else if (bitsPerSample === 32) {
        sum += buf.readFloatLE(pos);
      } else if (bitsPerSample === 24) {
        const b0 = buf[pos];
        const b1 = buf[pos + 1];
        const b2 = buf[pos + 2];
        let val = b0 | (b1 << 8) | (b2 << 16);
        if (val & 0x800000) val |= ~0xffffff;
        sum += val / 8388608;
      } else {
        sum += (buf.readUInt8(pos) - 128) / 128;
      }
    }
    mono[i] = sum / channels;
  }

  return {sampleRate, channels, samples: mono};
}

function resampleMono(
  input: Float32Array,
  fromRate: number,
  toRate: number
): Float32Array {
  if (fromRate === toRate) return input;
  const ratio = fromRate / toRate;
  const outLen = Math.max(1, Math.floor(input.length / ratio));
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const srcIdx = i * ratio;
    const i0 = Math.floor(srcIdx);
    const i1 = Math.min(input.length - 1, i0 + 1);
    const frac = srcIdx - i0;
    out[i] = input[i0] * (1 - frac) + input[i1] * frac;
  }
  return out;
}

interface VoiceSegment {
  startSec: number;
  endSec: number;
}

function detectSegmentsMono(
  samples: Float32Array,
  sr: number,
  expectedCount = 7
): VoiceSegment[] {
  const duration = samples.length / sr;
  const winSize = Math.floor(sr * 0.02);
  const totalWindows = Math.floor(samples.length / winSize);
  const rmsArr = new Float32Array(totalWindows);

  for (let w = 0; w < totalWindows; w++) {
    let sum = 0;
    const base = w * winSize;
    for (let i = 0; i < winSize; i++) {
      const s = samples[base + i];
      sum += s * s;
    }
    rmsArr[w] = Math.sqrt(sum / winSize);
  }

  const threshold = 0.011;
  const minSilenceWindows = 14;
  const raw: VoiceSegment[] = [];
  let inSpeech = false;
  let segStart = 0;
  let silenceRun = 0;

  for (let w = 0; w < totalWindows; w++) {
    if (rmsArr[w] >= threshold) {
      if (!inSpeech) {
        inSpeech = true;
        segStart = Math.max(0, w - 2);
      }
      silenceRun = 0;
    } else if (inSpeech) {
      silenceRun++;
      if (silenceRun >= minSilenceWindows) {
        const endW = Math.min(totalWindows, w - silenceRun + 4);
        if (endW - segStart >= 12) {
          raw.push({
            startSec: (segStart * winSize) / sr,
            endSec: (endW * winSize) / sr,
          });
        }
        inSpeech = false;
        silenceRun = 0;
      }
    }
  }

  if (inSpeech) {
    raw.push({
      startSec: (segStart * winSize) / sr,
      endSec: duration,
    });
  }

  if (raw.length === expectedCount) return raw;

  if (raw.length > expectedCount) {
    const merged = [...raw];
    while (merged.length > expectedCount) {
      let minIdx = 0;
      let minGap = Infinity;
      for (let i = 0; i < merged.length - 1; i++) {
        const gap = merged[i + 1].startSec - merged[i].endSec;
        if (gap < minGap) {
          minGap = gap;
          minIdx = i;
        }
      }
      merged.splice(minIdx, 2, {
        startSec: merged[minIdx].startSec,
        endSec: merged[minIdx + 1].endSec,
      });
    }
    return merged;
  }

  const activeStart = raw[0]?.startSec ?? 0;
  const activeEnd = raw[raw.length - 1]?.endSec ?? duration;
  const weights = [0.12, 0.14, 0.14, 0.14, 0.18, 0.14, 0.14];
  const span = Math.max(1, activeEnd - activeStart);
  const out: VoiceSegment[] = [];
  let cursor = activeStart;
  for (let i = 0; i < expectedCount; i++) {
    const d = span * weights[i];
    out.push({startSec: cursor, endSec: Math.min(duration, cursor + d)});
    cursor += d;
  }
  return out;
}

function encodeStereoWav(
  left: Float32Array,
  right: Float32Array,
  sr = SAMPLE_RATE
): Buffer {
  const numFrames = left.length;
  const dataSize = numFrames * 4; // 2 channels * 16-bit
  const buf = Buffer.allocUnsafe(44 + dataSize);

  buf.write('RIFF', 0, 4, 'ascii');
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8, 4, 'ascii');
  buf.write('fmt ', 12, 4, 'ascii');
  buf.writeUInt32LE(16, 16); // PCM
  buf.writeUInt16LE(1, 20); // linear PCM
  buf.writeUInt16LE(2, 22); // stereo
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36, 4, 'ascii');
  buf.writeUInt32LE(dataSize, 40);

  let pos = 44;
  for (let i = 0; i < numFrames; i++) {
    // Soft analog saturation limiter around -1 dBTP
    const l = Math.tanh(left[i] * 1.1) * 0.92;
    const r = Math.tanh(right[i] * 1.1) * 0.92;
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(l * 32767))), pos);
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(r * 32767))), pos + 2);
    pos += 4;
  }
  return buf;
}

function addStereoSample(
  L: Float32Array,
  R: Float32Array,
  idx: number,
  val: number,
  pan = 0
) {
  if (idx < 0 || idx >= L.length) return;
  const gL = Math.cos(((pan + 1) * Math.PI) / 4) * 1.414;
  const gR = Math.sin(((pan + 1) * Math.PI) / 4) * 1.414;
  L[idx] += val * gL * 0.7;
  R[idx] += val * gR * 0.7;
}

function addOrchestralChord(
  L: Float32Array,
  R: Float32Array,
  atSec: number,
  durSec: number,
  freqs: number[],
  vol: number
) {
  const start = Math.floor(atSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  const end = Math.min(L.length, start + len);
  const attack = Math.min(len * 0.25, 1.1 * SAMPLE_RATE);
  const release = Math.min(len * 0.3, 0.85 * SAMPLE_RATE);

  for (let i = start; i < end; i++) {
    const k = i - start;
    let env = 1;
    if (k < attack) env = k / Math.max(1, attack);
    else if (k > len - release) env = Math.max(0, (len - k) / Math.max(1, release));

    const t = k / SAMPLE_RATE;
    let sumL = 0;
    let sumR = 0;
    for (let fIdx = 0; fIdx < freqs.length; fIdx++) {
      const f = freqs[fIdx];
      // Warm chorus strings (fundamental + soft octave + gentle detune)
      const s1 = Math.sin(2 * Math.PI * (f * 0.9985) * t);
      const s2 = Math.sin(2 * Math.PI * (f * 1.0015) * t);
      const s3 = 0.22 * Math.sin(2 * Math.PI * (f * 2) * t);
      const val = (s1 + s2 + s3) * 0.45;
      if (fIdx % 2 === 0) {
        sumL += val * 1.05;
        sumR += val * 0.85;
      } else {
        sumL += val * 0.85;
        sumR += val * 1.05;
      }
    }
    const scale = (vol * env) / Math.max(1, freqs.length);
    L[i] += sumL * scale;
    R[i] += sumR * scale;
  }
}

function addBendirDrum(
  L: Float32Array,
  R: Float32Array,
  atSec: number,
  vol: number,
  topHz = 118,
  botHz = 48,
  durSec = 0.38
) {
  const start = Math.floor(atSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  const end = Math.min(L.length, start + len);
  let phase = 0;
  for (let i = start; i < end; i++) {
    const k = i - start;
    const t = k / SAMPLE_RATE;
    const p = k / len;
    const freq = topHz * Math.pow(botHz / topHz, Math.pow(p, 0.55));
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const env = Math.min(1, t / 0.008) * Math.exp(-t * (6.5 / durSec) * 0.85);
    const val = Math.sin(phase) * vol * env;
    L[i] += val;
    R[i] += val;
  }
}

function addHarpOrPianoNote(
  L: Float32Array,
  R: Float32Array,
  atSec: number,
  freq: number,
  durSec: number,
  vol: number,
  pan = 0
) {
  const start = Math.floor(atSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  const end = Math.min(L.length, start + len);
  for (let i = start; i < end; i++) {
    const t = (i - start) / SAMPLE_RATE;
    const env = Math.min(1, t / 0.01) * Math.exp(-t * (3.8 / Math.max(0.4, durSec)));
    const s =
      Math.sin(2 * Math.PI * freq * t) * 0.78 +
      Math.sin(2 * Math.PI * freq * 2 * t) * 0.18 * Math.exp(-t * 4) +
      Math.sin(2 * Math.PI * freq * 3 * t) * 0.04 * Math.exp(-t * 7);
    addStereoSample(L, R, i, s * vol * env, pan);
  }
}

function addWhoosh(
  L: Float32Array,
  R: Float32Array,
  atSec: number,
  durSec: number,
  vol: number
) {
  const start = Math.floor(atSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  const end = Math.min(L.length, start + len);
  let lp = 0;
  let hp = 0;
  let prev = 0;
  let seed = Math.floor(atSec * 9973) + 13;

  for (let i = start; i < end; i++) {
    const p = (i - start) / len;
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const noise = (seed / 4294967295) * 2 - 1;
    // Bandpass sweep feel via simple resonant state filter approximation
    const cutoff = 0.03 + Math.sin(p * Math.PI) * 0.35;
    lp = lp + cutoff * (noise - lp);
    hp = 0.94 * (hp + lp - prev);
    prev = lp;
    const env = Math.sin(p * Math.PI);
    const val = hp * env * vol;
    const pan = (p - 0.5) * 0.6;
    addStereoSample(L, R, i, val, pan);
  }
}

function addSparkleChime(
  L: Float32Array,
  R: Float32Array,
  atSec: number,
  vol: number
) {
  const freqs = [1174.66, 1760.0, 2349.32, 3520.0];
  freqs.forEach((f, idx) => {
    addHarpOrPianoNote(
      L,
      R,
      atSec + idx * 0.035,
      f,
      1.8,
      vol * (0.45 / (idx + 1)),
      idx % 2 === 0 ? -0.25 : 0.25
    );
  });
}

function applyVoiceOverlayAndDuck(
  musicL: Float32Array,
  musicR: Float32Array,
  voiceSamples48k: Float32Array,
  targetStarts: number[],
  maxEnds: number[],
  nominalMusicGain: number,
  duckMusicGain: number,
  voiceGain: number,
  silenceWindow?: {start: number; end: number}
): {left: Float32Array; right: Float32Array} {
  const totalLen = musicL.length;
  const voiceTrack = new Float32Array(totalLen);
  const segs = detectSegmentsMono(voiceSamples48k, SAMPLE_RATE, targetStarts.length);
  const duckWindows: Array<{start: number; end: number}> = [];

  for (let i = 0; i < targetStarts.length; i++) {
    const seg = segs[i];
    if (!seg) continue;
    const tStart = targetStarts[i];
    const maxAllowed = Math.max(0.5, maxEnds[i] - tStart);
    const dur = Math.min(maxAllowed, seg.endSec - seg.startSec);
    duckWindows.push({start: tStart, end: tStart + dur});

    const srcStart = Math.floor(seg.startSec * SAMPLE_RATE);
    const dstStart = Math.floor(tStart * SAMPLE_RATE);
    const copyLen = Math.min(
      Math.floor(dur * SAMPLE_RATE),
      voiceSamples48k.length - srcStart,
      totalLen - dstStart
    );
    const fadeSamples = Math.floor(0.015 * SAMPLE_RATE);

    for (let k = 0; k < copyLen; k++) {
      let edge = 1;
      if (k < fadeSamples) edge = k / fadeSamples;
      else if (k > copyLen - fadeSamples) edge = (copyLen - k) / fadeSamples;
      voiceTrack[dstStart + k] += voiceSamples48k[srcStart + k] * edge * voiceGain;
    }
  }

  // Smooth per-sample music envelope ducking
  const left = new Float32Array(totalLen);
  const right = new Float32Array(totalLen);
  let curGain = nominalMusicGain;
  const alphaAttack = 1 - Math.exp(-1 / (0.07 * SAMPLE_RATE));
  const alphaRelease = 1 - Math.exp(-1 / (0.18 * SAMPLE_RATE));

  for (let i = 0; i < totalLen; i++) {
    const t = i / SAMPLE_RATE;
    let targetGain = nominalMusicGain;
    for (let w = 0; w < duckWindows.length; w++) {
      if (t >= duckWindows[w].start - 0.16 && t <= duckWindows[w].end + 0.18) {
        targetGain = duckMusicGain;
        break;
      }
    }
    if (silenceWindow && t >= silenceWindow.start && t <= silenceWindow.end) {
      targetGain = 0.0005;
    }
    const alpha = targetGain < curGain ? alphaAttack : alphaRelease;
    curGain += (targetGain - curGain) * alpha;

    left[i] = musicL[i] * curGain + voiceTrack[i];
    right[i] = musicR[i] * curGain + voiceTrack[i];
  }

  return {left, right};
}

async function buildEpicMasterAudioWav(
  voiceWavPath: string,
  outWavPath: string
): Promise<void> {
  const dur = 60.0;
  const totalLen = Math.floor(dur * SAMPLE_RATE);
  const musicL = new Float32Array(totalLen);
  const musicR = new Float32Array(totalLen);
  const sfxL = new Float32Array(totalLen);
  const sfxR = new Float32Array(totalLen);

  // Orchestral D-minor progression building across all 7 scenes
  const prog = [
    {at: 0, dur: 8, freqs: [73.42, 146.83, 220.0, 293.66], vol: 0.24},
    {at: 8, dur: 8, freqs: [73.42, 146.83, 233.08, 349.23], vol: 0.3},
    {at: 16, dur: 8, freqs: [87.31, 174.61, 261.63, 392.0], vol: 0.36},
    {at: 24, dur: 8, freqs: [65.41, 130.81, 220.0, 329.63], vol: 0.42},
    {at: 32, dur: 10, freqs: [73.42, 146.83, 220.0, 349.23, 440.0], vol: 0.48},
    {at: 42, dur: 7.5, freqs: [82.41, 164.81, 277.18, 440.0, 554.37], vol: 0.54},
    {at: 50.25, dur: 9.75, freqs: [73.42, 146.83, 220.0, 293.66, 440.0], vol: 0.4},
  ];
  for (const c of prog) {
    addOrchestralChord(musicL, musicR, c.at, c.dur, c.freqs, c.vol);
  }

  // Light desert percussion + golden harp motif
  const arp = [293.66, 349.23, 440.0, 587.33];
  for (let t = 2.0; t < 49.5; t += 0.5) {
    const idx = Math.round(t * 2);
    const energy = 0.24 + (t / 49.5) * 0.56;
    if (idx % 4 === 0) addBendirDrum(musicL, musicR, t, 0.42 * energy);
    else if (idx % 4 === 2 && t >= 12) addBendirDrum(musicL, musicR, t, 0.28 * energy);
    if (t >= 16 && idx % 4 === 0) {
      addHarpOrPianoNote(
        musicL,
        musicR,
        t,
        arp[(idx / 4) % arp.length],
        1.1,
        0.24 * energy,
        idx % 8 === 0 ? -0.2 : 0.2
      );
    }
  }
  addHarpOrPianoNote(musicL, musicR, 50.35, 293.66, 1.4, 0.34, -0.2);
  addHarpOrPianoNote(musicL, musicR, 50.65, 440.0, 1.4, 0.32, 0.2);
  addHarpOrPianoNote(musicL, musicR, 50.95, 587.33, 2.0, 0.36, 0);

  // Transition whooshes, ripple chime & Scene 7 deep sub-bass hit (kept crisp on SFX bus)
  const whooshGain = dbToGain(-13);
  [7.75, 15.75, 23.75, 31.75, 41.75, 49.55].forEach((at) => {
    addWhoosh(sfxL, sfxR, at, 0.55, whooshGain);
  });
  addSparkleChime(sfxL, sfxR, 18.4, dbToGain(-12));
  addBendirDrum(sfxL, sfxR, 50.25, dbToGain(-8), 96, 32, 1.65);
  addSparkleChime(sfxL, sfxR, 50.3, dbToGain(-11));

  let voiceSamples48k: Float32Array = new Float32Array(0);
  if (fs.existsSync(voiceWavPath)) {
    const parsed = parseWavBuffer(fs.readFileSync(voiceWavPath));
    voiceSamples48k = resampleMono(parsed.samples, parsed.sampleRate, SAMPLE_RATE);
  }

  const targetStarts = [0.7, 8.7, 16.6, 24.6, 32.6, 42.6, 52.0];
  const maxEnds = [7.5, 15.5, 23.5, 31.5, 41.5, 49.4, 59.5];

  const mixed = applyVoiceOverlayAndDuck(
    musicL,
    musicR,
    voiceSamples48k,
    targetStarts,
    maxEnds,
    dbToGain(-16), // Rich audible orchestral bed when no voiceover is speaking
    dbToGain(-27), // Clean -11 dB ducking during speech so voiceover stays crisp
    dbToGain(-2.5), // Loud clear studio voiceover
    {start: 49.65, end: 50.2}
  );

  for (let i = 0; i < totalLen; i++) {
    mixed.left[i] += sfxL[i];
    mixed.right[i] += sfxR[i];
  }

  fs.writeFileSync(outWavPath, encodeStereoWav(mixed.left, mixed.right, SAMPLE_RATE));
}

async function buildJourneyMasterAudioWav(
  voiceWavPath: string,
  outWavPath: string
): Promise<void> {
  const dur = 45.0;
  const totalLen = Math.floor(dur * SAMPLE_RATE);
  const musicL = new Float32Array(totalLen);
  const musicR = new Float32Array(totalLen);
  const sfxL = new Float32Array(totalLen);
  const sfxR = new Float32Array(totalLen);

  // 0-4s: Gentle solo piano motif
  for (let t = 0; t < 4.0; t += 0.66) {
    addHarpOrPianoNote(musicL, musicR, t, 293.66, 0.72, 0.34, 0);
  }

  const chords = [
    [146.83, 220.0, 293.66, 349.23],
    [130.81, 196.0, 261.63, 329.63],
    [116.54, 174.61, 233.08, 293.66],
    [110.0, 164.81, 220.0, 277.18],
  ];
  const hijaz = [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 554.37, 587.33];

  // 4-22s: Rising Hijaz groove
  for (let t = 4.0; t < 22.0; t += 0.5) {
    const idx = Math.floor((t - 4.0) / 0.5);
    const energy = 0.45 + ((t - 4.0) / 18.0) * 0.45;
    const chord = chords[Math.floor(idx / 4) % chords.length];
    if (idx % 2 === 0) {
      addBendirDrum(musicL, musicR, t, 0.42 * energy, 105, 46, 0.24);
      addHarpOrPianoNote(musicL, musicR, t, chord[2], 0.55, 0.32 * energy);
      addHarpOrPianoNote(
        musicL,
        musicR,
        t + 0.25,
        hijaz[(idx * 3 + 1) % hijaz.length],
        0.38,
        0.24 * energy,
        0.2
      );
    }
    if (idx % 4 === 0) {
      addOrchestralChord(musicL, musicR, t, 2.0, chord, 0.2 * energy);
    }
  }

  // 22-32s: Energetic climax
  for (let t = 22.0; t < 32.0; t += 0.25) {
    const step = Math.round((t - 22.0) / 0.25);
    const chord = chords[Math.floor(step / 8) % chords.length];
    if (step % 2 === 0) addBendirDrum(musicL, musicR, t, 0.55, 110, 44, 0.24);
    if (step % 4 === 0) addHarpOrPianoNote(musicL, musicR, t, chord[3], 0.45, 0.36);
    if (step % 8 === 0) addOrchestralChord(musicL, musicR, t, 2.0, chord, 0.28);
  }

  // 32-38s: Warm WhatsApp calm
  addOrchestralChord(musicL, musicR, 32.0, 3.0, [146.83, 220.0, 349.23], 0.24);
  addOrchestralChord(musicL, musicR, 35.0, 3.0, [130.81, 196.0, 329.63], 0.22);
  for (let t = 32.0; t < 38.0; t += 1.0) {
    addHarpOrPianoNote(musicL, musicR, t, 440.0, 0.9, 0.26);
    addBendirDrum(musicL, musicR, t, 0.22, 100, 46, 0.22);
  }

  // 38-45s: Golden resolve
  addOrchestralChord(musicL, musicR, 38.0, 2.8, [146.83, 220.0, 293.66, 440.0], 0.32);
  for (let t = 38.0; t < 40.75; t += 0.5) {
    addBendirDrum(musicL, musicR, t, 0.45, 110, 44, 0.25);
  }
  addOrchestralChord(
    musicL,
    musicR,
    41.4,
    3.5,
    [146.83, 220.0, 293.66, 369.99, 587.33],
    0.36
  );

  // Key SFX markers
  [3.85, 9.85, 15.85, 21.85, 31.85, 37.85].forEach((at) => {
    addWhoosh(sfxL, sfxR, at, 0.3, dbToGain(-14));
  });
  addSparkleChime(sfxL, sfxR, 20.6, dbToGain(-13));
  addBendirDrum(sfxL, sfxR, 27.68, dbToGain(-11), 92, 36, 0.72);
  addSparkleChime(sfxL, sfxR, 27.7, dbToGain(-12));
  addBendirDrum(sfxL, sfxR, 40.82, dbToGain(-9), 130, 36, 0.85);
  addSparkleChime(sfxL, sfxR, 41.4, dbToGain(-11));

  let voiceSamples48k: Float32Array = new Float32Array(0);
  if (fs.existsSync(voiceWavPath)) {
    const parsed = parseWavBuffer(fs.readFileSync(voiceWavPath));
    voiceSamples48k = resampleMono(parsed.samples, parsed.sampleRate, SAMPLE_RATE);
  }

  const targetStarts = [0.45, 4.35, 10.35, 16.35, 22.35, 32.35, 38.45];
  const maxEnds = [3.9, 9.8, 15.85, 21.85, 31.8, 37.85, 44.7];

  const mixed = applyVoiceOverlayAndDuck(
    musicL,
    musicR,
    voiceSamples48k,
    targetStarts,
    maxEnds,
    dbToGain(-16),
    dbToGain(-26),
    dbToGain(-2.5),
    {start: 40.92, end: 41.35}
  );

  for (let i = 0; i < totalLen; i++) {
    mixed.left[i] += sfxL[i];
    mixed.right[i] += sfxR[i];
  }

  fs.writeFileSync(outWavPath, encodeStereoWav(mixed.left, mixed.right, SAMPLE_RATE));
}

function resolveExistingImage(imagesDir: string, filenames: string[]): string {
  for (const name of filenames) {
    const full = path.join(imagesDir, name);
    if (fs.existsSync(full)) return full;
  }
  throw new Error(`Missing required image assets: ${filenames.join(', ')}`);
}

let epicVideoPromise: Promise<string> | null = null;
let journeyVideoPromise: Promise<string> | null = null;

export async function getOrCreateEpicMp4(
  rootDir: string,
  ensureVoiceover: () => Promise<Buffer>
): Promise<string> {
  const dataDir = path.join(rootDir, 'data');
  const outMp4 = path.join(dataDir, 'mauritania-apps-epic-60s.mp4');
  if (fs.existsSync(outMp4) && fs.statSync(outMp4).size > 200_000) {
    return outMp4;
  }
  if (epicVideoPromise) return epicVideoPromise;

  epicVideoPromise = (async () => {
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, {recursive: true});
    const voiceWav = path.join(dataDir, 'epic-voiceover-60s.wav');
    if (!fs.existsSync(voiceWav)) {
      try {
        await ensureVoiceover();
      } catch {
        // proceed with instrumental+SFX if voice API unavailable
      }
    }

    const tmpAudio = path.join(os.tmpdir(), `epic-master-${Date.now()}.wav`);
    const tmpMp4 = path.join(dataDir, `epic-tmp-${Date.now()}.mp4`);
    await buildEpicMasterAudioWav(voiceWav, tmpAudio);

    const imgDir = path.join(rootDir, 'src', 'assets', 'images');
    const scenes = [
      {
        file: resolveExistingImage(imgDir, ['epic_dunes_sunset_1796907375824.jpg']),
        dur: 8.4,
        motion: "zoompan=z='min(zoom+0.00055,1.16)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)-on*0.2':d=252:s=1080x1920:fps=30",
      },
      {
        file: resolveExistingImage(imgDir, ['epic_phone_emeralds_1796908409657.jpg']),
        dur: 8.4,
        motion: "zoompan=z='1.12-on*0.00042':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=252:s=1080x1920:fps=30",
      },
      {
        file: resolveExistingImage(imgDir, ['epic_fireflies_burst_1796908407700.jpg']),
        dur: 8.4,
        motion: "zoompan=z='min(zoom+0.00075,1.22)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=252:s=1080x1920:fps=30",
      },
      {
        file: resolveExistingImage(imgDir, ['epic_shop_owner_1796907374541.jpg']),
        dur: 8.4,
        motion: "zoompan=z='1.08+on*0.00045':x='iw/2-(iw/zoom/2)+on*0.18':y='ih/2-(ih/zoom/2)':d=252:s=1080x1920:fps=30",
      },
      {
        file: resolveExistingImage(imgDir, ['epic_designer_studio_1796907375960.jpg']),
        dur: 10.4,
        motion: "zoompan=z='min(zoom+0.0005,1.18)':x='iw/2-(iw/zoom/2)-on*0.15':y='ih/2-(ih/zoom/2)':d=312:s=1080x1920:fps=30",
      },
      {
        file: resolveExistingImage(imgDir, ['epic_emerald_vortex_1796908410496.jpg']),
        dur: 8.2,
        motion: "zoompan=z='min(zoom+0.00095,1.26)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=246:s=1080x1920:fps=30",
      },
      {
        file: resolveExistingImage(imgDir, ['epic_gold_logo_finale_1796908408539.jpg']),
        dur: 10.4,
        motion: "zoompan=z='1.10-on*0.00028':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=312:s=1080x1920:fps=30",
      },
    ];

    const inputs: string[] = [];
    const filters: string[] = [];
    scenes.forEach((sc, i) => {
      inputs.push('-loop', '1', '-t', sc.dur.toFixed(2), '-i', sc.file);
      filters.push(
        `[${i}:v]scale=1350:2400:force_original_aspect_ratio=increase,crop=1350:2400,setsar=1,${sc.motion},format=yuv420p[v${i}]`
      );
    });
    inputs.push('-i', tmpAudio);

    // Chain xfade transitions cleanly to hit exact 60.0s length
    filters.push(
      '[v0][v1]xfade=transition=fade:duration=0.4:offset=8.0[x01]',
      '[x01][v2]xfade=transition=smoothleft:duration=0.4:offset=16.0[x02]',
      '[x02][v3]xfade=transition=circleopen:duration=0.4:offset=24.0[x03]',
      '[x03][v4]xfade=transition=wipeleft:duration=0.4:offset=32.0[x04]',
      '[x04][v5]xfade=transition=radial:duration=0.4:offset=42.0[x05]',
      '[x05][v6]xfade=transition=fadeblack:duration=0.6:offset=49.6[vout]'
    );

    const ffArgs = [
      '-y',
      ...inputs,
      '-filter_complex',
      filters.join(';'),
      '-map',
      '[vout]',
      '-map',
      `${scenes.length}:a`,
      '-t',
      '60.0',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '20',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-ar',
      '48000',
      '-movflags',
      '+faststart',
      tmpMp4,
    ];

    try {
      await execFileAsync('ffmpeg', ffArgs, {maxBuffer: 20 * 1024 * 1024});
      fs.renameSync(tmpMp4, outMp4);
    } finally {
      try {
        if (fs.existsSync(tmpAudio)) fs.unlinkSync(tmpAudio);
      } catch {
        // ignore
      }
      try {
        if (fs.existsSync(tmpMp4)) fs.unlinkSync(tmpMp4);
      } catch {
        // ignore
      }
    }

    return outMp4;
  })();

  try {
    return await epicVideoPromise;
  } finally {
    epicVideoPromise = null;
  }
}

export async function getOrCreateJourneyMp4(
  rootDir: string,
  ensureVoiceover: () => Promise<Buffer>
): Promise<string> {
  const dataDir = path.join(rootDir, 'data');
  const outMp4 = path.join(dataDir, 'mauritania-apps-journey-45s.mp4');
  if (fs.existsSync(outMp4) && fs.statSync(outMp4).size > 200_000) {
    return outMp4;
  }
  if (journeyVideoPromise) return journeyVideoPromise;

  journeyVideoPromise = (async () => {
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, {recursive: true});
    const voiceWav = path.join(dataDir, 'journey-voiceover-45s.wav');
    if (!fs.existsSync(voiceWav)) {
      try {
        await ensureVoiceover();
      } catch {
        // proceed with instrumental+SFX if voice API unavailable
      }
    }

    const tmpAudio = path.join(os.tmpdir(), `journey-master-${Date.now()}.wav`);
    const tmpMp4 = path.join(dataDir, `journey-tmp-${Date.now()}.mp4`);
    await buildJourneyMasterAudioWav(voiceWav, tmpAudio);

    const imgDir = path.join(rootDir, 'src', 'assets', 'images');
    // 7 distinct scenes matching the 45s customer journey beats: 4s, 6s, 6s, 6s, 10s, 6s, 7s
    const scenes = [
      {
        file: resolveExistingImage(imgDir, ['ad_phones_vertical_1796309596826.jpg']),
        dur: 4.4,
        motion: "zoompan=z='min(zoom+0.0007,1.12)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=132:s=1080x1920:fps=30",
      },
      {
        file: resolveExistingImage(imgDir, ['epic_phone_emeralds_1796908409657.jpg']),
        dur: 6.4,
        motion: "zoompan=z='1.10-on*0.0004':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=192:s=1080x1920:fps=30",
      },
      {
        file: resolveExistingImage(imgDir, ['app_store_showcase_1795715578934.jpg']),
        dur: 6.4,
        motion: "zoompan=z='min(zoom+0.0006,1.14)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=192:s=1080x1920:fps=30",
      },
      {
        file: resolveExistingImage(imgDir, ['app_delivery_showcase_1795716582334.jpg']),
        dur: 6.4,
        motion: "zoompan=z='min(zoom+0.0006,1.14)':x='iw/2-(iw/zoom/2)+on*0.18':y='ih/2-(ih/zoom/2)':d=192:s=1080x1920:fps=30",
      },
      {
        file: resolveExistingImage(imgDir, ['epic_designer_studio_1796907375960.jpg']),
        dur: 10.4,
        motion: "zoompan=z='min(zoom+0.0005,1.18)':x='iw/2-(iw/zoom/2)-on*0.14':y='ih/2-(ih/zoom/2)':d=312:s=1080x1920:fps=30",
      },
      {
        file: resolveExistingImage(imgDir, ['epic_shop_owner_1796907374541.jpg']),
        dur: 6.4,
        motion: "zoompan=z='1.06+on*0.0005':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=192:s=1080x1920:fps=30",
      },
      {
        file: resolveExistingImage(imgDir, ['epic_gold_logo_finale_1796908408539.jpg']),
        dur: 7.4,
        motion: "zoompan=z='1.10-on*0.00035':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=222:s=1080x1920:fps=30",
      },
    ];

    const inputs: string[] = [];
    const filters: string[] = [];
    scenes.forEach((sc, i) => {
      inputs.push('-loop', '1', '-t', sc.dur.toFixed(2), '-i', sc.file);
      filters.push(
        `[${i}:v]scale=1350:2400:force_original_aspect_ratio=increase,crop=1350:2400,setsar=1,${sc.motion},format=yuv420p[v${i}]`
      );
    });
    inputs.push('-i', tmpAudio);

    // Exact 45.0s xfade offsets: 4.0, 10.0, 16.0, 22.0, 32.0, 38.0
    filters.push(
      '[v0][v1]xfade=transition=fade:duration=0.4:offset=4.0[x01]',
      '[x01][v2]xfade=transition=smoothleft:duration=0.4:offset=10.0[x02]',
      '[x02][v3]xfade=transition=circleopen:duration=0.4:offset=16.0[x03]',
      '[x03][v4]xfade=transition=wipeleft:duration=0.4:offset=22.0[x04]',
      '[x04][v5]xfade=transition=fade:duration=0.4:offset=32.0[x05]',
      '[x05][v6]xfade=transition=fadeblack:duration=0.4:offset=38.0[vout]'
    );

    const ffArgs = [
      '-y',
      ...inputs,
      '-filter_complex',
      filters.join(';'),
      '-map',
      '[vout]',
      '-map',
      `${scenes.length}:a`,
      '-t',
      '45.0',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '20',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-ar',
      '48000',
      '-movflags',
      '+faststart',
      tmpMp4,
    ];

    try {
      await execFileAsync('ffmpeg', ffArgs, {maxBuffer: 20 * 1024 * 1024});
      fs.renameSync(tmpMp4, outMp4);
    } finally {
      try {
        if (fs.existsSync(tmpAudio)) fs.unlinkSync(tmpAudio);
      } catch {
        // ignore
      }
      try {
        if (fs.existsSync(tmpMp4)) fs.unlinkSync(tmpMp4);
      } catch {
        // ignore
      }
    }

    return outMp4;
  })();

  try {
    return await journeyVideoPromise;
  } finally {
    journeyVideoPromise = null;
  }
}
