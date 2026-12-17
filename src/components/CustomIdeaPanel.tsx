import {type FormEvent, useState} from 'react';
import {ArrowRight, Calculator, CheckCircle2, Clock, Sparkles} from 'lucide-react';
import {
  type CustomQuoteResult,
  IDEA_EXAMPLES,
  type OrderDraft,
  type PromoCampaign,
  calculateCustomQuote,
  getEffectivePrice,
  isPromoActive,
} from '../data/storeData';

interface CustomIdeaPanelProps {
  promo: PromoCampaign;
  nowMs: number;
  onBack: () => void;
  onIdeaCalculated: (quote: CustomQuoteResult) => Promise<string | undefined>;
  onOrderIdea: (draft: OrderDraft) => void;
}

export function CustomIdeaPanel({
  promo,
  nowMs,
  onBack,
  onIdeaCalculated,
  onOrderIdea,
}: CustomIdeaPanelProps) {
  const [ideaText, setIdeaText] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [quote, setQuote] = useState<CustomQuoteResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  const runCalculation = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) {
      setErrorMessage('من فضلك اكتب فكرتك كاملة أولا لنحسب لك السعر.');
      setQuote(null);
      return;
    }

    setErrorMessage('');
    setIsCalculating(true);
    const computed = calculateCustomQuote(trimmed, promo, nowMs);
    const savedId = await onIdeaCalculated(computed);
    setQuote({...computed, ideaId: savedId});
    setIsCalculating(false);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void runCalculation(ideaText);
  };

  return (
    <section
      aria-labelledby="custom-idea-heading"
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

      <div className="rounded-2xl border border-[#D4E2DA] bg-white p-5 shadow-[0_14px_34px_-18px_rgba(0,98,51,0.16)] sm:p-8">
        <div>
          <p className="font-display text-sm font-bold text-[#006233]">اطلب تطبيقك</p>
          <h1
            id="custom-idea-heading"
            className="mt-1 font-display text-2xl font-extrabold text-[#0A1D13] sm:text-3xl"
          >
            اكتب فكرتك كاملة لتطبيقك
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            اشرح فكرة تطبيقك وسنحسب لك السعر ومدة التسليم فورا.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="custom-idea-textarea"
              className="mb-2 block text-sm font-semibold text-[#0A1D13]"
            >
              فكرتك الكاملة
            </label>
            <textarea
              id="custom-idea-textarea"
              rows={6}
              value={ideaText}
              onChange={(e) => {
                setIdeaText(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              placeholder="اكتب فكرتك كاملة هنا..."
              className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 text-base text-[#0A1D13] placeholder:text-slate-400 transition-colors focus:border-[#006233] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#006233]/20"
            />
            {errorMessage && (
              <p role="alert" className="mt-2 text-sm font-medium text-red-600">
                {errorMessage}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-slate-500">
              أو جرب مثالا جاهزا:
            </span>
            <div className="flex flex-wrap gap-2">
              {IDEA_EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => {
                    setIdeaText(example);
                    void runCalculation(example);
                  }}
                  className="min-h-[40px] cursor-pointer rounded-lg border border-[#006233]/25 bg-[#ECFDF5]/70 px-3 py-1.5 text-xs font-semibold text-[#004A26] transition-colors hover:bg-[#D1FAE5]"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={isCalculating}
            className="inline-flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#006233] to-[#004A26] px-6 py-3.5 font-display text-base font-bold text-white shadow-[0_10px_24px_-8px_rgba(0,98,51,0.45)] transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-8px_rgba(0,98,51,0.55)] disabled:opacity-60 sm:w-auto sm:min-w-[200px]"
          >
            <Calculator className="h-5 w-5 text-[#FFC400]" aria-hidden="true" />
            <span>{isCalculating ? 'جاري الحساب...' : 'احسب'}</span>
          </button>
        </form>

        {quote &&
          (() => {
            const promoActive = isPromoActive(promo, nowMs);
            const livePrice = getEffectivePrice(quote.originalPrice, promo, nowMs);
            const discountLabel = (promo?.discountAmount ?? 0).toLocaleString('en-US');
            const liveMessage = promoActive
              ? `فكرتك تكلف ${livePrice} أوقية بدلا من ${quote.originalPrice} أوقية (خصم ${promo.title ? `${promo.title} ` : ''}${discountLabel} أوقية)، ومدة التسليم ${quote.days} يوم.`
              : `فكرتك تكلف ${livePrice} أوقية، ومدة التسليم ${quote.days} يوم.`;

            return (
              <div
                aria-live="polite"
                className="mt-7 rounded-2xl border border-[#DCE4F0] bg-[#FAFBFD] p-5 shadow-xs sm:p-6"
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-1 h-6 w-6 shrink-0 text-[#047857]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-display text-lg font-extrabold text-[#09152B] sm:text-xl">
                      {liveMessage}
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4">
                    <span className="block text-xs font-semibold text-[#047857]">
                      السعر
                    </span>
                    {promoActive && (
                      <span className="mt-0.5 block text-sm font-bold text-slate-400 line-through tabular-nums">
                        {quote.originalPrice} أوقية
                      </span>
                    )}
                    <span className="mt-1 block font-display text-2xl font-extrabold text-[#047857] tabular-nums">
                      {livePrice} أوقية
                    </span>
                  </div>

                  <div className="flex flex-col justify-center rounded-xl border border-[#D4E2DA] bg-white p-4">
                    <span className="block text-xs font-semibold text-slate-500">
                      مدة التسليم
                    </span>
                    <span className="mt-1 flex items-center gap-1.5 font-display text-2xl font-extrabold text-[#0A1D13] tabular-nums">
                      <Clock className="h-5 w-5 text-[#006233]" aria-hidden="true" />
                      <span>{quote.days} يوم</span>
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onOrderIdea({
                      appId: 'custom',
                      title: quote.matchedCategory,
                      type: 'custom',
                      originalPrice: quote.originalPrice,
                      price: livePrice,
                      days: quote.days,
                      timeLabel: `${quote.days} يوم`,
                      ideaId: quote.ideaId,
                      ideaText: quote.idea,
                    })
                  }
                  className="mt-5 inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#B91C1C] px-6 py-3 font-display text-base font-bold text-white shadow-[0_10px_24px_-8px_rgba(208,28,31,0.45)] transition-colors hover:bg-[#991B1B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D01C1F] sm:w-auto sm:min-w-[220px]"
                >
                  <Sparkles className="h-5 w-5 text-[#FFC400]" aria-hidden="true" />
                  <span>اطلب الآن</span>
                </button>
              </div>
            );
          })()}
      </div>
    </section>
  );
}
