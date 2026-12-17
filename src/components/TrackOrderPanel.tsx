import {type FormEvent, useEffect, useState} from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  MessageCircle,
  PackageCheck,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  BANKILY_NUMBER,
  ORDER_STATUS_META,
  type TrackedLookupResult,
  type TrackedOrderResponse,
  getPaymentMethodLabel,
} from '../data/storeData';

interface TrackOrderPanelProps {
  initialOrderId?: string;
  onBack: () => void;
  onAdminUnlocked?: (token: string) => Promise<void> | void;
}

const PROGRESS_STEPS = [
  {
    key: 'new',
    title: 'تم استلام الطلب',
    desc: 'وصل طلبك إلى فريق شركة موريتانيا للتطبيقات بنجاح.',
  },
  {
    key: 'contacted',
    title: 'تم التواصل والتأكيد',
    desc: 'تم مراجعة التفاصيل والتنسيق معك عبر واتساب.',
  },
  {
    key: 'in_progress',
    title: 'قيد التصميم والبرمجة',
    desc: 'جاري تخصيص التطبيق باسم محلك وشعارك وألوانك.',
  },
  {
    key: 'completed',
    title: 'مكتمل وجاهز للتسليم',
    desc: 'تطبيقك جاهز الآن للتشغيل والاستخدام الكامل.',
  },
] as const;

export function TrackOrderPanel({
  initialOrderId = '',
  onBack,
  onAdminUnlocked,
}: TrackOrderPanelProps) {
  const [queryId, setQueryId] = useState(initialOrderId);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<TrackedOrderResponse | null>(
    null
  );
  const [copiedBankily, setCopiedBankily] = useState(false);

  const performLookup = async (rawId: string) => {
    const cleaned = rawId.trim();
    if (!cleaned) {
      setError('من فضلك أدخل رقم الطلب مثل NKC-1234');
      setTrackedOrder(null);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/orders/track', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({query: cleaned}),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as {error?: string};
        setTrackedOrder(null);
        setError(body.error || 'لم يتم العثور على طلب بهذا الرقم.');
        return;
      }
      const data = (await res.json()) as TrackedLookupResult;
      if (data.kind === 'admin' && data.token && onAdminUnlocked) {
        setQueryId('');
        setTrackedOrder(null);
        setError('');
        await onAdminUnlocked(data.token);
        return;
      }
      if (data.kind === 'order' && data.order) {
        setTrackedOrder(data.order);
      } else {
        setTrackedOrder(null);
        setError('لم يتم العثور على طلب بهذا الرقم.');
      }
    } catch {
      setTrackedOrder(null);
      setError('تعذر الاتصال بالخادم. حاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrderId.trim()) {
      setQueryId(initialOrderId);
      void performLookup(initialOrderId);
    }
  }, [initialOrderId]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void performLookup(queryId);
  };

  const handleCopyBankily = async () => {
    try {
      await navigator.clipboard.writeText(BANKILY_NUMBER);
      setCopiedBankily(true);
      setTimeout(() => setCopiedBankily(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const statusMeta = trackedOrder
    ? ORDER_STATUS_META[trackedOrder.status] || ORDER_STATUS_META.new
    : null;

  return (
    <section
      aria-labelledby="track-order-heading"
      className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="mb-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-[#006233] transition-colors hover:bg-[#ECFDF5]"
        >
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          <span>رجوع للصفحة الرئيسية</span>
        </button>
      </div>

      <div className="rounded-2xl border border-[#D4E2DA] bg-white p-5 shadow-[0_14px_34px_-18px_rgba(0,98,51,0.16)] sm:p-8">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#006233]">
            <PackageCheck className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-xs font-bold text-[#006233]">
              متابعة الطلبات المباشرة
            </p>
            <h1
              id="track-order-heading"
              className="mt-1 font-display text-2xl font-extrabold text-[#0A1D13] sm:text-3xl"
            >
              تتبع حالة طلبك
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              أدخل رقم الطلب الذي حصلت عليه عند التسجيل لمعرفة مرحلة تنفيذ تطبيقك الآن.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-6 flex flex-col gap-3 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              dir="ltr"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={queryId}
              onChange={(e) => {
                setQueryId(e.target.value);
                if (error) setError('');
              }}
              placeholder="NKC-1234"
              aria-label="رقم الطلب"
              className="min-h-[48px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] pr-10 pl-4 text-right font-mono text-base font-bold text-[#0A1D13] placeholder:text-slate-400 transition-colors focus:border-[#006233] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#006233]/20"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#006233] to-[#004A26] px-6 py-3 font-display text-sm font-bold text-white shadow-[0_10px_24px_-8px_rgba(0,98,51,0.45)] transition-all hover:opacity-95 disabled:opacity-60 sm:min-w-[150px]"
          >
            <span>{loading ? 'جاري البحث...' : 'بحث عن الطلب'}</span>
          </button>
        </form>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
          >
            {error}
          </div>
        )}

        {trackedOrder && statusMeta && (
          <div aria-live="polite" className="mt-7 space-y-6 border-t border-[#D4E2DA] pt-6">
            {/* Summary Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D4E2DA] bg-[#F5F8F6] p-4 sm:p-5">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className="font-mono text-sm font-extrabold text-[#006233]"
                    dir="ltr"
                  >
                    {trackedOrder.id}
                  </span>
                  <span
                    className={`rounded-lg border px-2.5 py-0.5 text-xs font-bold ${statusMeta.badgeClass}`}
                  >
                    {statusMeta.label}
                  </span>
                </div>
                <h2 className="mt-1.5 font-display text-lg font-extrabold text-[#0A1D13] sm:text-xl">
                  {trackedOrder.appTitle}
                </h2>
                <p className="mt-1 text-xs font-medium text-slate-600">
                  طريقة الدفع: {getPaymentMethodLabel(trackedOrder.paymentMethod)}
                </p>
              </div>

              <div className="text-left">
                <span className="block font-display text-xl font-extrabold text-[#006233] tabular-nums">
                  {trackedOrder.price.toLocaleString('en-US')} أوقية
                </span>
                <span className="mt-0.5 flex items-center justify-end gap-1 text-xs font-semibold text-slate-600 tabular-nums">
                  <Clock className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                  <span>مدة التسليم: {trackedOrder.days} يوم</span>
                </span>
              </div>
            </div>

            {/* Progress Steps */}
            {trackedOrder.status === 'cancelled' ? (
              <div className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50/70 p-4 text-red-800">
                <XCircle className="h-6 w-6 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-display text-sm font-extrabold">
                    تم إلغاء هذا الطلب
                  </p>
                  <p className="mt-0.5 text-xs">
                    إذا كان ذلك عن طريق الخطأ، يمكنك التواصل معنا مباشرة عبر الواتساب لإعادة تفعيله.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <h3 className="font-display text-sm font-extrabold text-[#0A1D13]">
                  مراحل تنفيذ التطبيق
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {PROGRESS_STEPS.map((step, index) => {
                    const reached = index <= statusMeta.stepIndex;
                    const isCurrent = index === statusMeta.stepIndex;
                    return (
                      <div
                        key={step.key}
                        className={`rounded-xl border p-4 transition-colors ${
                          isCurrent
                            ? 'border-[#006233] bg-[#ECFDF5] shadow-2xs'
                            : reached
                              ? 'border-amber-200 bg-[#FFFBEB]/70'
                              : 'border-[#D4E2DA] bg-white opacity-70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-extrabold text-[#0A1D13]">
                            {index + 1}. {step.title}
                          </span>
                          {reached ? (
                            <CheckCircle2
                              className={`h-5 w-5 shrink-0 ${
                                isCurrent ? 'text-[#006233]' : 'text-[#D97706]'
                              }`}
                              aria-hidden="true"
                            />
                          ) : (
                            <span className="h-4 w-4 shrink-0 rounded-full border-2 border-slate-300" />
                          )}
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                          {step.desc}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Payment Info + Direct WhatsApp Follow-Up */}
            <div className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#047857]">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>رقم الواتساب للاتفاق والدفع المباشر:</span>
                </p>
                <div className="mt-1.5 flex items-center gap-2">
                  <span
                    className="font-mono text-lg font-extrabold text-[#09152B] tabular-nums"
                    dir="ltr"
                  >
                    {BANKILY_NUMBER}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyBankily()}
                    className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs font-bold text-[#047857] hover:bg-emerald-50"
                  >
                    {copiedBankily ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>نسخ الرقم</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <a
                href={`https://wa.me/222${BANKILY_NUMBER}?text=${encodeURIComponent(
                  `السلام عليكم، أود متابعة طلبي رقم ${trackedOrder.id} (${trackedOrder.appTitle}) في شركة موريتانيا للتطبيقات.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-5 py-2.5 font-display text-sm font-bold text-white transition-colors hover:bg-[#15803D]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>تواصل عبر واتساب</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
