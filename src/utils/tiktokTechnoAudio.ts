export interface TikTokAudioEngine {
  start: (offsetSeconds?: number) => void;
  stop: () => void;
  setMuted: (muted: boolean) => void;
  getStream: () => MediaStream | null;
  dispose: () => void;
}

const DURATION_S = 30;
// 115 BPM -> quarter note = 60 / 115 = 0.52174s, eighth note = 0.26087s
const STEP_S = 60 / 115 / 2;

export function createTikTokTechnoAudioEngine(): TikTokAudioEngine {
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
      masterGain.gain.value = isMuted ? 0 : 0.72;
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

  function scheduleKick(t: number, punch: number = 1) {
    if (!ctx || !masterGain) return;
    const osc = track(ctx.createOscillator());
    const gain = track(ctx.createGain());
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, t);
    osc.frequency.exponentialRampToValueAtTime(44, t + 0.13);
    gain.gain.setValueAtTime(0.45 * punch, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  function scheduleHat(t: number, accent: boolean) {
    if (!ctx || !masterGain) return;
    const len = Math.floor(ctx.sampleRate * 0.055);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
    }
    const src = track(ctx.createBufferSource());
    src.buffer = buf;
    const hp = track(ctx.createBiquadFilter());
    hp.type = 'highpass';
    hp.frequency.value = 6500;
    const g = track(ctx.createGain());
    g.gain.setValueAtTime(accent ? 0.14 : 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    src.connect(hp);
    hp.connect(g);
    g.connect(masterGain);
    src.start(t);
    src.stop(t + 0.06);
  }

  function scheduleTechnoBass(t: number, freq: number, vol: number = 0.2) {
    if (!ctx || !masterGain) return;
    const osc = track(ctx.createOscillator());
    const filter = track(ctx.createBiquadFilter());
    const gain = track(ctx.createGain());
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(640, t);
    filter.frequency.exponentialRampToValueAtTime(160, t + STEP_S * 0.85);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + STEP_S * 0.9);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    osc.start(t);
    osc.stop(t + STEP_S);
  }

  function scheduleSynthLead(t: number, freq: number, vol: number = 0.085) {
    if (!ctx || !masterGain) return;
    const osc = track(ctx.createOscillator());
    const filter = track(ctx.createBiquadFilter());
    const gain = track(ctx.createGain());
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, t);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1900, t);
    filter.frequency.exponentialRampToValueAtTime(520, t + 0.18);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.22);
  }

  function scheduleWhoosh(t: number, strength: number = 0.28) {
    if (!ctx || !masterGain) return;
    const dur = 0.45;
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
    bp.Q.value = 1.6;
    bp.frequency.setValueAtTime(220, t);
    bp.frequency.exponentialRampToValueAtTime(3400, t + dur * 0.55);
    bp.frequency.exponentialRampToValueAtTime(380, t + dur);
    const g = track(ctx.createGain());
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(strength, t + dur * 0.5);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(masterGain);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  function scheduleNotificationDing(t: number) {
    if (!ctx || !masterGain) return;
    const notes = [880, 1318.51];
    notes.forEach((freq, i) => {
      if (!ctx || !masterGain) return;
      const osc = track(ctx.createOscillator());
      const gain = track(ctx.createGain());
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + i * 0.07);
      gain.gain.setValueAtTime(0.14, t + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.28);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t + i * 0.07);
      osc.stop(t + i * 0.07 + 0.3);
    });
  }

  function stopInternal() {
    isRunning = false;
    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
    for (const n of activeNodes) {
      try {
        if ('stop' in n && typeof (n as OscillatorNode).stop === 'function') {
          (n as OscillatorNode).stop();
        }
        n.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    activeNodes.clear();
  }

  function start(offsetSeconds: number = 0) {
    stopInternal();
    ensureContext();
    if (!ctx) return;

    isRunning = true;
    const baseCtxTime = ctx.currentTime + 0.04;
    const bassSeq = [65.41, 65.41, 77.78, 87.31, 98.0, 87.31, 77.78, 58.27]; // C minor techno drive
    const leadSeq = [261.63, 311.13, 392.0, 466.16, 392.0, 311.13, 349.23, 523.25];
    const whooshMarks = [3, 8, 12, 14.5, 17, 19.5, 22, 27];
    const dingMarks = [22.6, 23.8, 25.0];

    const firedWhoosh = new Set<number>();
    const firedDings = new Set<number>();
    let scheduledUpTo = offsetSeconds;

    const pump = () => {
      if (!isRunning || !ctx) return;
      const now = ctx.currentTime;
      const elapsed = Math.max(0, now - baseCtxTime) + offsetSeconds;
      const horizon = Math.min(DURATION_S, elapsed + 1.1);

      for (const w of whooshMarks) {
        if (w >= offsetSeconds && w <= horizon && !firedWhoosh.has(w)) {
          firedWhoosh.add(w);
          const triggerAt = Math.max(now, baseCtxTime + (w - 0.16 - offsetSeconds));
          scheduleWhoosh(triggerAt, w === 8 ? 0.36 : 0.22);
          if (w === 8) {
            scheduleKick(Math.max(now, baseCtxTime + (w - offsetSeconds)), 1.35);
          }
        }
      }

      for (const d of dingMarks) {
        if (d >= offsetSeconds && d <= horizon && !firedDings.has(d)) {
          firedDings.add(d);
          const triggerAt = Math.max(now, baseCtxTime + (d - offsetSeconds));
          scheduleNotificationDing(triggerAt);
        }
      }

      let stepIdx = Math.ceil(scheduledUpTo / STEP_S);
      while (stepIdx * STEP_S < horizon) {
        const tl = stepIdx * STEP_S;
        const ct = baseCtxTime + (tl - offsetSeconds);
        if (ct >= now - 0.02) {
          const isHook = tl < 3.0;
          const isBuild = tl >= 3.0 && tl < 8.0;
          const isDrop = tl >= 8.0 && tl < 27.0;

          if (stepIdx % 2 === 0) {
            scheduleKick(ct, isHook ? 0.55 : isDrop ? 1.05 : 0.85);
          }
          if (!isHook && stepIdx % 2 === 1) {
            scheduleHat(ct, stepIdx % 4 === 3);
          }
          if (!isHook) {
            const bIdx = Math.floor(stepIdx / 2) % bassSeq.length;
            scheduleTechnoBass(
              ct,
              bassSeq[bIdx],
              isBuild ? 0.14 : isDrop ? 0.22 : 0.18
            );
          }
          if (tl >= 8.0) {
            const lIdx = stepIdx % leadSeq.length;
            scheduleSynthLead(ct, leadSeq[lIdx], tl >= 27 ? 0.1 : 0.075);
          }
        }
        stepIdx += 1;
        scheduledUpTo = stepIdx * STEP_S;
      }

      if (elapsed >= DURATION_S) {
        stopInternal();
      }
    };

    pump();
    timer = window.setInterval(pump, 220);
  }

  return {
    start,
    stop: stopInternal,
    setMuted: (muted: boolean) => {
      isMuted = muted;
      if (masterGain && ctx) {
        masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, ctx.currentTime, 0.04);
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
