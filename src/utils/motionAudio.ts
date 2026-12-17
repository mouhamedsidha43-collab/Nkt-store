export interface MotionAudioEngine {
  start: (offsetSeconds?: number, durationSeconds?: 30 | 15) => void;
  stop: () => void;
  setMuted: (muted: boolean) => void;
  getStream: () => MediaStream | null;
  dispose: () => void;
}

export function createMotionAudioEngine(): MotionAudioEngine {
  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let streamDest: MediaStreamAudioDestinationNode | null = null;
  let timer: number | null = null;
  let isMuted = false;
  let isRunning = false;
  const activeNodes = new Set<AudioNode>();

  function ensureContext() {
    if (!ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext: typeof AudioContext})
          .webkitAudioContext;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = isMuted ? 0 : 0.75;
      masterGain.connect(ctx.destination);
      if (typeof ctx.createMediaStreamDestination === 'function') {
        streamDest = ctx.createMediaStreamDestination();
        masterGain.connect(streamDest);
      }
    }
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
  }

  function track<T extends AudioNode>(node: T): T {
    activeNodes.add(node);
    return node;
  }

  // Deep Dum (oriental drum bass hit)
  function scheduleDum(t: number, intensity: number = 1) {
    if (!ctx || !masterGain) return;
    const osc = track(ctx.createOscillator());
    const gain = track(ctx.createGain());
    osc.type = 'sine';
    osc.frequency.setValueAtTime(128, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.19);
    gain.gain.setValueAtTime(0.45 * intensity, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.3);
  }

  // Crisp Tak (tabla/darbuka slap)
  function scheduleTak(t: number, accent: boolean = false) {
    if (!ctx || !masterGain) return;
    const len = Math.floor(ctx.sampleRate * 0.08);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.22));
    }
    const src = track(ctx.createBufferSource());
    src.buffer = buf;

    const bp = track(ctx.createBiquadFilter());
    bp.type = 'bandpass';
    bp.frequency.value = 2400;
    bp.Q.value = 2.2;

    const gain = track(ctx.createGain());
    gain.gain.setValueAtTime(accent ? 0.24 : 0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(masterGain);
    src.start(t);
    src.stop(t + 0.09);
  }

  // Warm Piano Note with subtle Hijaz/Oriental scale melody
  function schedulePianoNote(t: number, freq: number, dur: number, vol: number = 0.14) {
    if (!ctx || !masterGain) return;
    const osc1 = track(ctx.createOscillator());
    const osc2 = track(ctx.createOscillator());
    const filter = track(ctx.createBiquadFilter());
    const gain = track(ctx.createGain());

    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 2, t);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2800, t);
    filter.frequency.exponentialRampToValueAtTime(750, t + dur);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + dur + 0.02);
    osc2.stop(t + dur + 0.02);
  }

  // Transition Whoosh
  function scheduleWhoosh(t: number, strength: number = 0.26) {
    if (!ctx || !masterGain) return;
    const dur = 0.36;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = track(ctx.createBufferSource());
    src.buffer = buf;

    const bp = track(ctx.createBiquadFilter());
    bp.type = 'bandpass';
    bp.Q.value = 1.7;
    bp.frequency.setValueAtTime(260, t);
    bp.frequency.exponentialRampToValueAtTime(3200, t + dur * 0.5);
    bp.frequency.exponentialRampToValueAtTime(420, t + dur);

    const g = track(ctx.createGain());
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(strength, t + dur * 0.45);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    src.connect(bp);
    bp.connect(g);
    g.connect(masterGain);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  // Crisp "Ding" at checkmark ✓ and WhatsApp pop
  function scheduleDing(t: number) {
    if (!ctx || !masterGain) return;
    [1046.5, 1567.98].forEach((freq, idx) => {
      if (!ctx || !masterGain) return;
      const osc = track(ctx.createOscillator());
      const gain = track(ctx.createGain());
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + idx * 0.065);
      gain.gain.setValueAtTime(0.16, t + idx * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.065 + 0.38);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t + idx * 0.065);
      osc.stop(t + idx * 0.065 + 0.4);
    });
  }

  function stopInternal() {
    isRunning = false;
    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
    for (const node of activeNodes) {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    activeNodes.clear();
  }

  function start(offsetSeconds: number = 0, durationSeconds: 30 | 15 = 30) {
    stopInternal();
    ensureContext();
    if (!ctx) return;

    isRunning = true;
    const baseCtxTime = ctx.currentTime + 0.04;
    const stepDur = 0.25; // 120 BPM crisp pulse

    // Subtle Hijaz-inspired piano sequence (D - Eb - F# - G - A - Bb - C - D)
    const pianoMelody = [293.66, 311.13, 369.99, 392.0, 440.0, 392.0, 369.99, 293.66];
    const pianoChords = [146.83, 196.0, 220.0, 146.83];

    const whooshTimes =
      durationSeconds === 30
        ? [4, 9, 13, 16, 19, 22, 26]
        : [2.2, 5.0, 8.2, 11.2];
    const dingTimes =
      durationSeconds === 30 ? [21.3, 23.8] : [10.4];

    const firedWhoosh = new Set<number>();
    const firedDings = new Set<number>();
    let scheduledUpTo = offsetSeconds;

    const tick = () => {
      if (!isRunning || !ctx) return;
      const now = ctx.currentTime;
      const elapsed = Math.max(0, now - baseCtxTime) + offsetSeconds;
      const horizon = Math.min(durationSeconds, elapsed + 1.1);

      for (const w of whooshTimes) {
        if (w >= offsetSeconds && w <= horizon && !firedWhoosh.has(w)) {
          firedWhoosh.add(w);
          const wt = Math.max(now, baseCtxTime + (w - 0.16 - offsetSeconds));
          scheduleWhoosh(wt, w === 9 ? 0.34 : 0.24);
          scheduleDum(Math.max(now, baseCtxTime + (w - offsetSeconds)), 1.3);
        }
      }

      for (const d of dingTimes) {
        if (d >= offsetSeconds && d <= horizon && !firedDings.has(d)) {
          firedDings.add(d);
          scheduleDing(Math.max(now, baseCtxTime + (d - offsetSeconds)));
        }
      }

      let stepIdx = Math.ceil(scheduledUpTo / stepDur);
      while (stepIdx * stepDur < horizon) {
        const tl = stepIdx * stepDur;
        const ct = baseCtxTime + (tl - offsetSeconds);
        if (ct >= now - 0.02) {
          const isIntro = durationSeconds === 30 ? tl < 4.0 : tl < 2.2;
          const isRevealOrCards = durationSeconds === 30 ? tl >= 9.0 : tl >= 5.0;

          // Maqsoum / energetic oriental-modern drum pattern
          const patternBeat = stepIdx % 8;
          if (patternBeat === 0 || patternBeat === 3 || patternBeat === 6) {
            scheduleDum(ct, isIntro ? 0.65 : isRevealOrCards ? 1.05 : 0.85);
          }
          if (!isIntro && (patternBeat === 2 || patternBeat === 4 || patternBeat === 7)) {
            scheduleTak(ct, patternBeat === 2);
          }

          // Piano arpeggio + chord root
          if (stepIdx % 2 === 0) {
            const pFreq = pianoMelody[(stepIdx / 2) % pianoMelody.length];
            schedulePianoNote(ct, pFreq, stepDur * 1.8, isIntro ? 0.1 : 0.13);
          }
          if (stepIdx % 4 === 0) {
            const cFreq = pianoChords[(stepIdx / 4) % pianoChords.length];
            schedulePianoNote(ct, cFreq, stepDur * 3.5, 0.12);
          }
        }
        stepIdx += 1;
        scheduledUpTo = stepIdx * stepDur;
      }

      if (elapsed >= durationSeconds) {
        stopInternal();
      }
    };

    tick();
    timer = window.setInterval(tick, 220);
  }

  return {
    start,
    stop: stopInternal,
    setMuted: (muted: boolean) => {
      isMuted = muted;
      if (masterGain && ctx) {
        masterGain.gain.setTargetAtTime(muted ? 0 : 0.75, ctx.currentTime, 0.04);
      }
    },
    getStream: () => streamDest?.stream ?? null,
    dispose: () => {
      stopInternal();
      if (ctx) {
        void ctx.close().catch(() => {});
        ctx = null;
      }
    },
  };
}
