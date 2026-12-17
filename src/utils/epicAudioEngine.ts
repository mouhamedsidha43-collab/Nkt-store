import {dbToGain, detectVoiceSegments} from './journeyAudioMixer';

export interface EpicVoiceCue {
  index: number;
  start: number;
  end: number;
  targetStart: number;
  maxEnd: number;
  title: string;
  text: string;
}

export const EPIC_VOICE_CUES: EpicVoiceCue[] = [
  {
    index: 0,
    start: 0,
    end: 8,
    targetStart: 0.7,
    maxEnd: 7.5,
    title: 'كثبان موريتانيا الذهبية',
    text: 'مِنْ رِمالِ مورِيتانيا الذَّهَبِيَّة… يَبْدَأُ تَحَوُّلُ تِجارَتِكَ.',
  },
  {
    index: 1,
    start: 8,
    end: 16,
    targetStart: 8.7,
    maxEnd: 15.5,
    title: 'الهاتف والأزرار الأربعة',
    text: 'أَرْبَعُ بَوّاباتٍ رَقْمِيَّةٍ فاخِرَةٍ… تَجْمَعُ كُلَّ أَعْمالِكَ في شاشَةٍ واحِدَةٍ.',
  },
  {
    index: 2,
    start: 16,
    end: 24,
    targetStart: 16.6,
    maxEnd: 23.5,
    title: 'تموج الزجاج و30 أيقونة',
    text: 'بِلَمْسَةٍ واحِدَةٍ… يَنْفَتِحُ أَمامَكَ ثَلاثونَ تَطْبيقاً جاهِزاً.',
  },
  {
    index: 3,
    start: 24,
    end: 32,
    targetStart: 24.6,
    maxEnd: 31.5,
    title: 'تاجر موريتانيا والمدينة الحديثة',
    text: 'تَطْبيقُكَ الخاصُّ يُضيءُ مَتْجَرَكَ… وَيَمْنَحُكَ حُضوراً عالَمِيّاً.',
  },
  {
    index: 4,
    start: 32,
    end: 42,
    targetStart: 32.6,
    maxEnd: 41.5,
    title: 'مونتاج التصميم والتوصيل والأمان',
    text: 'مِنْ تَصْميمِ الفِكْرَةِ… إلى تَتَبُّعِ الشَّحْنةِ… وَتَسْجيلِ كُلِّ عَميلٍ بِأَمانٍ.',
  },
  {
    index: 5,
    start: 42,
    end: 50,
    targetStart: 42.6,
    maxEnd: 49.4,
    title: 'الغوص في دوامة الزمرد والذهب',
    text: 'ادْخُلْ عالَماً رَقْمِيّاً صُمِّمَ بِفَخامَةٍ لِيَليقَ بِطُموحِكَ.',
  },
  {
    index: 6,
    start: 50,
    end: 60,
    targetStart: 52.0,
    maxEnd: 59.5,
    title: 'شعار الغبار الذهبي والختام',
    text: 'شَرِكَةُ مورِيتانيا لِلتَّطْبيقات… تَطْبيقُكَ يَبْدَأُ هُنا.',
  },
];

const VOICE_GAIN = dbToGain(-5.5);
const ORCH_NOMINAL = dbToGain(-23);
const ORCH_DUCK = dbToGain(-32);
const WHOOSH_GAIN = dbToGain(-17);
const BASS_IMPACT_GAIN = dbToGain(-10);

export class EpicAudioEngine {
  private ctx: AudioContext | null = null;
  private outGain: GainNode | null = null;
  private voiceBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private subBus: GainNode | null = null;
  private streamDest: MediaStreamAudioDestinationNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private voiceBuf: AudioBuffer | null = null;
  private sources: AudioScheduledSourceNode[] = [];
  private isMuted = false;
  private voiceReady = false;
  private voicePromise: Promise<boolean> | null = null;

  private ensure(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext: typeof AudioContext})
          .webkitAudioContext;
      this.ctx = new AudioCtx({sampleRate: 48000});

      const mixInput = this.ctx.createGain();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 6;
      comp.ratio.value = 4.5;
      comp.attack.value = 0.004;
      comp.release.value = 0.16;

      const makeup = this.ctx.createGain();
      makeup.gain.value = 1.15;

      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.value = -1.0;
      limiter.knee.value = 0;
      limiter.ratio.value = 20;
      limiter.attack.value = 0.001;
      limiter.release.value = 0.08;

      this.outGain = this.ctx.createGain();
      this.outGain.gain.value = this.isMuted ? 0 : 1;

      this.voiceBus = this.ctx.createGain();
      this.voiceBus.gain.value = VOICE_GAIN;

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = ORCH_NOMINAL;

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = WHOOSH_GAIN;

      this.subBus = this.ctx.createGain();
      this.subBus.gain.value = BASS_IMPACT_GAIN;

      this.voiceBus.connect(mixInput);
      this.musicBus.connect(mixInput);
      this.sfxBus.connect(mixInput);
      this.subBus.connect(mixInput);

      mixInput.connect(comp);
      comp.connect(makeup);
      makeup.connect(limiter);
      limiter.connect(this.outGain);
      this.outGain.connect(this.ctx.destination);

      this.streamDest = this.ctx.createMediaStreamDestination();
      limiter.connect(this.streamDest);

      const len = this.ctx.sampleRate * 2;
      const nb = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const ch = nb.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      this.noiseBuf = nb;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public isVoiceoverReady(): boolean {
    return this.voiceReady && this.voiceBuf !== null;
  }

  public async preloadVoiceover(): Promise<boolean> {
    if (this.voiceReady && this.voiceBuf) return true;
    if (this.voicePromise) return this.voicePromise;

    this.voicePromise = (async () => {
      try {
        const ctx = this.ensure();
        const res = await fetch('/api/epic-voiceover');
        if (!res.ok) return false;
        const arr = await res.arrayBuffer();
        if (arr.byteLength < 1000) return false;
        this.voiceBuf = await ctx.decodeAudioData(arr);
        this.voiceReady = true;
        return true;
      } catch {
        return false;
      } finally {
        this.voicePromise = null;
      }
    })();

    return this.voicePromise;
  }

  public async prepareForExport(): Promise<MediaStream | null> {
    const ctx = this.ensure();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (this.streamDest) {
      const osc = this.track(ctx.createOscillator());
      const g = ctx.createGain();
      osc.frequency.value = 30;
      g.gain.value = 0.00001;
      osc.connect(g);
      g.connect(this.streamDest);
      osc.start();
    }
    return this.streamDest?.stream ?? null;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.outGain && this.ctx) {
      this.outGain.gain.setTargetAtTime(
        muted ? 0 : 1,
        this.ctx.currentTime,
        0.02
      );
    }
  }

  public stop() {
    for (const s of this.sources) {
      try {
        s.stop();
        s.disconnect();
      } catch {
        // ignore stopped nodes
      }
    }
    this.sources = [];
    if (this.ctx && this.musicBus) {
      this.musicBus.gain.cancelScheduledValues(this.ctx.currentTime);
      this.musicBus.gain.setValueAtTime(ORCH_NOMINAL, this.ctx.currentTime);
    }
  }

  private track<T extends AudioScheduledSourceNode>(s: T): T {
    this.sources.push(s);
    return s;
  }

  public startFrom(offsetSec: number, endingOnlyVoice = false) {
    this.stop();
    const ctx = this.ensure();
    const t0 = ctx.currentTime + 0.04;
    const off = Math.max(0, Math.min(59.9, offsetSec));

    this.scheduleOrchestralAndDesertScore(ctx, t0, off);
    this.scheduleTransitionWhooshesAndImpacts(ctx, t0, off);
    this.scheduleVoiceAndDuck(ctx, t0, off, endingOnlyVoice);
  }

  private scheduleVoiceAndDuck(
    ctx: AudioContext,
    t0: number,
    off: number,
    endingOnlyVoice: boolean
  ) {
    if (!this.voiceBus || !this.musicBus) return;
    const mg = this.musicBus.gain;
    mg.cancelScheduledValues(t0);
    mg.setValueAtTime(ORCH_NOMINAL, t0);

    const duckWindows: Array<{start: number; end: number}> = [];

    if (this.voiceBuf) {
      const segs = detectVoiceSegments(this.voiceBuf, EPIC_VOICE_CUES.length);
      for (let i = 0; i < EPIC_VOICE_CUES.length; i++) {
        if (endingOnlyVoice && i !== EPIC_VOICE_CUES.length - 1) continue;
        const cue = EPIC_VOICE_CUES[i];
        const seg = segs[i];
        if (!seg) continue;

        const maxAllowed = Math.max(0.5, cue.maxEnd - cue.targetStart);
        const dur = Math.min(maxAllowed, seg.endSec - seg.startSec);
        const cEnd = cue.targetStart + dur;
        duckWindows.push({start: cue.targetStart, end: cEnd});

        if (cEnd <= off) continue;

        const src = this.track(ctx.createBufferSource());
        src.buffer = this.voiceBuf;
        src.connect(this.voiceBus);

        if (off <= cue.targetStart) {
          src.start(t0 + (cue.targetStart - off), seg.startSec, dur);
        } else {
          const skip = off - cue.targetStart;
          if (dur - skip > 0.05) {
            src.start(t0, seg.startSec + skip, dur - skip);
          }
        }
      }
    } else {
      for (let i = 0; i < EPIC_VOICE_CUES.length; i++) {
        if (endingOnlyVoice && i !== EPIC_VOICE_CUES.length - 1) continue;
        const cue = EPIC_VOICE_CUES[i];
        duckWindows.push({start: cue.targetStart, end: cue.maxEnd - 0.5});
      }
    }

    for (const w of duckWindows) {
      if (w.end <= off) continue;
      mg.setTargetAtTime(ORCH_DUCK, t0 + Math.max(0, w.start - 0.16 - off), 0.07);
      mg.setTargetAtTime(
        ORCH_NOMINAL,
        t0 + Math.max(0, w.end + 0.18 - off),
        0.16
      );
    }

    // Flash-to-black breath pause (49.6s -> 50.15s) right before deep bass logo hit
    if (off < 50.2) {
      mg.setValueAtTime(0.0001, t0 + Math.max(0, 49.65 - off));
      mg.setTargetAtTime(ORCH_NOMINAL, t0 + Math.max(0, 50.25 - off), 0.12);
    }
  }

  private scheduleOrchestralAndDesertScore(
    ctx: AudioContext,
    t0: number,
    off: number
  ) {
    if (!this.musicBus) return;
    const bus = this.musicBus;

    const stringChord = (
      at: number,
      freqs: number[],
      dur: number,
      vol = 0.24
    ) => {
      if (at + dur <= off) return;
      const w = t0 + Math.max(0, at - off);
      const env = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(950, w);
      lp.frequency.linearRampToValueAtTime(2100, w + Math.min(2.2, dur * 0.4));
      lp.frequency.linearRampToValueAtTime(900, w + dur);

      env.gain.setValueAtTime(0.0001, w);
      env.gain.linearRampToValueAtTime(vol, w + Math.min(1.1, dur * 0.28));
      env.gain.setValueAtTime(vol * 0.9, w + Math.max(0.5, dur - 0.7));
      env.gain.exponentialRampToValueAtTime(0.0008, w + dur);

      env.connect(lp);
      lp.connect(bus);

      for (const f of freqs) {
        const o1 = this.track(ctx.createOscillator());
        const o2 = this.track(ctx.createOscillator());
        o1.type = 'sawtooth';
        o1.frequency.value = f * 0.998;
        o2.type = 'triangle';
        o2.frequency.value = f * 1.002;
        const g = ctx.createGain();
        g.gain.value = 0.35 / freqs.length;
        o1.connect(g);
        o2.connect(g);
        g.connect(env);
        o1.start(w);
        o2.start(w);
        o1.stop(w + dur + 0.08);
        o2.stop(w + dur + 0.08);
      }
    };

    const bendirDrum = (at: number, intensity = 0.35) => {
      if (at + 0.5 <= off) return;
      const w = t0 + Math.max(0, at - off);
      const osc = this.track(ctx.createOscillator());
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(118, w);
      osc.frequency.exponentialRampToValueAtTime(52, w + 0.34);
      g.gain.setValueAtTime(0.001, w);
      g.gain.linearRampToValueAtTime(intensity, w + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, w + 0.38);
      osc.connect(g);
      g.connect(bus);
      osc.start(w);
      osc.stop(w + 0.42);
    };

    const desertShaker = (at: number, intensity = 0.14) => {
      if (at + 0.1 <= off || !this.noiseBuf) return;
      const w = t0 + Math.max(0, at - off);
      const ns = this.track(ctx.createBufferSource());
      ns.buffer = this.noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 4800;
      hp.Q.value = 1.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(intensity, w);
      g.gain.exponentialRampToValueAtTime(0.0008, w + 0.08);
      ns.connect(hp);
      hp.connect(g);
      g.connect(bus);
      ns.start(w, 0, 0.09);
    };

    const harpNote = (at: number, f: number, vol = 0.25) => {
      if (at + 1.2 <= off) return;
      const w = t0 + Math.max(0, at - off);
      const o = this.track(ctx.createOscillator());
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.001, w);
      g.gain.linearRampToValueAtTime(vol, w + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, w + 1.15);
      o.connect(g);
      g.connect(bus);
      o.start(w);
      o.stop(w + 1.2);
    };

    // Cinematic D-Hijaz / D-minor orchestral progression building 0s -> 60s
    const prog = [
      {at: 0, dur: 8, freqs: [73.42, 146.83, 220.0, 293.66], vol: 0.2}, // S1 Dunes
      {at: 8, dur: 8, freqs: [73.42, 146.83, 233.08, 349.23], vol: 0.26}, // S2 Phone
      {at: 16, dur: 8, freqs: [87.31, 174.61, 261.63, 392.0], vol: 0.32}, // S3 Fireflies
      {at: 24, dur: 8, freqs: [65.41, 130.81, 220.0, 329.63], vol: 0.38}, // S4 City/Owner
      {at: 32, dur: 10, freqs: [73.42, 146.83, 220.0, 349.23, 440.0], vol: 0.44}, // S5 Montage
      {at: 42, dur: 7.5, freqs: [82.41, 164.81, 277.18, 440.0, 554.37], vol: 0.5}, // S6 Vortex riser
      {at: 50.25, dur: 9.75, freqs: [73.42, 146.83, 220.0, 293.66, 440.0], vol: 0.36}, // S7 Finale resolve
    ];

    for (const c of prog) {
      stringChord(c.at, c.freqs, c.dur, c.vol);
    }

    // Light desert percussion building gradually from 2s to 49.5s
    for (let t = 2.0; t < 49.5; t += 0.5) {
      const idx = Math.round(t * 2);
      const energy = 0.22 + (t / 49.5) * 0.55;
      if (idx % 4 === 0) {
        bendirDrum(t, 0.38 * energy);
      } else if (idx % 4 === 2 && t >= 12) {
        bendirDrum(t, 0.26 * energy);
      }
      if (t >= 8 && idx % 2 === 1) {
        desertShaker(t, 0.16 * energy);
      }
      if (t >= 16 && idx % 4 === 0) {
        const arp = [293.66, 349.23, 440.0, 587.33];
        harpNote(t, arp[(idx / 4) % arp.length], 0.18 * energy);
      }
    }

    // Gentle golden harp resolve arpeggio in Scene 7
    harpNote(50.35, 293.66, 0.26);
    harpNote(50.65, 440.0, 0.24);
    harpNote(50.95, 587.33, 0.28);
  }

  private scheduleTransitionWhooshesAndImpacts(
    ctx: AudioContext,
    t0: number,
    off: number
  ) {
    if (!this.sfxBus || !this.subBus) return;
    const sfx = this.sfxBus;
    const sub = this.subBus;

    const whoosh = (at: number, dur = 0.55) => {
      if (at + dur <= off || !this.noiseBuf) return;
      const w = t0 + Math.max(0, at - off);
      const ns = this.track(ctx.createBufferSource());
      ns.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.3;
      bp.frequency.setValueAtTime(240, w);
      bp.frequency.exponentialRampToValueAtTime(2600, w + dur * 0.5);
      bp.frequency.exponentialRampToValueAtTime(320, w + dur);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, w);
      g.gain.linearRampToValueAtTime(0.55, w + dur * 0.45);
      g.gain.exponentialRampToValueAtTime(0.001, w + dur);

      ns.connect(bp);
      bp.connect(g);
      g.connect(sfx);
      ns.start(w, 0, dur);
    };

    const deepBassHit = (at: number, dur = 1.6) => {
      if (at + dur <= off) return;
      const w = t0 + Math.max(0, at - off);
      const osc = this.track(ctx.createOscillator());
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(98, w);
      osc.frequency.exponentialRampToValueAtTime(32, w + dur);
      g.gain.setValueAtTime(0.001, w);
      g.gain.linearRampToValueAtTime(0.95, w + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, w + dur);
      osc.connect(g);
      g.connect(sub);
      osc.start(w);
      osc.stop(w + dur + 0.06);
    };

    const sparkleBurst = (at: number) => {
      if (at + 1.8 <= off) return;
      const w = t0 + Math.max(0, at - off);
      [1174.66, 1760.0, 2349.32, 3520.0].forEach((f, idx) => {
        const o = this.track(ctx.createOscillator());
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.001, w + idx * 0.04);
        g.gain.linearRampToValueAtTime(0.28 / (idx + 1), w + idx * 0.04 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0008, w + 1.7);
        o.connect(g);
        g.connect(sfx);
        o.start(w + idx * 0.04);
        o.stop(w + 1.8);
      });
    };

    // Whoosh on EVERY scene transition
    whoosh(7.75, 0.55);
    whoosh(15.75, 0.55);
    whoosh(23.75, 0.55);
    whoosh(31.75, 0.55);
    whoosh(41.75, 0.65);
    whoosh(49.55, 0.5);

    // Firefly glass ripple burst at Scene 3 (18.4s)
    sparkleBurst(18.4);

    // Scene 7 Deep Sub-bass Hit + Gold Dust Chime (50.25s)
    deepBassHit(50.25, 1.8);
    sparkleBurst(50.3);
  }
}
