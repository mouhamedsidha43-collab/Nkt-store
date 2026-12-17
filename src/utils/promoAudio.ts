export interface PromoAudioEngine {
  start: (offsetSeconds?: number) => void;
  stop: () => void;
  setMuted: (muted: boolean) => void;
  getStream: () => MediaStream | null;
  dispose: () => void;
}

const TOTAL_DURATION_S = 40;
const TRANSITION_TIMES_S = [6, 14, 21, 28, 34.5];

export function createPromoAudioEngine(): PromoAudioEngine {
  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let streamDest: MediaStreamAudioDestinationNode | null = null;
  let schedulerTimer: number | null = null;
  let isMuted = false;
  let isRunning = false;
  let activeNodes: Set<AudioNode> = new Set();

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

  function trackNode<T extends AudioNode>(node: T): T {
    activeNodes.add(node);
    return node;
  }

  function scheduleKick(time: number, intensity: number = 1) {
    if (!ctx || !masterGain) return;
    const osc = trackNode(ctx.createOscillator());
    const gain = trackNode(ctx.createGain());
    osc.type = 'sine';
    osc.frequency.setValueAtTime(132, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
    gain.gain.setValueAtTime(0.42 * intensity, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.24);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(time);
    osc.stop(time + 0.25);
  }

  function scheduleClap(time: number, intensity: number = 1) {
    if (!ctx || !masterGain) return;
    const bufferSize = Math.floor(ctx.sampleRate * 0.12);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
    }
    const noise = trackNode(ctx.createBufferSource());
    noise.buffer = buffer;

    const filter = trackNode(ctx.createBiquadFilter());
    filter.type = 'bandpass';
    filter.frequency.value = 1650;
    filter.Q.value = 1.1;

    const gain = trackNode(ctx.createGain());
    gain.gain.setValueAtTime(0.22 * intensity, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    noise.start(time);
    noise.stop(time + 0.13);
  }

  function scheduleBassNote(time: number, freq: number, dur: number, vol: number = 0.2) {
    if (!ctx || !masterGain) return;
    const osc = trackNode(ctx.createOscillator());
    const filter = trackNode(ctx.createBiquadFilter());
    const gain = trackNode(ctx.createGain());
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, time);
    filter.frequency.exponentialRampToValueAtTime(170, time + dur);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  function schedulePluck(time: number, freq: number, vol: number = 0.1) {
    if (!ctx || !masterGain) return;
    const osc = trackNode(ctx.createOscillator());
    const filter = trackNode(ctx.createBiquadFilter());
    const gain = trackNode(ctx.createGain());
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, time);
    filter.frequency.exponentialRampToValueAtTime(450, time + 0.22);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.24);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    osc.start(time);
    osc.stop(time + 0.26);
  }

  function scheduleWhistle(time: number) {
    if (!ctx || !masterGain) return;
    const osc1 = trackNode(ctx.createOscillator());
    const osc2 = trackNode(ctx.createOscillator());
    const lfo = trackNode(ctx.createOscillator());
    const lfoGain = trackNode(ctx.createGain());
    const gain = trackNode(ctx.createGain());

    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(2780, time);
    osc2.frequency.setValueAtTime(2940, time);

    lfo.frequency.value = 38;
    lfoGain.gain.value = 110;
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.11, time + 0.03);
    gain.gain.setValueAtTime(0.1, time + 0.28);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.45);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(masterGain);

    osc1.start(time);
    osc2.start(time);
    lfo.start(time);
    osc1.stop(time + 0.48);
    osc2.stop(time + 0.48);
    lfo.stop(time + 0.48);
  }

  function scheduleWhoosh(time: number) {
    if (!ctx || !masterGain) return;
    const dur = 0.42;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = trackNode(ctx.createBufferSource());
    noise.buffer = buffer;

    const filter = trackNode(ctx.createBiquadFilter());
    filter.type = 'bandpass';
    filter.Q.value = 1.8;
    filter.frequency.setValueAtTime(240, time);
    filter.frequency.exponentialRampToValueAtTime(2800, time + dur * 0.55);
    filter.frequency.exponentialRampToValueAtTime(420, time + dur);

    const gain = trackNode(ctx.createGain());
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.24, time + dur * 0.48);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    noise.start(time);
    noise.stop(time + dur + 0.02);
  }

  function scheduleTrophyChord(time: number) {
    if (!ctx || !masterGain) return;
    const notes = [146.83, 220.0, 293.66, 369.99, 440.0];
    notes.forEach((freq) => {
      if (!ctx || !masterGain) return;
      const osc = trackNode(ctx.createOscillator());
      const filter = trackNode(ctx.createBiquadFilter());
      const gain = trackNode(ctx.createGain());
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, time);
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(0.055, time + 0.25);
      gain.gain.setValueAtTime(0.05, time + 3.2);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 5.2);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      osc.start(time);
      osc.stop(time + 5.3);
    });
  }

  function stopInternal() {
    isRunning = false;
    if (schedulerTimer !== null) {
      window.clearInterval(schedulerTimer);
      schedulerTimer = null;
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

  function start(offsetSeconds: number = 0) {
    stopInternal();
    ensureContext();
    if (!ctx) return;

    isRunning = true;
    const baseCtxTime = ctx.currentTime + 0.04;
    const stepDur = 0.24; // ~125 BPM 8th-note groove
    const bassProgression = [73.42, 73.42, 87.31, 98.0, 110.0, 98.0, 87.31, 65.41]; // D2 F2 G2 A2...
    const arpNotes = [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 392.0, 587.33];

    let scheduledUpToTime = offsetSeconds;
    const triggeredTransitions = new Set<number>();
    let whistleDone = offsetSeconds > 0.6;
    let finaleDone = offsetSeconds > 34.8;

    const scheduleWindow = () => {
      if (!isRunning || !ctx) return;
      const nowCtx = ctx.currentTime;
      const elapsedPlayback = Math.max(0, nowCtx - baseCtxTime) + offsetSeconds;
      const horizonTimeline = Math.min(TOTAL_DURATION_S, elapsedPlayback + 1.2);

      if (!whistleDone && offsetSeconds <= 0.6) {
        whistleDone = true;
        scheduleWhistle(baseCtxTime + Math.max(0, 0.35 - offsetSeconds));
      }

      for (const t of TRANSITION_TIMES_S) {
        if (
          t >= offsetSeconds &&
          t <= horizonTimeline &&
          !triggeredTransitions.has(t)
        ) {
          triggeredTransitions.add(t);
          const ctxTrigger = baseCtxTime + (t - 0.18 - offsetSeconds);
          if (ctxTrigger >= nowCtx - 0.05) {
            scheduleWhoosh(Math.max(nowCtx, ctxTrigger));
            scheduleKick(Math.max(nowCtx, baseCtxTime + (t - offsetSeconds)), 1.25);
          }
        }
      }

      if (!finaleDone && horizonTimeline >= 34.5 && offsetSeconds < 38) {
        finaleDone = true;
        const ctxTrophy = baseCtxTime + Math.max(0, 34.5 - offsetSeconds);
        scheduleTrophyChord(Math.max(nowCtx, ctxTrophy));
      }

      let stepIndex = Math.ceil(scheduledUpToTime / stepDur);
      while (stepIndex * stepDur < horizonTimeline) {
        const timelineT = stepIndex * stepDur;
        const ctxT = baseCtxTime + (timelineT - offsetSeconds);
        if (ctxT >= nowCtx - 0.02) {
          const isBuildUp = timelineT < 6.0;
          const isFinale = timelineT >= 34.5;
          const beatStep = stepIndex % 4;

          if (beatStep === 0 || beatStep === 2) {
            scheduleKick(ctxT, isBuildUp ? 0.65 : isFinale ? 1.15 : 1.0);
          }
          if (!isBuildUp && beatStep === 2) {
            scheduleClap(ctxT, isFinale ? 1.1 : 0.85);
          }
          if (!isBuildUp && stepIndex % 2 === 0) {
            const barIdx = Math.floor(stepIndex / 8) % bassProgression.length;
            scheduleBassNote(
              ctxT,
              bassProgression[barIdx],
              stepDur * 1.7,
              isFinale ? 0.22 : 0.16
            );
          }
          if (timelineT >= 6.0) {
            const note = arpNotes[stepIndex % arpNotes.length];
            schedulePluck(ctxT, note, isFinale ? 0.12 : 0.085);
          }
        }
        stepIndex += 1;
        scheduledUpToTime = stepIndex * stepDur;
      }

      if (elapsedPlayback >= TOTAL_DURATION_S) {
        stopInternal();
      }
    };

    scheduleWindow();
    schedulerTimer = window.setInterval(scheduleWindow, 250);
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
