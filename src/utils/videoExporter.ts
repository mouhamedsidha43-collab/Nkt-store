/**
 * Patches the EBML `Duration` element inside a recorded WebM Blob so media players
 * and mobile galleries read the exact video length instead of showing 0:00.
 */
export async function injectWebmDuration(
  rawBlob: Blob,
  durationMs: number
): Promise<Blob> {
  try {
    const buf = await rawBlob.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const view = new DataView(buf);

    // Search first 12KB for WebM Info segment ID: 0x15 0x49 0xA9 0x66
    const limit = Math.min(bytes.length - 16, 12288);
    let infoStart = -1;
    for (let i = 0; i < limit; i++) {
      if (
        bytes[i] === 0x15 &&
        bytes[i + 1] === 0x49 &&
        bytes[i + 2] === 0xa9 &&
        bytes[i + 3] === 0x66
      ) {
        infoStart = i;
        break;
      }
    }
    if (infoStart === -1) return rawBlob;

    // Look for TimecodeScale (0x2A 0xD7 0xB1) or Duration (0x44 0x89) inside Info
    let timecodeScale = 1_000_000;
    const scanEnd = Math.min(bytes.length - 12, infoStart + 256);
    for (let i = infoStart + 4; i < scanEnd; i++) {
      if (
        bytes[i] === 0x2a &&
        bytes[i + 1] === 0xd7 &&
        bytes[i + 2] === 0xb1
      ) {
        const sizeByte = bytes[i + 3];
        const sizeLen = sizeByte & 0x7f;
        if (sizeLen > 0 && sizeLen <= 4 && i + 4 + sizeLen <= bytes.length) {
          let val = 0;
          for (let b = 0; b < sizeLen; b++) {
            val = val * 256 + bytes[i + 4 + b];
          }
          if (val > 0) timecodeScale = val;
        }
      }
      if (bytes[i] === 0x44 && bytes[i + 1] === 0x89) {
        const sizeByte = bytes[i + 2];
        const dataSize = sizeByte & 0x7f;
        const scaled = (durationMs * 1_000_000) / timecodeScale;
        if (dataSize === 4 && i + 7 <= bytes.length) {
          const out = bytes.slice();
          new DataView(out.buffer).setFloat32(i + 3, scaled, false);
          return new Blob([out], {type: rawBlob.type || 'video/webm'});
        }
        if (dataSize === 8 && i + 11 <= bytes.length) {
          const out = bytes.slice();
          new DataView(out.buffer).setFloat64(i + 3, scaled, false);
          return new Blob([out], {type: rawBlob.type || 'video/webm'});
        }
      }
    }
    return rawBlob;
  } catch {
    return rawBlob;
  }
}

export interface VideoExportOptions {
  canvas: HTMLCanvasElement;
  durationSec: number;
  filenameBase: string;
  drawFrame: (timeSec: number) => void;
  onProgress?: (percent: number, timeSec: number) => void;
  onStageChange?: (stage: 'recording' | 'converting' | 'done') => void;
  prepareAudioStream?: () => Promise<MediaStream | null>;
  startAudio?: () => void;
  stopAudio?: () => void;
  remuxEndpoint?: string;
}

export interface VideoExportResult {
  downloadUrl: string;
  filename: string;
  format: 'mp4' | 'webm';
  durationSec: number;
}

export function triggerFileDownload(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function exportCanvasVideo(
  opts: VideoExportOptions
): Promise<VideoExportResult> {
  const {
    canvas,
    durationSec,
    filenameBase,
    drawFrame,
    onProgress,
    onStageChange,
    prepareAudioStream,
    startAudio,
    stopAudio,
    remuxEndpoint = '/api/video/remux-mp4',
  } = opts;

  onStageChange?.('recording');

  const audioStream = prepareAudioStream ? await prepareAudioStream() : null;
  const canvasStream = canvas.captureStream(30);
  const videoTrack = canvasStream.getVideoTracks()[0];

  const tracks: MediaStreamTrack[] = [];
  if (videoTrack) tracks.push(videoTrack);
  if (audioStream) {
    for (const at of audioStream.getAudioTracks()) {
      tracks.push(at);
    }
  }
  const combined = new MediaStream(tracks);

  const mimeCandidates = [
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  const mimeType =
    mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? 'video/webm';

  const recorder = new MediaRecorder(combined, {
    mimeType,
    videoBitsPerSecond: 6_000_000,
    audioBitsPerSecond: 192_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  const stoppedPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onerror = () => reject(new Error('تعذر تسجيل الفيديو'));
    recorder.onstop = () => {
      resolve(new Blob(chunks, {type: mimeType}));
    };
  });

  // Render initial frame before starting recorder so stream has valid pixels immediately
  drawFrame(0);
  recorder.start(500);
  startAudio?.();

  const startPerf = performance.now();
  let stopped = false;

  await new Promise<void>((resolve) => {
    let rafId = 0;
    const finishRecording = () => {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(rafId);
      clearInterval(safetyInterval);
      stopAudio?.();
      try {
        if (recorder.state === 'recording') {
          recorder.requestData();
        }
      } catch {
        // ignore requestData unsupported
      }
      setTimeout(() => {
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
        resolve();
      }, 320);
    };

    const tick = () => {
      if (stopped) return;
      const elapsed = (performance.now() - startPerf) / 1000;
      const t = Math.min(durationSec, elapsed);
      drawFrame(t);
      onProgress?.(Math.min(99, Math.round((t / durationSec) * 100)), t);
      if (elapsed >= durationSec) {
        finishRecording();
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    // Safety timer prevents 0-frame stalls if mobile tab dims or drops rAF frames
    const safetyInterval = window.setInterval(() => {
      if (stopped) return;
      const elapsed = (performance.now() - startPerf) / 1000;
      const t = Math.min(durationSec, elapsed);
      drawFrame(t);
      if (elapsed >= durationSec) {
        finishRecording();
      }
    }, 34);

    rafId = requestAnimationFrame(tick);
  });

  const rawBlob = await stoppedPromise;
  const fixedWebmBlob = await injectWebmDuration(
    rawBlob,
    Math.round(durationSec * 1000)
  );

  // Convert recorded WebM on server via FFmpeg to universal H.264 + AAC MP4 with faststart metadata
  onStageChange?.('converting');
  try {
    const res = await fetch(remuxEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': fixedWebmBlob.type || 'video/webm',
        'X-Video-Filename': filenameBase,
        'X-Video-Duration': String(durationSec),
      },
      body: fixedWebmBlob,
    });

    if (res.ok) {
      const payload = (await res.json()) as {
        ok?: boolean;
        downloadUrl?: string;
        durationSec?: number;
      };
      if (payload.ok && payload.downloadUrl) {
        const finalName = `${filenameBase}.mp4`;
        const absUrl = payload.downloadUrl.startsWith('http')
          ? payload.downloadUrl
          : `${window.location.origin}${payload.downloadUrl}`;
        triggerFileDownload(absUrl, finalName);
        onStageChange?.('done');
        onProgress?.(100, durationSec);
        return {
          downloadUrl: absUrl,
          filename: finalName,
          format: 'mp4',
          durationSec: payload.durationSec || durationSec,
        };
      }
    }
  } catch {
    // Graceful fallback below if remux endpoint is unreachable
  }

  const fallbackName = `${filenameBase}.webm`;
  const blobUrl = URL.createObjectURL(fixedWebmBlob);
  triggerFileDownload(blobUrl, fallbackName);
  onStageChange?.('done');
  onProgress?.(100, durationSec);
  return {
    downloadUrl: blobUrl,
    filename: fallbackName,
    format: 'webm',
    durationSec,
  };
}
