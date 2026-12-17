export interface VoicePhraseSegment {
  startSec: number;
  endSec: number;
}

export interface JourneyVoiceCue {
  index: number;
  text: string;
  targetStart: number;
  maxEnd: number;
}

export const JOURNEY_VOICE_CUES: JourneyVoiceCue[] = [
  {
    index: 0,
    text: 'رابطٌ واحِد… وكُلُّ شَيءٍ بينَ يَدَيك.',
    targetStart: 0.45,
    maxEnd: 3.9,
  },
  {
    index: 1,
    text: 'اخْتَرْ مِنْ بَيْنِ ثَلاثينَ تَطْبيقاً جاهِزاً.',
    targetStart: 4.35,
    maxEnd: 9.8,
  },
  {
    index: 2,
    text: 'تَصَفَّحْ… اخْتَرْ ما يُناسِبُك… وَاطْلُبْهُ بِضَغْطَة.',
    targetStart: 10.35,
    maxEnd: 15.85,
  },
  {
    index: 3,
    text: 'وَتابِعْ طَلَبَكَ خُطْوَةً بِخُطْوَة… حَتّى يَصِلَك.',
    targetStart: 16.35,
    maxEnd: 21.85,
  },
  {
    index: 4,
    text: 'عِنْدَكَ فِكْرَةٌ خاصَّة؟ اكْتُبْها بِكَلِماتِك… وَاعْرِفِ السِّعْرَ وَالمُدَّةَ فَوْراً.',
    targetStart: 22.35,
    maxEnd: 31.8,
  },
  {
    index: 5,
    text: 'وَفَريقُنا مَعَكَ عَلى واتْساب… دائِماً.',
    targetStart: 32.35,
    maxEnd: 37.85,
  },
  {
    index: 6,
    text: 'شَرِكَةُ مورِيتانيا لِلتَّطْبيقات… تَطْبيقُكَ، بِأَيْدٍ مورِيتانِيَّة.',
    targetStart: 38.45,
    maxEnd: 44.7,
  },
];

export function dbToGain(db: number): number {
  return Math.pow(10, db / 20);
}

const VOICE_GAIN = dbToGain(-6);
const MUSIC_NOMINAL_GAIN = dbToGain(-22);
const MUSIC_DUCK_GAIN = dbToGain(-28);
const SFX_GAIN = dbToGain(-18);
const SUB_BASS_GAIN = dbToGain(-12);

/**
 * Splits a single recorded TTS AudioBuffer into natural phrases by inspecting silent intervals.
 */
export function detectVoiceSegments(
  buffer: AudioBuffer,
  expectedCount = 7
): VoicePhraseSegment[] {
  const data = buffer.getChannelData(0);
  const sr = buffer.sampleRate;
  const winSize = Math.floor(sr * 0.02); // 20ms window
  const totalWindows = Math.floor(data.length / winSize);

  const rmsArr = new Float32Array(totalWindows);
  for (let w = 0; w < totalWindows; w++) {
    let sum = 0;
    const base = w * winSize;
    for (let i = 0; i < winSize; i++) {
      const s = data[base + i];
      sum += s * s;
    }
    rmsArr[w] = Math.sqrt(sum / winSize);
  }

  const threshold = 0.011;
  const minSilenceWindows = 14; // ~280ms
  const rawSegments: VoicePhraseSegment[] = [];
  let inSpeech = false;
  let segStartWin = 0;
  let silenceRun = 0;

  for (let w = 0; w < totalWindows; w++) {
    const active = rmsArr[w] >= threshold;
    if (active) {
      if (!inSpeech) {
        inSpeech = true;
        segStartWin = Math.max(0, w - 2);
      }
      silenceRun = 0;
    } else if (inSpeech) {
      silenceRun++;
      if (silenceRun >= minSilenceWindows) {
        const endWin = Math.min(totalWindows, w - silenceRun + 4);
        if (endWin - segStartWin >= 12) {
          rawSegments.push({
            startSec: (segStartWin * winSize) / sr,
            endSec: (endWin * winSize) / sr,
          });
        }
        inSpeech = false;
        silenceRun = 0;
      }
    }
  }

  if (inSpeech) {
    rawSegments.push({
      startSec: (segStartWin * winSize) / sr,
      endSec: buffer.duration,
    });
  }

  if (rawSegments.length === expectedCount) {
    return rawSegments;
  }

  // Merge excess small breaks down to expectedCount, or divide proportionally if fewer
  if (rawSegments.length > expectedCount) {
    const merged = [...rawSegments];
    while (merged.length > expectedCount) {
      let minGapIdx = 0;
      let minGap = Infinity;
      for (let i = 0; i < merged.length - 1; i++) {
        const gap = merged[i + 1].startSec - merged[i].endSec;
        if (gap < minGap) {
          minGap = gap;
          minGapIdx = i;
        }
      }
      merged.splice(minGapIdx, 2, {
        startSec: merged[minGapIdx].startSec,
        endSec: merged[minGapIdx + 1].endSec,
      });
    }
    return merged;
  }

  // Fallback equal slices within active range if TTS produced continuous audio
  const activeStart = rawSegments[0]?.startSec ?? 0;
  const activeEnd =
    rawSegments[rawSegments.length - 1]?.endSec ?? buffer.duration;
  const weights = [0.09, 0.12, 0.14, 0.14, 0.22, 0.12, 0.17];
  const totalSpan = Math.max(1, activeEnd - activeStart);
  const out: VoicePhraseSegment[] = [];
  let cursor = activeStart;
  for (let i = 0; i < expectedCount; i++) {
    const dur = totalSpan * weights[i];
    out.push({
      startSec: cursor,
      endSec: Math.min(buffer.duration, cursor + dur),
    });
    cursor += dur;
  }
  return out;
}

export class JourneyAudioMixer {
  private ctx: AudioContext | null = null;
  private masterInput: GainNode | null = null;
  private voiceBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private subBassBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private voiceBuffer: AudioBuffer | null = null;
  private streamDest: MediaStreamAudioDestinationNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeSources: AudioScheduledSourceNode[] = [];
  private isMuted = false;
  private voiceLoadPromise: Promise<boolean> | null = null;
  private voiceReady = false;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext: typeof AudioContext})
          .webkitAudioContext;
      this.ctx = new AudioCtx({sampleRate: 48000});

      const masterInput = this.ctx.createGain();
      masterInput.gain.value = 1;

      // Dynamics shaping tuned toward smooth -14 LUFS social media loudness
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 6;
      comp.ratio.value = 4.5;
      comp.attack.value = 0.004;
      comp.release.value = 0.15;

      const makeup = this.ctx.createGain();
      makeup.gain.value = 1.15;

      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.value = -1.2;
      limiter.knee.value = 0;
      limiter.ratio.value = 20;
      limiter.attack.value = 0.001;
      limiter.release.value = 0.08;

      const outGain = this.ctx.createGain();
      outGain.gain.value = this.isMuted ? 0 : 1;

      this.voiceBus = this.ctx.createGain();
      this.voiceBus.gain.value = VOICE_GAIN;

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = MUSIC_NOMINAL_GAIN;

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = SFX_GAIN;

      this.subBassBus = this.ctx.createGain();
      this.subBassBus.gain.value = SUB_BASS_GAIN;

      this.voiceBus.connect(masterInput);
      this.musicBus.connect(masterInput);
      this.sfxBus.connect(masterInput);
      this.subBassBus.connect(masterInput);

      masterInput.connect(comp);
      comp.connect(makeup);
      makeup.connect(limiter);
      limiter.connect(outGain);
      outGain.connect(this.ctx.destination);

      this.streamDest = this.ctx.createMediaStreamDestination();
      limiter.connect(this.streamDest);

      this.masterInput = outGain;

      // Shared white noise buffer for realistic whoosh, shaker & crisp click textures
      const noiseLen = this.ctx.sampleRate * 2;
      const nb = this.ctx.createBuffer(1, noiseLen, this.ctx.sampleRate);
      const ch = nb.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) {
        ch[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = nb;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public getMediaStream(): MediaStream | null {
    this.ensureContext();
    return this.streamDest?.stream ?? null;
  }

  public async prepareForExport(): Promise<MediaStream | null> {
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    // Keep a continuous -100 dB silent signal flowing into streamDest so mobile
    // MediaRecorder never stalls waiting for audio frames during quiet moments.
    if (this.streamDest) {
      const osc = this.trackSource(ctx.createOscillator());
      const keepGain = ctx.createGain();
      osc.frequency.value = 30;
      keepGain.gain.value = 0.00001;
      osc.connect(keepGain);
      keepGain.connect(this.streamDest);
      osc.start();
    }
    return this.streamDest?.stream ?? null;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterInput && this.ctx) {
      this.masterInput.gain.setTargetAtTime(
        muted ? 0 : 1,
        this.ctx.currentTime,
        0.02
      );
    }
  }

  public isVoiceoverReady(): boolean {
    return this.voiceReady && this.voiceBuffer !== null;
  }

  public async preloadVoiceover(): Promise<boolean> {
    if (this.voiceReady && this.voiceBuffer) return true;
    if (this.voiceLoadPromise) return this.voiceLoadPromise;

    this.voiceLoadPromise = (async () => {
      try {
        const ctx = this.ensureContext();
        const res = await fetch('/api/journey-voiceover');
        if (!res.ok) return false;
        const arr = await res.arrayBuffer();
        if (arr.byteLength < 1000) return false;
        this.voiceBuffer = await ctx.decodeAudioData(arr);
        this.voiceReady = true;
        return true;
      } catch {
        return false;
      } finally {
        this.voiceLoadPromise = null;
      }
    })();

    return this.voiceLoadPromise;
  }

  public stopAll() {
    for (const src of this.activeSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // ignore stopped nodes
      }
    }
    this.activeSources = [];
    for (const node of this.activeNodes) {
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    }
    this.activeNodes = [];

    if (this.ctx && this.musicBus) {
      this.musicBus.gain.cancelScheduledValues(this.ctx.currentTime);
      this.musicBus.gain.setValueAtTime(
        MUSIC_NOMINAL_GAIN,
        this.ctx.currentTime
      );
    }
  }

  /**
   * Schedules the complete 45s mastered timeline starting at playback offset `offsetSec` (0..45).
   */
  public startFrom(offsetSec: number) {
    this.stopAll();
    const ctx = this.ensureContext();
    const t0 = ctx.currentTime + 0.04; // slight lookahead for sample accuracy
    const clampOffset = Math.max(0, Math.min(44.9, offsetSec));

    this.scheduleMusic(ctx, t0, clampOffset);
    this.scheduleSfx(ctx, t0, clampOffset);
    this.scheduleVoiceAndDucking(ctx, t0, clampOffset);
  }

  private trackSource<T extends AudioScheduledSourceNode>(src: T): T {
    this.activeSources.push(src);
    return src;
  }

  private scheduleVoiceAndDucking(
    ctx: AudioContext,
    t0: number,
    offsetSec: number
  ) {
    if (!this.voiceBus || !this.musicBus) return;
    const musicGain = this.musicBus.gain;
    musicGain.cancelScheduledValues(t0);
    musicGain.setValueAtTime(MUSIC_NOMINAL_GAIN, t0);

    const duckWindows: Array<{start: number; end: number}> = [];

    if (this.voiceBuffer) {
      const segments = detectVoiceSegments(
        this.voiceBuffer,
        JOURNEY_VOICE_CUES.length
      );
      for (let i = 0; i < JOURNEY_VOICE_CUES.length; i++) {
        const cue = JOURNEY_VOICE_CUES[i];
        const seg = segments[i];
        if (!seg) continue;

        const maxAllowed = Math.max(0.4, cue.maxEnd - cue.targetStart);
        const segDur = Math.min(maxAllowed, seg.endSec - seg.startSec);
        const cueStart = cue.targetStart;
        const cueEnd = cueStart + segDur;
        duckWindows.push({start: cueStart, end: cueEnd});

        if (cueEnd <= offsetSec) continue;

        const src = this.trackSource(ctx.createBufferSource());
        src.buffer = this.voiceBuffer;
        src.connect(this.voiceBus);

        if (offsetSec <= cueStart) {
          const when = t0 + (cueStart - offsetSec);
          src.start(when, seg.startSec, segDur);
        } else {
          const skip = offsetSec - cueStart;
          const rem = segDur - skip;
          if (rem > 0.05) {
            src.start(t0, seg.startSec + skip, rem);
          }
        }
      }
    } else {
      // Fallback ducking envelope timed to script windows
      for (const cue of JOURNEY_VOICE_CUES) {
        duckWindows.push({start: cue.targetStart, end: cue.maxEnd - 0.35});
      }
    }

    // Apply clean -22 dB -> -28 dB ducking around every voice phrase + dramatic silence at 40.9s..41.35s
    for (const w of duckWindows) {
      if (w.end <= offsetSec) continue;
      const duckInTime = t0 + Math.max(0, w.start - 0.14 - offsetSec);
      const duckOutTime = t0 + Math.max(0, w.end + 0.12 - offsetSec);
      musicGain.setTargetAtTime(MUSIC_DUCK_GAIN, duckInTime, 0.06);
      musicGain.setTargetAtTime(MUSIC_NOMINAL_GAIN, duckOutTime, 0.14);
    }

    // Dramatic brief silence right before the final golden chime (40.92s -> 41.35s)
    if (offsetSec < 41.45) {
      const silStart = t0 + Math.max(0, 40.92 - offsetSec);
      const silEnd = t0 + Math.max(0, 41.35 - offsetSec);
      musicGain.setValueAtTime(0.0001, silStart);
      musicGain.setTargetAtTime(MUSIC_NOMINAL_GAIN, silEnd, 0.08);
    }
  }

  private scheduleMusic(ctx: AudioContext, t0: number, offsetSec: number) {
    if (!this.musicBus) return;
    const bus = this.musicBus;

    const pianoNote = (atSec: number, freq: number, dur: number, vol = 0.45) => {
      if (atSec + dur <= offsetSec) return;
      const startWhen = t0 + Math.max(0, atSec - offsetSec);
      const osc = this.trackSource(ctx.createOscillator());
      const sub = this.trackSource(ctx.createOscillator());
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = 'triangle';
      osc.frequency.value = freq;
      sub.type = 'sine';
      sub.frequency.value = freq * 2;

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, startWhen);
      filter.frequency.exponentialRampToValueAtTime(
        520,
        startWhen + Math.max(0.15, dur)
      );

      gain.gain.setValueAtTime(0.0001, startWhen);
      gain.gain.linearRampToValueAtTime(vol, startWhen + 0.015);
      gain.gain.exponentialRampToValueAtTime(
        0.0008,
        startWhen + Math.max(0.15, dur)
      );

      const subGain = ctx.createGain();
      subGain.gain.value = 0.22;

      osc.connect(filter);
      sub.connect(subGain);
      subGain.connect(filter);
      filter.connect(gain);
      gain.connect(bus);

      osc.start(startWhen);
      sub.start(startWhen);
      osc.stop(startWhen + dur + 0.08);
      sub.stop(startWhen + dur + 0.08);
    };

    const oudPluck = (atSec: number, freq: number, dur: number, vol = 0.38) => {
      if (atSec + dur <= offsetSec) return;
      const startWhen = t0 + Math.max(0, atSec - offsetSec);
      const osc = this.trackSource(ctx.createOscillator());
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.value = freq;

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, startWhen);
      filter.frequency.exponentialRampToValueAtTime(620, startWhen + dur);
      filter.Q.value = 2.4;

      gain.gain.setValueAtTime(0.0001, startWhen);
      gain.gain.linearRampToValueAtTime(vol, startWhen + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0008, startWhen + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(bus);

      osc.start(startWhen);
      osc.stop(startWhen + dur + 0.05);
    };

    const drumHit = (
      atSec: number,
      kind: 'kick' | 'riq' | 'darbuka' | 'epic',
      vol = 0.5
    ) => {
      if (atSec + 0.5 <= offsetSec) return;
      const when = t0 + Math.max(0, atSec - offsetSec);

      if (kind === 'kick' || kind === 'epic') {
        const osc = this.trackSource(ctx.createOscillator());
        const g = ctx.createGain();
        osc.type = 'sine';
        const topF = kind === 'epic' ? 140 : 105;
        const botF = kind === 'epic' ? 38 : 46;
        const len = kind === 'epic' ? 0.65 : 0.24;
        osc.frequency.setValueAtTime(topF, when);
        osc.frequency.exponentialRampToValueAtTime(botF, when + len);
        g.gain.setValueAtTime(0.001, when);
        g.gain.linearRampToValueAtTime(vol, when + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0008, when + len);
        osc.connect(g);
        g.connect(bus);
        osc.start(when);
        osc.stop(when + len + 0.04);
      }

      if (
        (kind === 'riq' || kind === 'darbuka' || kind === 'epic') &&
        this.noiseBuffer
      ) {
        const ns = this.trackSource(ctx.createBufferSource());
        ns.buffer = this.noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = kind === 'darbuka' ? 'bandpass' : 'highpass';
        hp.frequency.value = kind === 'darbuka' ? 2100 : 5200;
        const g = ctx.createGain();
        const len = kind === 'epic' ? 0.45 : 0.065;
        g.gain.setValueAtTime(vol * 0.42, when);
        g.gain.exponentialRampToValueAtTime(0.0008, when + len);
        ns.connect(hp);
        hp.connect(g);
        g.connect(bus);
        ns.start(when, 0, len);
      }
    };

    const warmPad = (
      atSec: number,
      freqs: number[],
      dur: number,
      vol = 0.16
    ) => {
      if (atSec + dur <= offsetSec) return;
      const when = t0 + Math.max(0, atSec - offsetSec);
      const padGain = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1150;

      padGain.gain.setValueAtTime(0.0001, when);
      padGain.gain.linearRampToValueAtTime(vol, when + 0.45);
      padGain.gain.setValueAtTime(vol, when + Math.max(0.5, dur - 0.55));
      padGain.gain.exponentialRampToValueAtTime(0.0008, when + dur);

      padGain.connect(lp);
      lp.connect(bus);

      for (const f of freqs) {
        const osc = this.trackSource(ctx.createOscillator());
        osc.type = 'triangle';
        osc.frequency.value = f;
        osc.connect(padGain);
        osc.start(when);
        osc.stop(when + dur + 0.06);
      }
    };

    // 0-4s: Quiet solo piano, repeating soft single-note motif (D4 = 293.66 Hz)
    for (let t = 0.0; t < 4.0; t += 0.66) {
      pianoNote(t, 293.66, 0.72, 0.34);
    }

    // Hijaz / Warm Mauritanian harmonic progression across beats (step = 0.5s ~ 120 BPM half-time groove)
    const chords = [
      [146.83, 220.0, 293.66, 349.23], // Dm
      [130.81, 196.0, 261.63, 329.63], // C
      [116.54, 174.61, 233.08, 293.66], // Bb
      [110.0, 164.81, 220.0, 277.18], // A (oriental leading tone)
    ];

    const oudScale = [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 554.37, 587.33]; // Hijaz D

    // 4-22s: Light drum & oriental groove entering, rising gently
    for (let t = 4.0; t < 22.0; t += 0.5) {
      const idx = Math.floor((t - 4.0) / 0.5);
      const energy = 0.45 + ((t - 4.0) / 18.0) * 0.45;
      const chord = chords[Math.floor(idx / 4) % chords.length];

      if (idx % 2 === 0) {
        drumHit(t, 'kick', 0.42 * energy);
        pianoNote(t, chord[2], 0.55, 0.32 * energy);
      } else {
        drumHit(t, 'riq', 0.28 * energy);
      }
      if (idx % 4 === 1 || idx % 4 === 3) {
        drumHit(t + 0.25, 'darbuka', 0.26 * energy);
      }
      if (idx % 2 === 0) {
        const note = oudScale[(idx * 3 + 1) % oudScale.length];
        oudPluck(t + 0.25, note, 0.38, 0.26 * energy);
      }
      if (idx % 4 === 0) {
        warmPad(t, chord, 2.0, 0.14 * energy);
      }
    }

    // 22-32s: Energetic rhythmic peak (Custom Idea + Instant Quote)
    for (let t = 22.0; t < 32.0; t += 0.25) {
      const step = Math.round((t - 22.0) / 0.25);
      const chord = chords[Math.floor(step / 8) % chords.length];

      if (step % 2 === 0) {
        drumHit(t, 'kick', 0.62);
      }
      if (step % 4 === 2) {
        drumHit(t, 'darbuka', 0.46);
      }
      if (step % 2 === 1) {
        drumHit(t, 'riq', 0.34);
      }
      if (step % 4 === 0) {
        pianoNote(t, chord[3], 0.48, 0.4);
      }
      if (step % 2 === 0) {
        const oudNote = oudScale[(step + 2) % oudScale.length];
        oudPluck(t, oudNote, 0.3, 0.33);
      }
      if (step % 8 === 0) {
        warmPad(t, chord, 2.0, 0.22);
      }
    }

    // 32-38s: Settles calmly for WhatsApp human support scene
    warmPad(32.0, [146.83, 220.0, 349.23], 3.0, 0.17);
    warmPad(35.0, [130.81, 196.0, 329.63], 3.0, 0.16);
    for (let t = 32.0; t < 38.0; t += 1.0) {
      pianoNote(t, 440.0, 0.9, 0.28);
      pianoNote(t + 0.5, 349.23, 0.7, 0.22);
      drumHit(t, 'kick', 0.22);
    }

    // 38-45s: Final build -> strong drum hit (40.8s) -> brief silence -> golden resolve
    warmPad(38.0, [146.83, 220.0, 293.66, 440.0], 2.8, 0.25);
    for (let t = 38.0; t < 40.75; t += 0.5) {
      drumHit(t, 'kick', 0.48);
      oudPluck(t + 0.25, 587.33, 0.35, 0.34);
    }
    drumHit(40.82, 'epic', 0.88);
    // Golden resolve chord after dramatic silence
    warmPad(41.4, [146.83, 220.0, 293.66, 369.99, 587.33], 3.5, 0.28);
    pianoNote(41.42, 587.33, 2.8, 0.44);
    pianoNote(41.58, 440.0, 2.6, 0.35);
    pianoNote(41.75, 293.66, 2.6, 0.38);
  }

  private scheduleSfx(ctx: AudioContext, t0: number, offsetSec: number) {
    if (!this.sfxBus || !this.subBassBus) return;
    const sfx = this.sfxBus;
    const subBus = this.subBassBus;

    const tapClick = (atSec: number) => {
      if (atSec + 0.08 <= offsetSec) return;
      const when = t0 + Math.max(0, atSec - offsetSec);
      const osc = this.trackSource(ctx.createOscillator());
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(980, when);
      osc.frequency.exponentialRampToValueAtTime(260, when + 0.032);
      g.gain.setValueAtTime(0.45, when);
      g.gain.exponentialRampToValueAtTime(0.001, when + 0.038);
      osc.connect(g);
      g.connect(sfx);
      osc.start(when);
      osc.stop(when + 0.045);
    };

    const keyTick = (atSec: number, pitchOffset = 0) => {
      if (atSec + 0.05 <= offsetSec) return;
      const when = t0 + Math.max(0, atSec - offsetSec);
      const osc = this.trackSource(ctx.createOscillator());
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1400 + pitchOffset, when);
      osc.frequency.exponentialRampToValueAtTime(420, when + 0.02);
      g.gain.setValueAtTime(0.28, when);
      g.gain.exponentialRampToValueAtTime(0.001, when + 0.024);
      osc.connect(g);
      g.connect(sfx);
      osc.start(when);
      osc.stop(when + 0.03);
    };

    const whoosh = (atSec: number, dur = 0.28) => {
      if (atSec + dur <= offsetSec || !this.noiseBuffer) return;
      const when = t0 + Math.max(0, atSec - offsetSec);
      const ns = this.trackSource(ctx.createBufferSource());
      ns.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.6;
      bp.frequency.setValueAtTime(320, when);
      bp.frequency.exponentialRampToValueAtTime(2800, when + dur * 0.55);
      bp.frequency.exponentialRampToValueAtTime(420, when + dur);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, when);
      g.gain.linearRampToValueAtTime(0.48, when + dur * 0.45);
      g.gain.exponentialRampToValueAtTime(0.001, when + dur);

      ns.connect(bp);
      bp.connect(g);
      g.connect(sfx);
      ns.start(when, 0, dur);
    };

    const swipe = (atSec: number) => {
      if (atSec + 0.16 <= offsetSec || !this.noiseBuffer) return;
      const when = t0 + Math.max(0, atSec - offsetSec);
      const ns = this.trackSource(ctx.createBufferSource());
      ns.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(900, when);
      bp.frequency.exponentialRampToValueAtTime(2400, when + 0.12);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, when);
      g.gain.linearRampToValueAtTime(0.32, when + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, when + 0.14);
      ns.connect(bp);
      bp.connect(g);
      g.connect(sfx);
      ns.start(when, 0, 0.15);
    };

    const popNote = (atSec: number, freq: number) => {
      if (atSec + 0.12 <= offsetSec) return;
      const when = t0 + Math.max(0, atSec - offsetSec);
      const osc = this.trackSource(ctx.createOscillator());
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.68, when);
      osc.frequency.exponentialRampToValueAtTime(freq, when + 0.045);
      g.gain.setValueAtTime(0.42, when);
      g.gain.exponentialRampToValueAtTime(0.001, when + 0.11);
      osc.connect(g);
      g.connect(sfx);
      osc.start(when);
      osc.stop(when + 0.12);
    };

    const whatsappDing = (atSec: number) => {
      if (atSec + 0.45 <= offsetSec) return;
      const when = t0 + Math.max(0, atSec - offsetSec);
      const notes = [1046.5, 1318.5];
      notes.forEach((f, idx) => {
        const start = when + idx * 0.085;
        const osc = this.trackSource(ctx.createOscillator());
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = f;
        g.gain.setValueAtTime(0.45, start);
        g.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
        osc.connect(g);
        g.connect(sfx);
        osc.start(start);
        osc.stop(start + 0.3);
      });
    };

    const goldenChime = (atSec: number, dur = 1.6) => {
      if (atSec + dur <= offsetSec) return;
      const when = t0 + Math.max(0, atSec - offsetSec);
      const freqs = [1174.66, 1760.0, 2349.32, 3520.0];
      freqs.forEach((f, idx) => {
        const osc = this.trackSource(ctx.createOscillator());
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = f;
        g.gain.setValueAtTime(0.001, when + idx * 0.025);
        g.gain.linearRampToValueAtTime(0.32 / (idx + 1), when + idx * 0.025 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0008, when + dur);
        osc.connect(g);
        g.connect(sfx);
        osc.start(when + idx * 0.025);
        osc.stop(when + dur + 0.05);
      });
    };

    const subBassImpact = (atSec: number, dur = 0.65) => {
      if (atSec + dur <= offsetSec) return;
      const when = t0 + Math.max(0, atSec - offsetSec);
      const osc = this.trackSource(ctx.createOscillator());
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(92, when);
      osc.frequency.exponentialRampToValueAtTime(36, when + dur);
      g.gain.setValueAtTime(0.001, when);
      g.gain.linearRampToValueAtTime(0.95, when + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, when + dur);
      osc.connect(g);
      g.connect(subBus);
      osc.start(when);
      osc.stop(when + dur + 0.05);
    };

    const whatsappBloop = (atSec: number) => {
      if (atSec + 0.18 <= offsetSec) return;
      const when = t0 + Math.max(0, atSec - offsetSec);
      const osc = this.trackSource(ctx.createOscillator());
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, when);
      osc.frequency.exponentialRampToValueAtTime(880, when + 0.075);
      g.gain.setValueAtTime(0.45, when);
      g.gain.exponentialRampToValueAtTime(0.001, when + 0.16);
      osc.connect(g);
      g.connect(sfx);
      osc.start(when);
      osc.stop(when + 0.17);
    };

    // 0-1s: WhatsApp Notification Ding + Link Tap
    whatsappDing(0.38);
    tapClick(2.15);

    // Scene Transitions (Whoosh)
    whoosh(3.85);
    whoosh(9.85);
    whoosh(15.85);
    whoosh(21.85);
    whoosh(31.85);
    whoosh(37.85);

    // 4 Home buttons appearing: 4 ascending pop notes
    popNote(4.25, 523.25); // C5
    popNote(4.6, 659.25); // E5
    popNote(4.95, 783.99); // G5
    popNote(5.3, 1046.5); // C6

    // Taps across Home / Ready App / Order Now / Calculate Quote
    tapClick(7.45);
    swipe(10.85);
    swipe(12.05);
    swipe(13.15);
    tapClick(14.55);

    // Tracking completion golden shiny Ding at ✓
    goldenChime(20.6, 1.35);

    // Custom idea fast keyboard clicks (23.0s - 26.2s)
    for (let t = 23.0; t <= 26.2; t += 0.11) {
      keyTick(t, ((t * 17) % 5) * 65);
    }
    tapClick(26.75);

    // Price & Duration reveal: Whoosh + -12 dB Sub-bass hit + Shimmer sparkle
    whoosh(27.55, 0.32);
    subBassImpact(27.68, 0.72);
    goldenChime(27.7, 1.5);

    // WhatsApp incoming reply bloops
    whatsappBloop(34.55);
    whatsappBloop(36.05);

    // Finale: Deep -12 dB Sub-bass + Long golden ring after brief silence
    subBassImpact(40.82, 0.85);
    goldenChime(41.4, 3.2);
  }
}
