import {type FormEvent, useEffect, useState} from 'react';
import {ArrowRight, Phone, ShieldCheck, User, UserPlus} from 'lucide-react';
import {
  type UnifiedAuthResponse,
  cleanNameInput,
  normalizePhoneMauritania,
} from '../data/storeData';

interface UnifiedLoginPanelProps {
  initialMode?: 'login' | 'register';
  onBack: () => void;
  onAuthenticated: (auth: UnifiedAuthResponse) => Promise<void> | void;
}

export function UnifiedLoginPanel({
  initialMode = 'login',
  onBack,
  onAuthenticated,
}: UnifiedLoginPanelProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode]);

  const isRegister = mode === 'register';
  const normalizedPreview = normalizePhoneMauritania(phone);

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
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          name: cleanedName,
          phone: normalizedPhone,
        }),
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
    } catch {
      setError('تعذر الاتصال بالخادم، حاول مرة أخرى.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="unified-login-heading"
      className="ios-view-enter mx-auto w-full max-w-md px-4 py-8 sm:px-6 sm:py-12"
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

      <div className="rounded-[26px] border border-black/[0.06] bg-white p-6 shadow-[0_16px_40px_-16px_rgba(10,29,19,0.14)] sm:p-7">
        <div className="flex items-center gap-3 border-b border-[#DCE4F0] pb-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#1D4ED8]">
            {isRegister ? (
              <UserPlus className="h-5 w-5" aria-hidden="true" />
            ) : (
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            )}
          </span>
          <div>
            <h1
              id="unified-login-heading"
              className="font-display text-xl font-extrabold text-[#0A1D13]"
            >
              {isRegister ? 'إنشاء حساب جديد' : 'تسجيل الدخول'}
            </h1>
            <p className="text-xs text-slate-600">
              بالاسم الكامل ورقم الهاتف فقط — موثق وموحد (+222)
            </p>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl border border-[#DCE4F0] bg-[#F4F7FB] p-1">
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
            تسجيل الدخول
          </button>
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
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="login-name"
              className="mb-1.5 block text-sm font-semibold text-[#09152B]"
            >
              الاسم الكامل
            </label>
            <div className="relative">
              <User
                className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="login-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setName((prev) => cleanNameInput(prev))}
                placeholder="مثال: محمد ولد أحمد"
                className="min-h-[46px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] pr-10 pl-3.5 text-sm text-[#09152B] placeholder:text-slate-400 transition-colors focus:border-[#1D4ED8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-phone"
              className="mb-1.5 block text-sm font-semibold text-[#09152B]"
            >
              رقم الهاتف
            </label>
            <div className="relative">
              <Phone
                className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="login-phone"
                type="tel"
                dir="ltr"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+222 38 12 00 95"
                className="min-h-[46px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] pr-10 pl-3.5 text-right text-base text-[#09152B] tabular-nums placeholder:text-slate-400 transition-colors focus:border-[#1D4ED8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>
            {normalizedPreview && (
              <p className="mt-1.5 text-xs font-medium text-[#006233] tabular-nums">
                الصيغة الموحدة:{' '}
                <span dir="ltr" className="font-mono font-bold">
                  {normalizedPreview}
                </span>
              </p>
            )}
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
              ? 'جاري التحقق...'
              : isRegister
                ? 'إنشاء الحساب الآن'
                : 'دخول'}
          </button>
        </form>
      </div>
    </section>
  );
}
