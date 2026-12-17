import {type FormEvent, useEffect, useState} from 'react';
import {CheckCircle2, MessageCircle, PackageCheck, X} from 'lucide-react';
import {
  BANKILY_NUMBER,
  type CustomerUser,
  type OrderDraft,
  type PaymentMethod,
} from '../data/storeData';

interface OrderSheetModalProps {
  order: OrderDraft | null;
  currentUser?: CustomerUser | null;
  onOpenAuth?: () => void;
  onClose: () => void;
  onTrackOrder?: (orderId: string) => void;
  onSubmitOrder: (payload: {
    draft: OrderDraft;
    customerName: string;
    customerPhone: string;
    paymentMethod: PaymentMethod;
  }) => Promise<string>;
}

export function OrderSheetModal({
  order,
  currentUser,
  onOpenAuth,
  onClose,
  onTrackOrder,
  onSubmitOrder,
}: OrderSheetModalProps) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedCode, setConfirmedCode] = useState<string | null>(null);

  useEffect(() => {
    setCustomerName(currentUser?.name || '');
    setPhone(currentUser?.phone || '');
    setError('');
    setSubmitting(false);
    setConfirmedCode(null);
  }, [order, currentUser]);

  useEffect(() => {
    if (!order) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [order, onClose]);

  if (!order) return null;

  const isReadyApp = order.type === 'ready';
  const nameLabel = isReadyApp ? 'اسم محلك' : 'اسمك';
  const namePlaceholder = isReadyApp ? 'اكتب اسم محلك' : 'اكتب اسمك';
  const phoneLabel = isReadyApp ? 'رقم واتسابك' : 'رقمك';
  const phonePlaceholder = isReadyApp ? 'اكتب رقم واتسابك' : 'اكتب رقمك / واتسابك';

  const handleConfirm = async (event: FormEvent) => {
    event.preventDefault();
    if (!customerName.trim() || !phone.trim()) {
      setError(
        isReadyApp
          ? 'من فضلك اكتب اسم محلك ورقم واتسابك.'
          : 'من فضلك اكتب اسمك ورقمك.'
      );
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const orderId = await onSubmitOrder({
        draft: order,
        customerName: customerName.trim(),
        customerPhone: phone.trim(),
        paymentMethod: 'whatsapp',
      });
      setConfirmedCode(orderId);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'حدث خطأ أثناء إرسال الطلب. حاول مرة أخرى.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="ios-view-enter max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border border-black/[0.06] bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-[0_24px_60px_rgba(0,0,0,0.18)] sm:rounded-[26px] sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-slate-300 sm:hidden" />

        <div className="flex items-start justify-between gap-4 border-b border-[#D4E2DA] pb-4">
          <div>
            <p className="font-display text-xs font-bold text-[#006233]">
              {isReadyApp ? 'طلب تطبيق جاهز' : 'طلب تنفيذ فكرتك'}
            </p>
            <h3
              id="order-modal-title"
              className="mt-1 font-display text-xl font-extrabold text-[#0A1D13]"
            >
              {order.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-[#F5F8F6] hover:text-[#0A1D13]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {confirmedCode ? (
          <div className="py-5 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-[#047857]">
              <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
            </div>
            <h4 className="mt-4 font-display text-xl font-extrabold text-[#09152B]">
              تم إرسال طلبك بنجاح
            </h4>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              رقم الطلب:{' '}
              <span className="font-mono font-bold text-[#1644C4] tabular-nums" dir="ltr">
                {confirmedCode}
              </span>
              . احفظ هذا الرقم لمتابعة مراحل تنفيذ تطبيقك خلال {order.timeLabel}.
            </p>

            <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4">
              <p className="text-xs font-bold text-[#047857]">
                الدفع والاتفاق مباشرة عبر الواتساب
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                اضغط الزر بالأسفل للتواصل مع صاحب الشركة والاتفاق على الدفع والبدء في تنفيذ تطبيقك.
              </p>
              <a
                href={`https://wa.me/222${BANKILY_NUMBER}?text=${encodeURIComponent(
                  `السلام عليكم، أرسلت طلبا جديدا من شركة موريتانيا للتطبيقات:\nرقم الطلب: ${confirmedCode}\nالتطبيق: ${order.title}\nالسعر: ${order.price} أوقية\nمدة التسليم: ${order.timeLabel}\nالاسم / المحل: ${customerName}\nرقمي: ${phone}\nأريد الاتفاق على الدفع ومتابعة تنفيذ تطبيقي معكم.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[#16A34A] px-5 py-3 font-display text-base font-bold text-white transition-all hover:bg-[#15803D] active:scale-[0.98]"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                <span>اتفق وادفع عبر الواتساب ({BANKILY_NUMBER})</span>
              </a>
            </div>

            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              {onTrackOrder && (
                <button
                  type="button"
                  onClick={() => onTrackOrder(confirmedCode)}
                  className="inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-[#D5E1F7] bg-[#EEF4FF] px-4 py-2.5 text-sm font-bold text-[#1644C4] transition-colors hover:bg-[#E0EAFF]"
                >
                  <PackageCheck className="h-4 w-4" aria-hidden="true" />
                  <span>تتبع حالة الطلب</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center rounded-2xl border border-[#DCE4F0] bg-white px-5 py-2.5 text-sm font-bold text-[#09152B] transition-colors hover:bg-[#F4F7FB]"
              >
                العودة إلى المتجر
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleConfirm} noValidate className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#DCE4F0] bg-[#F4F7FB] p-3.5 text-center">
              <div className="rounded-lg bg-emerald-50/80 py-1.5">
                <span className="block text-xs font-semibold text-[#047857]">
                  السعر
                </span>
                {order.originalPrice && order.originalPrice > order.price && (
                  <span className="block text-xs font-bold text-slate-400 line-through tabular-nums">
                    {order.originalPrice} أوقية
                  </span>
                )}
                <span className="mt-0.5 block font-display text-lg font-extrabold text-[#047857] tabular-nums">
                  {order.price} أوقية
                </span>
              </div>
              <div className="flex flex-col justify-center border-r border-[#DCE4F0] pr-3">
                <span className="block text-xs text-slate-500">مدة التسليم</span>
                <span className="mt-0.5 block font-display text-lg font-bold text-[#09152B]">
                  {order.timeLabel}
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="customer-name"
                className="mb-1.5 block text-sm font-semibold text-[#09152B]"
              >
                {nameLabel}
              </label>
              <input
                id="customer-name"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder={namePlaceholder}
                className="min-h-[46px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-base text-[#09152B] placeholder:text-slate-400 transition-colors focus:border-[#1644C4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1644C4]/20"
              />
            </div>

            <div>
              <label
                htmlFor="customer-phone"
                className="mb-1.5 block text-sm font-semibold text-[#09152B]"
              >
                {phoneLabel}
              </label>
              <input
                id="customer-phone"
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={phonePlaceholder}
                className="min-h-[46px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-right text-base text-[#09152B] placeholder:text-slate-400 transition-colors focus:border-[#1644C4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1644C4]/20"
              />
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/75 px-3.5 py-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#16A34A] text-white">
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-display text-xs font-extrabold text-[#006233]">
                  طريقة الدفع: الاتفاق عبر الواتساب
                </p>
                <p className="mt-0.5 text-[11px] text-slate-600 tabular-nums">
                  بعد إرسال الطلب تتواصل معنا مباشرة على {BANKILY_NUMBER} للاتفاق على الدفع والتسليم.
                </p>
              </div>
            </div>

            {error && (
              <p role="alert" className="text-sm font-medium text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center rounded-2xl bg-[#B91C1C] px-5 py-3 font-display text-base font-bold text-white shadow-[0_8px_20px_-6px_rgba(208,28,31,0.38)] transition-all hover:bg-[#991B1B] active:scale-[0.98] disabled:opacity-60"
            >
              {submitting ? 'جاري الإرسال...' : 'إرسال الطلب الآن'}
            </button>

            {!currentUser && onOpenAuth && (
              <p className="text-center text-xs text-slate-600">
                تريد حفظ طلباتك في حسابك؟{' '}
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="cursor-pointer font-bold text-[#006233] underline-offset-2 hover:underline"
                >
                  سجل الدخول أو أنشئ حساباً
                </button>
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
