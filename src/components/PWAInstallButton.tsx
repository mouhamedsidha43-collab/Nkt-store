import {useEffect, useRef, useState} from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  RefreshCw,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import {PUBLIC_STORE_URL} from '../data/storeData';
import {
  hasNativePrompt,
  prepareAppForInstall,
  reportRealInstall,
  usePWAInstall,
  waitForNativePrompt,
} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'banner' | 'compact';
}

type InstallFlowPhase =
  | 'idle'
  | 'preparing'
  | 'awaiting_browser_confirm'
  | 'prompt_ready_tap'
  | 'installed'
  | 'dismissed'
  | 'guided_ready';

function getProgressStatusText(progress: number, phase: InstallFlowPhase): string {
  if (phase === 'installed') {
    return 'تم تثبيت تطبيق الويب (PWA) على الشاشة الرئيسية بنجاح! ✓';
  }
  if (phase === 'awaiting_browser_confirm') {
    return 'اضغط «تثبيت / إضافة» في نافذة المتصفح لإكمال التثبيت...';
  }
  if (phase === 'prompt_ready_tap') {
    return 'اكتمل التجهيز 100% — اضغط «تثبيت الآن» لإضافته للشاشة الرئيسية';
  }
  if (phase === 'dismissed') {
    return 'تم إلغاء نافذة التثبيت — يمكنك المحاولة مجدداً';
  }
  if (phase === 'guided_ready') {
    return 'اكتمل التجهيز 100% — خطوة أخيرة لإضافة التطبيق للشاشة الرئيسية';
  }
  if (progress < 30) {
    return 'جاري تجهيز تطبيق الويب (PWA)...';
  }
  if (progress < 62) {
    return 'جاري تحميل الأيقونات والواجهة...';
  }
  return 'جاري تحضير التثبيت على الشاشة الرئيسية...';
}

export function PWAInstallButton({variant = 'banner'}: PWAInstallButtonProps) {
  const {
    isInstalled,
    isIOS,
    isAndroid,
    isInAppBrowser,
    isInIframe,
    triggerNativeInstall,
  } = usePWAInstall();

  const [showOverlay, setShowOverlay] = useState(false);
  const [phase, setPhase] = useState<InstallFlowPhase>('idle');
  const [progress, setProgress] = useState(1);
  const [copiedLink, setCopiedLink] = useState(false);
  const [manualConfirmed, setManualConfirmed] = useState(false);

  const flowRunIdRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  const clearProgressTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearProgressTimer();
    };
  }, []);

  // Automatically jump to 100% installed if browser fires appinstalled while modal is open
  useEffect(() => {
    if (isInstalled && showOverlay) {
      clearProgressTimer();
      setProgress(100);
      setPhase('installed');
    }
  }, [isInstalled, showOverlay]);

  // Hide banner/button when running inside installed standalone app
  // (unless modal is currently celebrating 100% completion!)
  if (isInstalled && !showOverlay) {
    return null;
  }

  const isDevHost =
    typeof window !== 'undefined' &&
    window.location.hostname.startsWith('ais-dev-');

  const currentOriginUrl =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : PUBLIC_STORE_URL;

  const shareablePhoneUrl = isDevHost ? PUBLIC_STORE_URL : currentOriginUrl;

  const chromeTargetUrl = shareablePhoneUrl.replace(/^https?:\/\//i, '');
  const androidChromeIntentUrl = `intent://${chromeTargetUrl}#Intent;scheme=https;package=com.android.chrome;end`;

  const animateProgressTo = (
    target: number,
    stepMs: number,
    runId: number
  ): Promise<void> => {
    return new Promise((resolve) => {
      clearProgressTimer();
      timerRef.current = window.setInterval(() => {
        if (flowRunIdRef.current !== runId) {
          clearProgressTimer();
          resolve();
          return;
        }
        setProgress((prev) => {
          if (prev >= target) {
            clearProgressTimer();
            resolve();
            return prev;
          }
          return prev + 1;
        });
      }, stepMs);
    });
  };

  const runDirectBrowserPwaPrompt = async (runId: number) => {
    setPhase('awaiting_browser_confirm');
    // IMPORTANT: Call triggerNativeInstall() immediately before any await so the
    // browser's transient user-activation gesture is preserved for prompt().
    const outcomePromise = triggerNativeInstall();
    void animateProgressTo(85, 18, runId);
    const outcome = await outcomePromise;
    if (flowRunIdRef.current !== runId) return;

    if (outcome === 'accepted') {
      await animateProgressTo(100, 12, runId);
      if (flowRunIdRef.current !== runId) return;
      setProgress(100);
      setPhase('installed');
      return;
    }

    if (outcome === 'dismissed') {
      clearProgressTimer();
      setPhase('dismissed');
      return;
    }

    await animateProgressTo(100, 14, runId);
    if (flowRunIdRef.current !== runId) return;
    setProgress(100);
    setPhase('guided_ready');
  };

  const startInstallWithWhiteProgress = async () => {
    const runId = ++flowRunIdRef.current;
    clearProgressTimer();
    setShowOverlay(true);
    setManualConfirmed(false);
    setCopiedLink(false);

    // If browser PWA prompt is already available, invoke it immediately inside the
    // user's click gesture while animating the white line!
    if (!isInIframe && hasNativePrompt()) {
      setProgress(12);
      void prepareAppForInstall();
      await runDirectBrowserPwaPrompt(runId);
      return;
    }

    setPhase('preparing');
    setProgress(1);

    // Warm SW + cache in parallel with smooth 1 -> 100% white bar and listen for prompt
    const warmPromise = prepareAppForInstall();
    const promptWaitPromise = isInIframe
      ? Promise.resolve(false)
      : waitForNativePrompt(1500);

    await animateProgressTo(78, 18, runId);
    if (flowRunIdRef.current !== runId) return;

    const [, promptReady] = await Promise.all([
      Promise.race([
        warmPromise,
        new Promise((resolve) => setTimeout(resolve, 400)),
      ]),
      promptWaitPromise,
    ]);
    if (flowRunIdRef.current !== runId) return;

    await animateProgressTo(100, 12, runId);
    if (flowRunIdRef.current !== runId) return;
    setProgress(100);

    if (promptReady && !isInIframe && hasNativePrompt()) {
      setPhase('prompt_ready_tap');
      return;
    }

    setPhase('guided_ready');
  };

  const handleConfirmPromptTap = async () => {
    const runId = ++flowRunIdRef.current;
    if (hasNativePrompt()) {
      await runDirectBrowserPwaPrompt(runId);
    } else {
      setPhase('guided_ready');
    }
  };

  const handleClose = () => {
    flowRunIdRef.current++;
    clearProgressTimer();
    setShowOverlay(false);
    setPhase('idle');
  };

  const handleCopyLink = async () => {
    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(shareablePhoneUrl);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied && typeof document !== 'undefined') {
      try {
        const ta = document.createElement('textarea');
        ta.value = shareablePhoneUrl;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2600);
    }
  };

  const handleManualAddedConfirm = () => {
    reportRealInstall('browser_menu', isIOS ? 'iOS' : isAndroid ? 'Android' : undefined, true);
    setManualConfirmed(true);
    setPhase('installed');
  };

  const statusText = getProgressStatusText(progress, phase);

  return (
    <>
      {!isInstalled &&
        (variant === 'compact' ? (
          <button
            type="button"
            onClick={() => void startInstallWithWhiteProgress()}
            className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#006233]/30 bg-[#ECFDF5] px-3 py-1.5 font-display text-xs font-bold text-[#004A26] transition-colors hover:bg-[#D1FAE5] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 text-[#006233]" aria-hidden="true" />
            <span>تثبيت التطبيق</span>
          </button>
        ) : (
          <div className="sticky top-[59px] z-30 w-full border-b border-[#006233]/15 bg-[#F2FBF6] px-4 py-3 shadow-xs sm:top-[63px] sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 sm:flex-row">
              <div className="flex items-center gap-3 text-right">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#006233] text-[#FFC400] shadow-xs">
                  <Smartphone className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-display text-sm font-extrabold text-[#0A1D13] sm:text-base">
                    شركة موريتانيا للتطبيقات
                  </p>
                  <p className="text-xs text-slate-600">
                    ثبّت تطبيق الويب (PWA) على الشاشة الرئيسية مباشرة بدون تحميل أي ملفات
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void startInstallWithWhiteProgress()}
                className="inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-[#006233] px-7 py-3 font-display text-base font-extrabold text-white shadow-[0_6px_18px_-6px_rgba(0,98,51,0.55)] transition-all hover:bg-[#004A26] active:scale-[0.98] whitespace-nowrap shrink-0 sm:w-auto sm:text-lg"
              >
                <Download className="h-5 w-5 text-[#FFC400]" aria-hidden="true" />
                <span>تثبيت التطبيق</span>
              </button>
            </div>
          </div>
        ))}

      {showOverlay && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-progress-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#06150E]/70 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={handleClose}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-t-3xl border border-white/15 bg-white text-right shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Deep Emerald Progress Header with Bright White 1 -> 100 Progress Line */}
            <div className="bg-gradient-to-br from-[#006B37] via-[#006233] to-[#004222] px-6 pt-5 pb-6 text-white">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/pwa-192x192.png"
                    alt="أيقونة شركة موريتانيا للتطبيقات"
                    className="h-12 w-12 shrink-0 rounded-2xl border border-white/25 bg-white object-cover shadow-md"
                  />
                  <div>
                    <h3
                      id="pwa-install-progress-title"
                      className="font-display text-base font-extrabold text-white sm:text-lg"
                    >
                      تثبيت شركة موريتانيا للتطبيقات
                    </h3>
                    <p className="text-xs text-white/80">
                      تثبيت مباشر كتطبيق ويب (PWA) على الشاشة الرئيسية
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="إغلاق"
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {/* White 1 to 100 Progress Line */}
              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white/95">
                    {statusText}
                  </span>
                  <span
                    dir="ltr"
                    className="font-display text-xl font-black text-white tabular-nums"
                  >
                    {progress}%
                  </span>
                </div>

                <div
                  role="progressbar"
                  aria-valuemin={1}
                  aria-valuemax={100}
                  aria-valuenow={progress}
                  className="h-3.5 w-full overflow-hidden rounded-full bg-white/20 p-0.5 shadow-inner"
                >
                  <div
                    className="h-full rounded-full bg-white shadow-[0_0_16px_rgba(255,255,255,0.9)] transition-[width] duration-150 ease-out"
                    style={{width: `${Math.max(1, Math.min(100, progress))}%`}}
                  />
                </div>

                <div
                  dir="ltr"
                  className="mt-1.5 flex items-center justify-between text-[11px] font-bold text-white/75 tabular-nums"
                >
                  <span>1%</span>
                  <span>50%</span>
                  <span>100%</span>
                </div>
              </div>
            </div>

            {/* Action / Confirmation Body */}
            <div className="p-6">
              {(phase === 'preparing' || phase === 'awaiting_browser_confirm') && (
                <div className="rounded-2xl border border-[#006233]/15 bg-[#F5F8F6] p-4 text-center">
                  <p className="font-display text-sm font-bold text-[#0A1D13]">
                    {phase === 'awaiting_browser_confirm'
                      ? 'تظهر الآن نافذة الهاتف لتثبيت التطبيق الكامل'
                      : 'يرجى الانتظار لحظة حتى يكتمل الخط الأبيض إلى 100%...'}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {phase === 'awaiting_browser_confirm'
                      ? 'اضغط على زر «تثبيت / Install» لينزل التطبيق كاملاً في قائمة تطبيقات هاتفك'
                      : 'جاري تهيئة ملف التطبيق المستقل وتجهيز الأيقونة'}
                  </p>
                </div>
              )}

              {phase === 'prompt_ready_tap' && (
                <div className="space-y-3 text-center">
                  <div className="rounded-2xl border border-[#006233]/20 bg-[#ECFDF5] p-3.5 text-xs leading-relaxed text-[#004A26]">
                    تطبيق الويب (PWA) جاهز للإضافة مباشرة على الشاشة الرئيسية من المتصفح.
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleConfirmPromptTap()}
                    className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#006233] px-4 py-3 font-display text-sm font-extrabold text-white shadow-sm hover:bg-[#004A26]"
                  >
                    <Download className="h-4 w-4 text-[#FFC400]" aria-hidden="true" />
                    <span>تثبيت التطبيق على الشاشة الرئيسية الآن</span>
                  </button>
                </div>
              )}

              {phase === 'installed' && (
                <div className="space-y-4 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#006233]">
                    <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <div>
                    <h4 className="font-display text-base font-extrabold text-[#0A1D13]">
                      {manualConfirmed
                        ? 'مبارك! تم تسجيل تثبيت التطبيق بنجاح ✓'
                        : 'تم تثبيت تطبيق الويب (PWA) بنسبة 100% ✓'}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      ستجد أيقونة «موريتانيا» الآن على شاشتك الرئيسية، وعند فتحها سيعمل كتطبيق مستقل مباشرة من المتصفح.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-xl bg-[#006233] px-4 py-2.5 font-display text-sm font-bold text-white hover:bg-[#004A26]"
                  >
                    إغلاق
                  </button>
                </div>
              )}

              {phase === 'dismissed' && (
                <div className="space-y-3 text-center">
                  <p className="rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-900">
                    تم إغلاق نافذة التثبيت قبل الإكمال. اضغط «إعادة المحاولة» لإكمال التثبيت حتى 100%.
                  </p>
                  <button
                    type="button"
                    onClick={() => void startInstallWithWhiteProgress()}
                    className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#006233] px-4 py-2.5 font-display text-sm font-bold text-white hover:bg-[#004A26]"
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    <span>إعادة محاولة التثبيت</span>
                  </button>
                </div>
              )}

              {phase === 'guided_ready' && (
                <div className="space-y-3">
                  {isInAppBrowser ? (
                    <>
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950">
                        <strong className="block font-display text-sm text-amber-900">
                          الرابط مفتوح داخل تطبيق (واتساب أو تيك توك أو فيسبوك)
                        </strong>
                        متصفحات التطبيقات تمنع تثبيت التطبيقات الكاملة. افتح الرابط في{' '}
                        <strong>{isIOS ? 'Safari' : 'Chrome'}</strong> لتثبيته كتطبيق كامل على هاتفك:
                      </div>
                      {isAndroid && (
                        <a
                          href={androidChromeIntentUrl}
                          className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#006233] px-4 py-2.5 font-display text-sm font-extrabold text-white shadow-sm hover:bg-[#004A26]"
                        >
                          <ExternalLink className="h-4 w-4" aria-hidden="true" />
                          <span>فتح في متصفح Chrome لتثبيت التطبيق الكامل</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleCopyLink()}
                        className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#006233]/30 bg-[#ECFDF5] px-4 py-2.5 font-display text-sm font-bold text-[#004A26] hover:bg-[#D1FAE5]"
                      >
                        {copiedLink ? (
                          <>
                            <Check className="h-4 w-4 text-[#006233]" aria-hidden="true" />
                            <span>تم نسخ الرابط — افتحه في {isIOS ? 'Safari' : 'Chrome'}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-4 w-4" aria-hidden="true" />
                            <span>نسخ رابط التطبيق لفتحه في المتصفح</span>
                          </>
                        )}
                      </button>
                    </>
                  ) : isInIframe ? (
                    <>
                      <p className="rounded-xl bg-[#F5F8F6] p-3 text-xs leading-relaxed text-[#0A1D13]">
                        أنت تشاهد التطبيق الآن داخل نافذة المعاينة، ولا يمكن تثبيت تطبيق الهاتف من داخلها. افتحه في المتصفح المستقل ثم اضغط{' '}
                        <strong>«تثبيت التطبيق»</strong> لينزل تطبيقاً كاملاً:
                      </p>
                      <a
                        href={shareablePhoneUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#006233] px-4 py-2.5 font-display text-sm font-extrabold text-white shadow-sm hover:bg-[#004A26]"
                      >
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                        <span>فتح المتجر المستقل لتثبيت التطبيق الكامل</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => void handleCopyLink()}
                        className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 font-display text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        {copiedLink ? (
                          <>
                            <Check className="h-4 w-4 text-[#006233]" aria-hidden="true" />
                            <span>تم نسخ رابط المشاركة للهواتف الأخرى ✓</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-4 w-4" aria-hidden="true" />
                            <span>نسخ رابط التطبيق لإرساله لهاتف آخر</span>
                          </>
                        )}
                      </button>
                    </>
                  ) : isIOS ? (
                    <>
                      <div className="rounded-xl border border-[#006233]/20 bg-[#ECFDF5] p-3 text-xs leading-relaxed text-[#004A26]">
                        في الآيفون (Safari) يُسمى تثبيت التطبيقات الكاملة <strong>«إضافة إلى الشاشة الرئيسية»</strong> — وعند فتحه من الشاشة الرئيسية يعمل <strong>كتطبيق كامل مستقل بدون شريط موقع</strong>:
                      </div>
                      <ol className="space-y-2.5 text-xs leading-relaxed text-[#0A1D13] sm:text-sm">
                        <li className="flex items-center gap-2.5 rounded-xl bg-[#F5F8F6] p-3">
                          <Share className="h-4 w-4 shrink-0 text-[#006233]" aria-hidden="true" />
                          <span>
                            <strong className="text-[#006233]">1.</strong> اضغط على زر{' '}
                            <strong>المشاركة (Share)</strong> أسفل متصفح سفاري.
                          </span>
                        </li>
                        <li className="rounded-xl bg-[#F5F8F6] p-3">
                          <strong className="text-[#006233]">2.</strong> اختر{' '}
                          <strong>«إضافة إلى الشاشة الرئيسية»</strong> ثم اضغط{' '}
                          <strong>إضافة</strong> ليفتح كتطبيق كامل.
                        </li>
                      </ol>
                      <button
                        type="button"
                        onClick={handleManualAddedConfirm}
                        className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#006233] px-4 py-2.5 font-display text-sm font-bold text-white hover:bg-[#004A26]"
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                        <span>تم التثبيت على شاشتي ✓</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="rounded-xl border border-[#006233]/20 bg-[#ECFDF5] p-3 text-xs leading-relaxed text-[#004A26]">
                        لتثبيت الموقع <strong>كتطبيق ويب (PWA)</strong> على الشاشة الرئيسية مباشرة من المتصفح بدون تحميل أي ملفات:
                      </div>
                      <ol className="space-y-2.5 text-xs leading-relaxed text-[#0A1D13] sm:text-sm">
                        <li className="rounded-xl bg-[#F5F8F6] p-3">
                          <strong className="text-[#006233]">1.</strong> اضغط قائمة المتصفح{' '}
                          <strong>(⋮)</strong> في أعلى الشاشة.
                        </li>
                        <li className="rounded-xl bg-[#F5F8F6] p-3">
                          <strong className="text-[#006233]">2.</strong> اختر{' '}
                          <strong>«تثبيت التطبيق»</strong> أو <strong>«إضافة إلى الشاشة الرئيسية»</strong> وسيظهر مباشرة على شاشتك.
                        </li>
                      </ol>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => void startInstallWithWhiteProgress()}
                          className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#006233]/30 bg-[#ECFDF5] px-3 py-2 font-display text-xs font-extrabold text-[#004A26] hover:bg-[#D1FAE5]"
                        >
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>محاولة التثبيت المباشر</span>
                        </button>
                        {isAndroid && (
                          <a
                            href={androidChromeIntentUrl}
                            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#006233]/30 bg-white px-3 py-2 font-display text-xs font-extrabold text-[#004A26] hover:bg-slate-50"
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>فتح في Chrome</span>
                          </a>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={handleManualAddedConfirm}
                        className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#006233] px-4 py-2.5 font-display text-sm font-bold text-white hover:bg-[#004A26]"
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                        <span>تم تثبيت التطبيق على هاتفي ✓</span>
                      </button>
                    </>
                  )}

                  {isDevHost && (
                    <p className="rounded-xl bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-600">
                      ملاحظة: لتثبيت التطبيق على هاتف آخر، استخدم زر <strong>«مشاركة / Share»</strong> أعلى المنصة ثم افتح رابط المشاركة في متصفح Chrome أو Safari.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
