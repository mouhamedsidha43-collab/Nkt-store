import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  Mic,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {EPIC_VOICE_CUES} from '../utils/epicAudioEngine';

interface EpicLuxuryAdPageProps {
  onGoHome: () => void;
  onGoCustom: () => void;
}

const TOTAL_DURATION = 60.0;
const POSTER_SRC = '/src/assets/images/epic_dunes_sunset_1796907375824.jpg';
const VIDEO_STREAM_URL = '/api/epic-video.mp4';
const VIDEO_DOWNLOAD_URL = '/api/epic-video.mp4?download=1';

export const EpicLuxuryAdPage: React.FC<EpicLuxuryAdPageProps> = ({
  onGoHome,
  onGoCustom,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(TOTAL_DURATION);
  const [isPlaying, setIsPlaying] = useState(false);
  const [copiedPageLink, setCopiedPageLink] = useState(false);
  const [copiedMp4Link, setCopiedMp4Link] = useState(false);

  const pageUrl = useMemo(() => {
    if (typeof window === 'undefined') return 'https://nkc-apps.mr/epic';
    return `${window.location.origin}/epic`;
  }, []);

  const directMp4Url = useMemo(() => {
    if (typeof window === 'undefined') {
      return 'https://nkc-apps.mr/api/epic-video.mp4?download=1';
    }
    return `${window.location.origin}${VIDEO_DOWNLOAD_URL}`;
  }, []);

  const currentChapter = useMemo(() => {
    return (
      EPIC_VOICE_CUES.find(
        (c) => currentTime >= c.start && currentTime < c.end
      ) ?? EPIC_VOICE_CUES[EPIC_VOICE_CUES.length - 1]
    );
  }, [currentTime]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onTime = () => setCurrentTime(v.currentTime || 0);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => setIsPlaying(false);
    const onLoadedMeta = () => {
      if (Number.isFinite(v.duration) && v.duration > 0) {
        setDuration(v.duration);
      }
    };

    v.addEventListener('timeupdate', onTime);
    v.addEventListener('play', onPlay);
    v.addEventListener('pause', onPause);
    v.addEventListener('ended', onEnded);
    v.addEventListener('loadedmetadata', onLoadedMeta);

    return () => {
      v.removeEventListener('timeupdate', onTime);
      v.removeEventListener('play', onPlay);
      v.removeEventListener('pause', onPause);
      v.removeEventListener('ended', onEnded);
      v.removeEventListener('loadedmetadata', onLoadedMeta);
    };
  }, []);

  const handleTogglePlay = async () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      if (v.currentTime >= duration - 0.1) {
        v.currentTime = 0;
      }
      try {
        await v.play();
      } catch {
        // user can tap native controls if autoplay prevented
      }
    } else {
      v.pause();
    }
  };

  const handleSeek = async (sec: number) => {
    const v = videoRef.current;
    if (!v) return;
    const clamped = Math.max(0, Math.min(duration, sec));
    v.currentTime = clamped;
    setCurrentTime(clamped);
    try {
      await v.play();
    } catch {
      // ignore if user must interact first
    }
  };

  const handleCopy = async (text: string, which: 'page' | 'mp4') => {
    try {
      await navigator.clipboard.writeText(text);
      if (which === 'page') {
        setCopiedPageLink(true);
        setTimeout(() => setCopiedPageLink(false), 2200);
      } else {
        setCopiedMp4Link(true);
        setTimeout(() => setCopiedMp4Link(false), 2200);
      }
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#04120B] text-white selection:bg-[#FFC400] selection:text-[#04120B]"
    >
      {/* Clean 3-zone top navigation bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#04120B]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5">
          <button
            type="button"
            onClick={onGoHome}
            className="whitespace-nowrap shrink-0 text-sm font-extrabold text-white transition-colors hover:text-[#FFC400]"
          >
            <span className="inline-flex items-center gap-2">
              <ArrowRight className="h-4 w-4 text-[#FFC400]" />
              <span>شركة موريتانيا للتطبيقات</span>
            </span>
          </button>

          <nav className="hidden items-center gap-6 text-xs font-bold text-emerald-100/80 md:flex">
            <button
              type="button"
              onClick={onGoHome}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-white"
            >
              المتجر
            </button>
            <button
              type="button"
              onClick={() => void handleCopy(pageUrl, 'page')}
              className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors hover:text-white"
            >
              {copiedPageLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#FFC400]" />
                  <span>تم النسخ</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#FFC400]" />
                  <span>نسخ رابط الصفحة</span>
                </>
              )}
            </button>
          </nav>

          <button
            type="button"
            onClick={onGoCustom}
            className="whitespace-nowrap shrink-0 rounded-lg bg-[#FFC400] px-4 py-2 text-xs font-black text-[#04120B] transition-colors hover:bg-[#FFE680]"
          >
            اطلب تطبيقك
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-8 lg:grid-cols-12">
        {/* Left/Main stage: Native H.264/AAC 60s MP4 Video Player + Instant 1-Tap Download */}
        <section className="flex flex-col items-center lg:col-span-5">
          <div className="relative w-full max-w-[380px] overflow-hidden rounded-[2rem] border border-[#FFC400]/55 bg-black shadow-2xl shadow-emerald-950/60">
            <video
              ref={videoRef}
              src={VIDEO_STREAM_URL}
              poster={POSTER_SRC}
              controls
              playsInline
              preload="metadata"
              className="aspect-[9/16] w-full bg-black object-cover"
            />
          </div>

          <div className="mt-4 w-full max-w-[380px] space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-center justify-between gap-2 text-xs font-bold tabular-nums text-emerald-100">
              <span>{currentTime.toFixed(1)} ث</span>
              <span className="text-[#FFC400]">{currentChapter.title}</span>
              <span>{duration.toFixed(1)} ث</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleTogglePlay()}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#006233] px-3.5 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#00804A]"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-4 w-4" />
                    <span>إيقاف مؤقت</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    <span>تشغيل الفيديو</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void handleSeek(0)}
                aria-label="إعادة من البداية"
                className="rounded-xl border border-white/15 bg-white/5 p-2.5 text-white transition hover:bg-white/10"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            {/* Instant 1-Tap Ready MP4 Download (No waiting, H.264/AAC 60s) */}
            <a
              href={VIDEO_DOWNLOAD_URL}
              download="mauritania-apps-epic-60s.mp4"
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFC400] px-4 py-3 text-sm font-black text-[#04120B] shadow-lg transition hover:bg-[#FFE680]"
            >
              <Download className="h-4 w-4" />
              <span>تنزيل الفيديو MP4 فوراً (60 ثانية)</span>
            </a>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void handleCopy(directMp4Url, 'mp4')}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-emerald-100 transition hover:bg-white/10"
              >
                {copiedMp4Link ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#FFC400]" />
                    <span>تم نسخ رابط MP4</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#FFC400]" />
                    <span>نسخ رابط MP4</span>
                  </>
                )}
              </button>

              <a
                href={VIDEO_STREAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-emerald-100 transition hover:bg-white/10"
              >
                <ExternalLink className="h-3.5 w-3.5 text-[#FFC400]" />
                <span>فتح في نافذة جديدة</span>
              </a>
            </div>
          </div>
        </section>

        {/* Right/Secondary column: Commercial details + 7 interactive chapter timestamps */}
        <section className="flex flex-col gap-5 lg:col-span-7">
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
            <h1 className="text-2xl font-black text-white">
              الإعلان السينمائي الفاخر — 60 ثانية (جاهز للتحميل)
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-emerald-100/80">
              ملف MP4 جاهز بدقة 1080×1920 بنسبة 9:16، يجمع المشاهد السبعة بتدرجات الزمرد الداكن والذهب مع لمسات حمراء، وتعليق صوتي واضح باللهجة الفصحى الودودة وموسيقى أوركسترالية صحراوية.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-emerald-200/80">
              <span className="inline-flex items-center gap-1.5">
                <Mic className="h-3.5 w-3.5 text-[#FFC400]" />
                <span>صوت استوديو + موسيقى ومؤثرات Whoosh مدمجة</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">60.0 ثانية · H.264 + AAC</span>
              <span aria-hidden="true">·</span>
              <span>9:16 1080×1920 MP4</span>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
            <h2 className="text-base font-black text-white">
              المشاهد السبعة (اضغط للانتقال الفوري في الفيديو)
            </h2>
            <div className="mt-4 space-y-2.5">
              {EPIC_VOICE_CUES.map((chap) => {
                const active = currentChapter.index === chap.index;
                return (
                  <button
                    key={chap.index}
                    type="button"
                    onClick={() => void handleSeek(chap.start)}
                    className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-3.5 text-right transition ${
                      active
                        ? 'border-[#FFC400] bg-[#FFC400]/12'
                        : 'border-white/10 bg-black/25 hover:bg-white/5'
                    }`}
                  >
                    <div className="flex-1">
                      <div className="text-sm font-black text-white">
                        0{chap.index + 1}. {chap.title}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-emerald-100/80">
                        {chap.text}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-extrabold tabular-nums text-[#FFC400]">
                      {chap.start}-{chap.end}ث
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
