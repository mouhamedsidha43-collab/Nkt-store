import {type FormEvent, useEffect, useState} from 'react';
import {Phone, User, UserPlus, X} from 'lucide-react';
import {
  type UnifiedAuthResponse,
  cleanNameInput,
  normalizePhoneMauritania,
} from '../data/storeData';

interface CustomerAuthModalProps {
  open: boolean;
  initialMode?: 'register' | 'login';
  onClose: () => void;
  onAuthenticated: (auth: UnifiedAuthResponse) => Promise<void> | void;
}

export function CustomerAuthModal({
  open,
  initialMode = 'register',
  onClose,
  onAuthenticated,
}: CustomerAuthModalProps) {
  const [mode, setMode] = useState<'register' | 'login'>(initialMode);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setError('');
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isRegister = mode === 'register';

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');

    const cleanedName = cleanNameInput(name);
    if (cleanedName.length < 2) {
      setError('يرجى كتابة الاسم الكامل (حرفان على الأقل).');
      return;
    }

    const normalizedPhone = normalizePhoneMauritania(phone);
    if (!normalizedPhone) {
      setError('يرجى إدخال رقم هاتف موريتاني صحيح (+222... أو 8 أرقام).');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
      const payload = {name: cleanedName, phone: normalizedPhone};

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(payload),
      });

      const body = (await res.json().catch(() => ({}))) as
        | (UnifiedAuthResponse & {error?: string})
        | {error?: string};

      if (!res.ok || !('token' in body) || !body.token) {
        setError(
          body.error ||
            (isRegister
              ? 'تعذر إنشاء الحساب، تأكد من البيانات وحاول مجدداً.'
              : 'الاسم أو الرقم غير صحيح')
        );
        return;
      }

      await onAuthenticated(body);
      setName('');
      setPhone('');
      onClose();
    } catch {
      setError('تعذر الاتصال بالخادم، حاول مرة أخرى.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-auth-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="ios-view-enter max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[28px] border border-black/[0.06] bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-[0_24px_60px_rgba(0,0,0,0.18)] sm:rounded-[26px] sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-slate-300 sm:hidden" />

        <div className="flex items-start justify-between gap-4 border-b border-[#DCE4F0] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
              <UserPlus className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="customer-auth-title"
                className="font-display text-lg font-extrabold text-[#0A1D13]"
              >
                {isRegister ? 'إنشاء حساب جديد' : 'تسجيل الدخول'}
              </h2>
              <p className="text-xs text-slate-600">
                بالاسم ورقم الهاتف فقط — بدون كلمة مرور
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-[#F5F8F6] hover:text-[#0A1D13]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl border border-[#DCE4F0] bg-[#F4F7FB] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`min-h-[40px] cursor-pointer rounded-lg font-display text-xs font-bold transition-colors sm:text-sm ${
              isRegister
                ? 'bg-white text-[#1D4ED8] shadow-2xs'
                : 'text-slate-600 hover:text-[#09152B]'
            }`}
          >
            حساب جديد
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`min-h-[40px] cursor-pointer rounded-lg font-display text-xs font-bold transition-colors sm:text-sm ${
              !isRegister
                ? 'bg-white text-[#1D4ED8] shadow-2xs'
                : 'text-slate-600 hover:text-[#09152B]'
            }`}
          >
            لدي حساب مسبقاً
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="auth-name"
              className="mb-1.5 block text-sm font-semibold text-[#09152B]"
            >
              الاسم الكامل أو اسم المحل
            </label>
            <div className="relative">
              <User
                className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: محمد ولد أحمد"
                className="min-h-[46px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] pr-10 pl-3.5 text-sm text-[#09152B] placeholder:text-slate-400 transition-colors focus:border-[#1D4ED8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="auth-phone"
              className="mb-1.5 block text-sm font-semibold text-[#09152B]"
            >
              رقم الهاتف (الواتساب)
            </label>
            <div className="relative">
              <Phone
                className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="auth-phone"
                type="tel"
                dir="ltr"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="38120095"
                className="min-h-[46px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] pr-10 pl-3.5 text-right text-base text-[#09152B] tabular-nums placeholder:text-slate-400 transition-colors focus:border-[#1D4ED8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-2xl bg-[#1D4ED8] px-5 py-3 font-display text-base font-bold text-white shadow-[0_6px_18px_rgba(29,78,216,0.3)] transition-all hover:bg-[#1E40AF] active:scale-[0.98] disabled:opacity-60"
          >
            {submitting
              ? 'جاري التنفيذ...'
              : isRegister
                ? 'تسجيل الحساب الآن'
                : 'دخول إلى حسابي'}
          </button>
        </form>
      </div>
    </div>
  );
}
