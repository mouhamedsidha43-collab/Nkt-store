import {useState} from 'react';
import {Check, Copy, Send, X} from 'lucide-react';

const WHATSAPP_PHONE = '22238120095';
const DEFAULT_WELCOME_INQUIRY =
  'السلام عليكم، أود الاستفسار عن تطبيق في شركة موريتانيا للتطبيقات.';

const QUICK_INQUIRIES = [
  'أريد الاستفسار عن تطبيق جاهز',
  'أريد طلب تصميم تطبيق خاص',
  'أحتاج تفاصيل السعر ومدة التسليم',
];

function WhatsAppIcon({className}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M16.04 2.67C8.69 2.67 2.72 8.64 2.72 15.99c0 2.34.61 4.63 1.77 6.65L2.6 29.33l6.86-1.8a13.28 13.28 0 0 0 6.58 1.74h.01c7.34 0 13.31-5.97 13.31-13.32 0-3.56-1.39-6.9-3.91-9.41a13.2 13.2 0 0 0-9.41-3.87Zm0 24.36h-.01a11.02 11.02 0 0 1-5.62-1.54l-.4-.24-4.07 1.07 1.09-3.97-.26-.41a10.97 10.97 0 0 1-1.69-5.87c0-6.09 4.96-11.05 11.06-11.05 2.95 0 5.73 1.15 7.81 3.24a10.98 10.98 0 0 1 3.23 7.81c0 6.1-4.96 11.06-11.05 11.06Zm6.06-8.28c-.33-.17-1.97-.97-2.27-1.08-.3-.11-.52-.17-.74.17-.22.33-.85 1.08-1.05 1.3-.19.22-.39.25-.72.08-.33-.17-1.4-.52-2.67-1.65-.99-.88-1.66-1.97-1.85-2.3-.19-.33-.02-.51.14-.67.15-.15.33-.39.5-.58.17-.19.22-.33.33-.55.11-.22.06-.42-.03-.58-.08-.17-.74-1.79-1.02-2.46-.27-.65-.54-.56-.74-.57h-.63c-.22 0-.58.08-.88.42-.3.33-1.16 1.13-1.16 2.76s1.19 3.2 1.35 3.42c.17.22 2.34 3.57 5.66 5 .79.34 1.41.55 1.89.7.79.25 1.52.22 2.09.13.64-.1 1.97-.81 2.24-1.59.28-.78.28-1.45.19-1.59-.08-.14-.3-.22-.64-.39Z" />
    </svg>
  );
}

export function WhatsAppWidget() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState(DEFAULT_WELCOME_INQUIRY);
  const [copied, setCopied] = useState(false);

  const waUrl = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(
    message.trim() || DEFAULT_WELCOME_INQUIRY
  )}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        message.trim() || DEFAULT_WELCOME_INQUIRY
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className="fixed bottom-20 left-4 z-40 flex flex-col items-start gap-3 md:bottom-5 md:left-5">
      {open && (
        <div
          role="dialog"
          aria-label="محادثة واتساب شركة موريتانيا للتطبيقات"
          className="w-[calc(100vw-2.5rem)] max-w-sm overflow-hidden rounded-2xl border border-[#DCE4F0] bg-white shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-gradient-to-l from-[#1644C4] to-[#0B1E42] px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#16A34A] text-white">
                <WhatsAppIcon className="h-5 w-5" />
              </span>
              <div>
                <p className="font-display text-sm font-extrabold">
                  شركة موريتانيا للتطبيقات
                </p>
                <p className="text-xs text-blue-100">تواصل مباشر عبر واتساب</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="إغلاق نافذة الواتساب"
              className="flex min-h-[36px] min-w-[36px] cursor-pointer items-center justify-center rounded-lg text-blue-100 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Automatic Welcome Bubble */}
          <div className="space-y-3 bg-[#F4F7FB] p-4">
            <div className="rounded-2xl rounded-tr-xs border border-[#DCE4F0] bg-white p-3.5 text-sm leading-relaxed text-[#09152B]">
              <p className="font-display font-bold text-[#1644C4]">
                أهلا بك في شركة موريتانيا للتطبيقات!
              </p>
              <p className="mt-1 text-xs text-slate-600">
                مرحبا بك! يسعدنا مساعدتك والإجابة عن أي استفسار حول التطبيقات الجاهزة أو فكرة تطبيقك الخاص.
              </p>
            </div>

            {/* Quick Tap Suggestions */}
            <div className="flex flex-wrap gap-1.5">
              {QUICK_INQUIRIES.map((text) => (
                <button
                  key={text}
                  type="button"
                  onClick={() => setMessage(text)}
                  className="cursor-pointer rounded-lg border border-[#D5E1F7] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0F2C6B] transition-colors hover:bg-[#E6EEFF]"
                >
                  {text}
                </button>
              ))}
            </div>

            {/* Editable Message */}
            <div>
              <label htmlFor="wa-message-input" className="sr-only">
                رسالتك على واتساب
              </label>
              <textarea
                id="wa-message-input"
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] bg-white p-2.5 text-sm text-[#09152B] placeholder:text-slate-400 focus:border-[#1644C4] focus:outline-none focus:ring-2 focus:ring-[#1644C4]/20"
              />
            </div>

            <div className="flex items-center gap-2">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 py-2.5 font-display text-sm font-bold text-white transition-colors hover:bg-[#15803D]"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>إرسال عبر واتساب</span>
              </a>

              <button
                type="button"
                onClick={handleCopy}
                aria-label="نسخ الرسالة"
                className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-[#DCE4F0] bg-white text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#09152B]"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating WhatsApp Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="تواصل مباشر عبر واتساب"
        aria-expanded={open}
        className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-[#16A34A] text-white shadow-lg shadow-emerald-700/30 transition-transform duration-150 hover:scale-105 hover:bg-[#15803D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16A34A] active:scale-95"
      >
        {open ? (
          <X className="h-6 w-6" aria-hidden="true" />
        ) : (
          <WhatsAppIcon className="h-7 w-7" />
        )}
      </button>
    </div>
  );
}
