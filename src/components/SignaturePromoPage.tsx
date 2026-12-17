import React, {useMemo, useState} from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  RotateCcw,
  Sparkles,
} from 'lucide-react';

interface SignaturePromoPageProps {
  onGoHome: () => void;
  onGoCustom: () => void;
}

const SCENES = [
  {
    num: '01',
    time: '0 - 5.5 ث',
    bg: 'زمردي داكن',
    title: 'تطبيقك... بلمسة موريتانية',
    detail:
      'انطلاق الهوية بالأخضر والذهبي مع ظهور الهاتف الذكي والهلال والنجمة الذهبية.',
  },
  {
    num: '02',
    time: '5.5 - 12 ث',
    bg: 'ذهبي مشرق',
    title: '30 تطبيقاً جاهزاً للتشغيل',
    detail:
      'شلال أيقونات احترافية تتساقط بانسيابية ثم تكبير تفاعلي لأول تطبيق (مطعمي).',
  },
  {
    num: '03',
    time: '12 - 18.5 ث',
    bg: 'أبيض ناصع',
    title: 'فكرتك تتحول إلى تطبيق خلال أيام',
    detail:
      'بناء بطاقة الفكرة الخاصة وحساب السعر والمدة تلقائياً مع ختم الجاهزية.',
  },
  {
    num: '04',
    time: '18.5 - 24.5 ث',
    bg: 'زمردي ملكي',
    title: 'تثبيت فوري 100% وتتبع حي NKC',
    detail:
      'شريط التثبيت الأبيض من 1% إلى 100% على الهاتف ثم رسالة تأكيد عبر واتساب.',
  },
  {
    num: '05',
    time: '24.5 - 30 ث',
    bg: 'ذهبي ملكي',
    title: 'شركة موريتانيا للتطبيقات',
    detail:
      'تشكل الختم الذهبي مع جملة الختام: تطبيقك الكامل بين يديك.',
  },
];

function fallbackCopyText(text: string): boolean {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export const SignaturePromoPage: React.FC<SignaturePromoPageProps> = ({
  onGoHome,
  onGoCustom,
}) => {
  const [reloadKey, setReloadKey] = useState(0);
  const [viewMode, setViewMode] = useState<'interactive' | 'video'>('video');
  const [copiedLink, setCopiedLink] = useState(false);

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') {
      return 'https://nkc-apps.mr/signature';
    }
    return `${window.location.origin}/signature`;
  }, []);

  const handleCopyShareUrl = async () => {
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      copied = fallbackCopyText(shareUrl);
    }
    if (copied) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    }
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#04170E] text-white selection:bg-[#FFC400] selection:text-[#04170E]"
    >
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#04170E]/95 backdrop-blur-md">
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
              onClick={() => void handleCopyShareUrl()}
              className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors hover:text-white"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#FFC400]" />
                  <span>تم نسخ رابط الإعلان</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#FFC400]" />
                  <span>نسخ رابط الإعلان</span>
                </>
              )}
            </button>
          </nav>

          <button
            type="button"
            onClick={onGoCustom}
            className="whitespace-nowrap shrink-0 rounded-lg bg-[#FFC400] px-4 py-2 text-xs font-black text-[#04170E] transition-colors hover:bg-[#FFE169]"
          >
            اطلب تطبيقك
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-8 lg:grid-cols-12">
        <section className="flex flex-col items-center lg:col-span-5">
          <div className="mb-3 grid w-full max-w-[385px] grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-white/5 p-1">
            <button
              type="button"
              onClick={() => setViewMode('video')}
              className={`rounded-lg py-2 text-xs font-black transition ${
                viewMode === 'video'
                  ? 'bg-[#FFC400] text-[#04170E]'
                  : 'text-emerald-100/80 hover:text-white'
              }`}
            >
              مشغل الفيديو MP4 بالصوت
            </button>
            <button
              type="button"
              onClick={() => setViewMode('interactive')}
              className={`rounded-lg py-2 text-xs font-black transition ${
                viewMode === 'interactive'
                  ? 'bg-[#FFC400] text-[#04170E]'
                  : 'text-emerald-100/80 hover:text-white'
              }`}
            >
              العرض التفاعلي الحي
            </button>
          </div>

          <div className="w-full max-w-[385px] overflow-hidden rounded-[2rem] border border-[#FFC400]/55 bg-[#04170E] shadow-2xl shadow-emerald-950/70">
            {viewMode === 'video' ? (
              <video
                key={`video-${reloadKey}`}
                src="/api/signature-video.mp4"
                controls
                playsInline
                preload="auto"
                className="aspect-[9/16] w-full bg-[#04170E] object-cover"
              />
            ) : (
              <iframe
                key={`iframe-${reloadKey}`}
                src="/signature-promo.html"
                title="إعلان النبض الموريتاني — نسخة التوقيع (30 ثانية)"
                className="aspect-[9/16] w-full border-0 bg-[#04170E]"
                allow="autoplay"
              />
            )}
          </div>

          <div className="mt-4 w-full max-w-[385px] space-y-2.5 rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#006233] px-3 py-2.5 text-xs font-black text-white transition hover:bg-[#007D42]"
              >
                <RotateCcw className="h-4 w-4 text-[#FFC400]" />
                <span>إعادة تشغيل العرض</span>
              </button>

              <a
                href="/signature-promo.html"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-extrabold text-white transition hover:bg-white/10"
              >
                <ExternalLink className="h-4 w-4 text-[#FFC400]" />
                <span>فتح ملء الشاشة</span>
              </a>
            </div>

            <a
              href="/api/signature-video.mp4?download=1"
              download="mauritania-apps-signature-30s.mp4"
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFC400] px-4 py-3 text-sm font-black text-[#04170E] transition hover:bg-[#FFE169]"
            >
              <Download className="h-4 w-4" />
              <span>تنزيل الفيديو MP4 فوراً (30 ثانية)</span>
            </a>

            <a
              href="/signature-promo.html?download=1"
              download="mauritania-apps-signature-30s.html"
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#FFC400]/45 bg-[#FFC400]/10 px-4 py-2.5 text-xs font-extrabold text-[#FFC400] transition hover:bg-[#FFC400]/20"
            >
              <Download className="h-3.5 w-3.5" />
              <span>حفظ الإعلان كصفحة HTML مستقلة</span>
            </a>

            <button
              type="button"
              onClick={() => void handleCopyShareUrl()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-emerald-100 transition hover:bg-white/10"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#FFC400]" />
                  <span>تم نسخ الرابط المباشر للإعلان</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#FFC400]" />
                  <span>نسخ الرابط المباشر للإعلان</span>
                </>
              )}
            </button>
          </div>
        </section>

        <section className="flex flex-col gap-5 lg:col-span-7">
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#FFC400]">
              <Sparkles className="h-4 w-4" />
              <span>نسخة التوقيع · 30 ثانية · 9:16 عمودي</span>
            </div>
            <h1 className="mt-2 text-2xl font-black text-white">
              إعلان النبض الموريتاني — عرض التوقيع الكامل
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-emerald-100/80">
              موشن جرافيك 2D بألوان الهوية الموريتانية يجمع كل نقاط قوة التطبيق في 30 ثانية: الافتتاحية المضيئة، شبكة الـ 30 تطبيقاً الجاهزاً، تصميم الفكرة الخاصة، شريط التثبيت الفوري من 1% إلى 100% وتتبع الطلبات عبر واتساب، مع موسيقى وإيقاع صوتي مدمج داخل ملف MP4 جاهز للنشر.
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
            <h2 className="text-base font-black text-white">
              المشاهد الخمسة (تسلسل 30 ثانية)
            </h2>
            <div className="mt-4 space-y-2.5">
              {SCENES.map((sc) => (
                <div
                  key={sc.num}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-black/25 p-3.5"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-black tabular-nums text-[#FFC400]">
                        {sc.num}
                      </span>
                      <span className="text-sm font-black text-white">
                        {sc.title}
                      </span>
                      <span className="text-[11px] font-bold text-emerald-200/75">
                        · {sc.bg}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-emerald-100/80">
                      {sc.detail}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-extrabold tabular-nums text-[#FFC400]">
                    {sc.time}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
