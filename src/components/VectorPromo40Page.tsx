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

interface VectorPromo40PageProps {
  onGoHome: () => void;
  onGoCustom: () => void;
}

const SCENES = [
  {
    num: '01',
    time: '0 - 6.5 ث',
    bg: 'خلفية ذهبية',
    title: 'أهلاً بك في شركة موريتانيا للتطبيقات',
    detail: 'دخول الهاتف مع انبثاق البطاقات الأربع (أخضر، ذهبي، أحمر، أزرق)',
  },
  {
    num: '02',
    time: '6.5 - 13 ث',
    bg: 'خلفية خضراء',
    title: 'أكثر من 30 تطبيقاً جاهزاً',
    detail: 'سقوط وارتداد 30 أيقونة في شبكة ثم نقرة إصبع تفتح تطبيق مطعم',
  },
  {
    num: '03',
    time: '13 - 19.5 ث',
    bg: 'خلفية ذهبية',
    title: 'اطلب تطبيقك الخاص',
    detail: 'بناء النموذج تلقائياً (الاسم، الهاتف، الفكرة) والضغط على إرسال ثم علامة ✓',
  },
  {
    num: '04',
    time: '19.5 - 26 ث',
    bg: 'خلفية حمراء',
    title: 'تابع حالة طلبك',
    detail: 'حركة صندوق الشحنة عبر الخطوات الأربع: استلام ← تصميم ← اختبار ← تسليم',
  },
  {
    num: '05',
    time: '26 - 32.5 ث',
    bg: 'خلفية بيضاء',
    title: 'راسلنا على واتساب',
    detail: 'نبض زر واتساب الأخضر وإرسال رسالة ووصول رد الفريق مباشرة',
  },
  {
    num: '06',
    time: '32.5 - 40 ث',
    bg: 'خلفية زمردية',
    title: 'شركة موريتانيا للتطبيقات · تطبيقك يبدأ هنا',
    detail: 'تشكل الشعار من الأشكال الذهبية والهلال والنجمة مع ختام سحري',
  },
];

export const VectorPromo40Page: React.FC<VectorPromo40PageProps> = ({
  onGoHome,
  onGoCustom,
}) => {
  const [reloadKey, setReloadKey] = useState(0);
  const [copiedHtmlLink, setCopiedHtmlLink] = useState(false);

  const htmlPromoUrl = useMemo(() => {
    if (typeof window === 'undefined') {
      return 'https://nkc-apps.mr/vector-promo.html';
    }
    return `${window.location.origin}/vector-promo.html`;
  }, []);

  const handleCopyHtmlUrl = async () => {
    try {
      await navigator.clipboard.writeText(htmlPromoUrl);
      setCopiedHtmlLink(true);
      setTimeout(() => setCopiedHtmlLink(false), 2200);
    } catch {
      // ignore clipboard restriction
    }
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#06130D] text-white selection:bg-[#FFC400] selection:text-[#06130D]"
    >
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#06130D]/90 backdrop-blur-md">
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
              onClick={() => void handleCopyHtmlUrl()}
              className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors hover:text-white"
            >
              {copiedHtmlLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#FFC400]" />
                  <span>تم نسخ رابط صفحة HTML</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#FFC400]" />
                  <span>نسخ رابط صفحة الإعلان</span>
                </>
              )}
            </button>
          </nav>

          <button
            type="button"
            onClick={onGoCustom}
            className="whitespace-nowrap shrink-0 rounded-lg bg-[#FFC400] px-4 py-2 text-xs font-black text-[#06130D] transition-colors hover:bg-[#FFE169]"
          >
            اطلب تطبيقك
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-8 lg:grid-cols-12">
        {/* Live 9:16 Vertical Flat 2D Vector Promo Stage */}
        <section className="flex flex-col items-center lg:col-span-5">
          <div className="w-full max-w-[385px] overflow-hidden rounded-[2rem] border border-[#FFC400]/55 bg-[#06130D] shadow-2xl shadow-emerald-950/60">
            <iframe
              key={reloadKey}
              src="/vector-promo.html"
              title="إعلان الموشن جرافيك 2D (40 ثانية)"
              className="aspect-[9/16] w-full border-0 bg-[#FFC400]"
              allow="autoplay"
            />
          </div>

          <div className="mt-4 w-full max-w-[385px] space-y-2.5 rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#006B3C] px-3 py-2.5 text-xs font-black text-white transition hover:bg-[#008249]"
              >
                <RotateCcw className="h-4 w-4 text-[#FFC400]" />
                <span>إعادة تشغيل العرض</span>
              </button>

              <a
                href="/vector-promo.html"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-extrabold text-white transition hover:bg-white/10"
              >
                <ExternalLink className="h-4 w-4 text-[#FFC400]" />
                <span>فتح ملء الشاشة</span>
              </a>
            </div>

            <a
              href="/api/vector-video.mp4?download=1"
              download="mauritania-apps-promo-40s.mp4"
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFC400] px-4 py-3 text-sm font-black text-[#06130D] transition hover:bg-[#FFE169]"
            >
              <Download className="h-4 w-4" />
              <span>تنزيل الفيديو MP4 فوراً (40 ثانية)</span>
            </a>

            <a
              href="/vector-promo.html?download=1"
              download="mauritania-apps-promo-40s.html"
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#FFC400]/45 bg-[#FFC400]/10 px-4 py-2.5 text-xs font-extrabold text-[#FFC400] transition hover:bg-[#FFC400]/20"
            >
              <Download className="h-3.5 w-3.5" />
              <span>حفظ الإعلان كصفحة HTML مستقلة</span>
            </a>

            <button
              type="button"
              onClick={() => void handleCopyHtmlUrl()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-emerald-100 transition hover:bg-white/10"
            >
              {copiedHtmlLink ? (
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

        {/* Details & 6 Vector Scenes */}
        <section className="flex flex-col gap-5 lg:col-span-7">
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#FFC400]">
              <Sparkles className="h-4 w-4" />
              <span>موشن جرافيك 2D فيكتور · 40 ثانية · بدون صور</span>
            </div>
            <h1 className="mt-2 text-2xl font-black text-white">
              إعلان شركة موريتانيا للتطبيقات التفاعلي (HTML + Vector)
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-emerald-100/80">
              عرض موشن جرافيك عمودي 9:16 مبني بالكامل بأشكال 2D Vector ونصوص عربية حقيقية واضحة مع مؤثرات انتقالية (Whoosh) ونجوم سحرية متحركة، يعمل تلقائياً عند الفتح بدون أي ملفات خارجية.
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
            <h2 className="text-base font-black text-white">
              المشاهد الستة (تسلسل 40 ثانية)
            </h2>
            <div className="mt-4 space-y-2.5">
              {SCENES.map((sc) => (
                <div
                  key={sc.num}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-black/25 p-3.5"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-black text-[#FFC400]">
                        {sc.num}
                      </span>
                      <span className="text-sm font-black text-white">
                        {sc.title}
                      </span>
                      <span className="text-[11px] font-bold text-emerald-200/75">
                        ({sc.bg})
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
