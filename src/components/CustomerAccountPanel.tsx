import {useCallback, useEffect, useState} from 'react';
import {
  ArrowRight,
  Clock,
  LogOut,
  MessageCircle,
  PackageCheck,
  RefreshCw,
  ShoppingBag,
  User,
} from 'lucide-react';
import {
  BANKILY_NUMBER,
  type CustomerUser,
  ORDER_STATUS_META,
  type TrackedOrderResponse,
  getPaymentMethodLabel,
} from '../data/storeData';

interface CustomerAccountPanelProps {
  user: CustomerUser | null;
  token: string | null;
  onBack: () => void;
  onOpenAuth: (mode: 'register' | 'login') => void;
  onLogout: () => void;
  onTrackOrder: (orderId: string) => void;
  onBrowseApps: () => void;
}

function formatArabicDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('ar-MR', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function CustomerAccountPanel({
  user,
  token,
  onBack,
  onOpenAuth,
  onLogout,
  onTrackOrder,
  onBrowseApps,
}: CustomerAccountPanelProps) {
  const [orders, setOrders] = useState<TrackedOrderResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadMyOrders = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/customer/orders', {
        headers: {Authorization: `Bearer ${token}`},
      });
      if (!res.ok) {
        setError('تعذر تحميل طلباتك حالياً.');
        return;
      }
      const data = (await res.json()) as {orders?: TrackedOrderResponse[]};
      setOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch {
      setError('تعذر الاتصال بالخادم.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (user && token) {
      void loadMyOrders();
    } else {
      setOrders([]);
    }
  }, [user, token, loadMyOrders]);

  return (
    <section
      aria-labelledby="customer-account-heading"
      className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:px-8"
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

      {!user || !token ? (
        <div className="rounded-2xl border border-[#D4E2DA] bg-white p-8 text-center shadow-[0_14px_34px_-18px_rgba(0,98,51,0.16)]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#006233]">
            <User className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1
            id="customer-account-heading"
            className="mt-4 font-display text-2xl font-extrabold text-[#0A1D13]"
          >
            حسابي في شركة موريتانيا للتطبيقات
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
            سجّل حساباً بالاسم ورقم الهاتف فقط (بدون كلمة مرور) لحفظ كل طلباتك ومتابعتها بسهولة في أي وقت.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-6 py-2.5 font-display text-sm font-bold text-[#0A1D13] hover:bg-[#F5F8F6]"
            >
              إنشاء حساب جديد
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-xl bg-gradient-to-l from-[#1D4ED8] to-[#1E3A8A] px-6 py-2.5 font-display text-sm font-bold text-white shadow-[0_10px_24px_-8px_rgba(29,78,216,0.48)] hover:opacity-95"
            >
              تسجيل الدخول
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Profile Banner */}
          <div className="flex flex-col gap-4 rounded-2xl border border-[#D4E2DA] bg-white p-5 shadow-[0_10px_28px_-16px_rgba(0,98,51,0.14)] sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-center gap-3.5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#006233]">
                <User className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <h1
                  id="customer-account-heading"
                  className="font-display text-xl font-extrabold text-[#0A1D13] sm:text-2xl"
                >
                  أهلاً بك، {user.name}
                </h1>
                <p
                  className="mt-0.5 text-right font-mono text-xs font-semibold text-slate-600 tabular-nums"
                  dir="ltr"
                >
                  {user.phone}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => void loadMyOrders()}
                disabled={loading}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#006233]/25 bg-[#ECFDF5] px-3.5 py-2 text-xs font-bold text-[#006233] hover:bg-[#D1FAE5] disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>تحديث</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 bg-red-50/70 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>تسجيل الخروج</span>
              </button>
            </div>
          </div>

          {/* Orders List */}
          <div className="rounded-2xl border border-[#DCE4F0] bg-white shadow-2xs">
            <div className="flex items-center justify-between border-b border-[#DCE4F0] px-5 py-4 sm:px-6">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-[#1644C4]" aria-hidden="true" />
                <h2 className="font-display text-lg font-extrabold text-[#09152B]">
                  طلباتي المسجلة ({orders.length})
                </h2>
              </div>
            </div>

            {error && (
              <div className="m-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
                {error}
              </div>
            )}

            {loading ? (
              <div className="px-6 py-12 text-center text-sm text-slate-500">
                جاري تحميل طلباتك...
              </div>
            ) : orders.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="font-display text-base font-bold text-[#09152B]">
                  لا توجد طلبات مسجلة في حسابك بعد
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  أي تطبيق تطلبه الآن أثناء تسجيل دخولك سيظهر هنا تلقائياً لمتابعته بسهولة.
                </p>
                <button
                  type="button"
                  onClick={onBrowseApps}
                  className="mt-5 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl bg-[#1644C4] px-5 py-2.5 font-display text-sm font-bold text-white hover:bg-[#0F2C6B]"
                >
                  تصفح التطبيقات الجاهزة
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#DCE4F0]">
                {orders.map((order) => {
                  const statusMeta =
                    ORDER_STATUS_META[order.status] || ORDER_STATUS_META.new;
                  return (
                    <article key={order.id} className="p-5 sm:p-6">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span
                              className="font-mono text-xs font-extrabold text-[#1644C4]"
                              dir="ltr"
                            >
                              {order.id}
                            </span>
                            <span
                              className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-bold ${statusMeta.badgeClass}`}
                            >
                              {statusMeta.label}
                            </span>
                          </div>
                          <h3 className="mt-1.5 font-display text-lg font-extrabold text-[#09152B]">
                            {order.appTitle}
                          </h3>
                          <p className="mt-1 text-xs text-slate-500 tabular-nums">
                            {formatArabicDate(order.createdAt)} · الدفع:{' '}
                            {getPaymentMethodLabel(order.paymentMethod)}
                          </p>
                        </div>

                        <div className="text-left">
                          <span className="block font-display text-xl font-extrabold text-[#047857] tabular-nums">
                            {order.price.toLocaleString('en-US')} أوقية
                          </span>
                          <span className="mt-0.5 flex items-center justify-end gap-1 text-xs font-semibold text-slate-600 tabular-nums">
                            <Clock className="h-3.5 w-3.5 text-[#1644C4]" aria-hidden="true" />
                            <span>{order.days} يوم</span>
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => onTrackOrder(order.id)}
                          className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#D5E1F7] bg-[#EEF4FF] px-4 py-2 text-xs font-bold text-[#1644C4] hover:bg-[#E0EAFF]"
                        >
                          <PackageCheck className="h-4 w-4" aria-hidden="true" />
                          <span>تفاصيل ومراحل التنفيذ</span>
                        </button>

                        <a
                          href={`https://wa.me/222${BANKILY_NUMBER}?text=${encodeURIComponent(
                            `السلام عليكم، أود متابعة طلبي رقم ${order.id} (${order.appTitle}) من حسابي في شركة موريتانيا للتطبيقات.`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-bold text-white hover:bg-[#15803D]"
                        >
                          <MessageCircle className="h-4 w-4" aria-hidden="true" />
                          <span>متابعة بالواتساب</span>
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
