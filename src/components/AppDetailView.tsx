import {useState} from 'react';
import {ArrowRight, Clock, ShoppingBag, Tag} from 'lucide-react';
import {
  type AppTheme,
  type CustomerStoreApp,
  type InsideAppScreen,
  type LogoKey,
  type OrderDraft,
  type PromoCampaign,
  getEffectivePrice,
  isPromoActive,
} from '../data/storeData';
import {AppLogo} from './AppLogo';

interface AppDetailViewProps {
  app: CustomerStoreApp;
  promo: PromoCampaign;
  nowMs: number;
  onBack: () => void;
  onOrderApp: (draft: OrderDraft) => void;
}

function InsideScreenFrame({
  appName,
  logoKey,
  theme,
  dedicatedPhoto,
  screen,
  screenNumber,
}: {
  appName: string;
  logoKey: LogoKey;
  theme: AppTheme;
  dedicatedPhoto?: string;
  screen: InsideAppScreen;
  screenNumber: number;
}) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const showDedicatedPhoto =
    screenNumber === 1 && Boolean(dedicatedPhoto) && !photoFailed;

  return (
    <div className="flex flex-col overflow-hidden rounded-[26px] border border-black/[0.08] bg-white shadow-[0_6px_22px_rgba(0,0,0,0.06)]">
      {/* Phone Top Notch Bar with App-Specific Color */}
      <div
        style={{
          backgroundColor: theme.primary,
          color: theme.onPrimary,
        }}
        className="px-4 pb-3.5 pt-2.5"
      >
        <div className="mb-2.5 flex items-center justify-between text-[11px] opacity-85 tabular-nums">
          <span>09:41</span>
          <span
            style={{backgroundColor: theme.secondary}}
            className="h-1.5 w-10 rounded-full opacity-75"
          />
          <span>{screenNumber} / 4</span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-[11px] font-medium opacity-90">
              تطبيق {appName}
            </p>
            <h2 className="truncate text-sm font-extrabold">
              {screen.screenTitle}
            </h2>
          </div>
          <div
            style={{backgroundColor: theme.logoBg}}
            className="shrink-0 rounded-xl p-1"
          >
            <div className="h-7 w-7 overflow-hidden">
              <AppLogo logoKey={logoKey} size="sm" bare />
            </div>
          </div>
        </div>
      </div>

      {/* Screen Content Body - 100% Dedicated to This App & Its Theme */}
      <div
        style={{backgroundColor: theme.cardBg}}
        className="flex flex-1 flex-col justify-between gap-3 p-3.5"
      >
        {showDedicatedPhoto ? (
          <div
            style={{borderColor: theme.cardBorder}}
            className="overflow-hidden rounded-xl border bg-white"
          >
            <img
              src={dedicatedPhoto}
              alt={`صورة حقيقية لتطبيق ${appName}`}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setPhotoFailed(true)}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        ) : (
          <div
            style={{
              backgroundColor: theme.primary,
              color: theme.onPrimary,
              borderBottom: `3px solid ${theme.secondary}`,
            }}
            className="flex items-center gap-3 rounded-xl p-3"
          >
            <div
              style={{backgroundColor: theme.logoBg}}
              className="shrink-0 rounded-xl p-1.5"
            >
              <div className="h-10 w-10">
                <AppLogo logoKey={logoKey} size="sm" bare />
              </div>
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-xs font-extrabold">
                {screen.bannerTitle}
              </p>
              <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug opacity-90">
                {screen.bannerSubtitle}
              </p>
            </div>
          </div>
        )}

        <div className="space-y-2">
          {screen.items.map((item) => (
            <div
              key={item.title}
              style={{borderColor: theme.cardBorder}}
              className="flex items-center justify-between gap-2 rounded-xl border bg-white px-3 py-2 text-right"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-slate-900">
                  {item.title}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {item.meta}
                </p>
              </div>
              <span
                style={{color: theme.primary}}
                className="shrink-0 text-[11px] font-extrabold tabular-nums"
              >
                {item.badge}
              </span>
            </div>
          ))}
        </div>

        <div
          style={{
            backgroundColor: theme.primary,
            color: theme.onPrimary,
          }}
          className="rounded-xl py-2.5 text-center text-xs font-bold"
        >
          {screen.ctaLabel}
        </div>
      </div>
    </div>
  );
}

export function AppDetailView({
  app,
  promo,
  nowMs,
  onBack,
  onOrderApp,
}: AppDetailViewProps) {
  const [showPrice, setShowPrice] = useState(false);
  const promoActive = isPromoActive(promo, nowMs);
  const finalPrice = getEffectivePrice(app.price, promo, nowMs);

  return (
    <section
      aria-labelledby="app-detail-heading"
      className="ios-view-enter mx-auto w-full max-w-6xl px-4 py-7 sm:px-6 lg:px-8"
    >
      {/* App Logo + Name */}
      <div className="mb-8 flex flex-col items-center gap-4 text-center sm:flex-row sm:text-right">
        <AppLogo logoKey={app.logoKey} theme={app.theme} size="lg" />
        <div>
          <p
            style={{color: app.theme.primary}}
            className="text-sm font-bold"
          >
            4 صور خاصة من داخل تطبيق {app.name}
          </p>
          <h1
            id="app-detail-heading"
            className="mt-1 font-display text-2xl font-extrabold text-[#09152B] sm:text-4xl"
          >
            تطبيق {app.name}
          </h1>
        </div>
      </div>

      {/* 4 Dedicated Inside-App Screens Exclusively for This App */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {app.screens.map((screen, idx) => (
          <InsideScreenFrame
            key={`${app.id}-${screen.variant}-${idx}`}
            appName={app.name}
            logoKey={app.logoKey}
            theme={app.theme}
            dedicatedPhoto={app.dedicatedPhoto}
            screen={screen}
            screenNumber={idx + 1}
          />
        ))}
      </div>

      {/* Two Action Buttons Below Images */}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-center">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[50px] cursor-pointer items-center justify-center gap-2 rounded-2xl border border-black/[0.08] bg-white px-6 py-3 font-display text-base font-bold text-[#09152B] shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition-all hover:bg-slate-50 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B1E42] sm:min-w-[200px]"
        >
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
          <span>رجوع للتصفح</span>
        </button>

        <button
          type="button"
          onClick={() => setShowPrice(true)}
          className="inline-flex min-h-[50px] cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-[#1D4ED8] to-[#1E3A8A] px-6 py-3 font-display text-base font-bold text-white shadow-[0_8px_20px_-6px_rgba(29,78,216,0.4)] transition-all hover:opacity-95 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] sm:min-w-[240px]"
        >
          <Tag className="h-5 w-5" aria-hidden="true" />
          <span>عجبني شوف السعر</span>
        </button>
      </div>

      {/* Price & Delivery Time Only */}
      {showPrice && (
        <div
          aria-live="polite"
          className="mx-auto mt-8 max-w-xl rounded-2xl border border-[#DCE4F0] bg-white p-6 text-center shadow-[0_14px_34px_-16px_rgba(9,21,43,0.16)]"
        >
          {promoActive && (
            <p className="mb-3 text-xs font-extrabold text-[#047857]">
              {promo.title}: خصم {promo.discountAmount.toLocaleString('en-US')} أوقية
            </p>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4">
              <span className="block text-xs font-semibold text-[#047857]">
                السعر
              </span>
              {promoActive && (
                <span className="mt-0.5 block text-sm font-bold text-slate-400 line-through tabular-nums">
                  {app.price} أوقية
                </span>
              )}
              <span className="mt-1 block font-display text-2xl font-extrabold text-[#047857] tabular-nums">
                {finalPrice} أوقية
              </span>
            </div>

            <div className="flex flex-col justify-center rounded-xl border border-[#DCE4F0] bg-[#F4F7FB] p-4">
              <span className="block text-xs font-semibold text-slate-500">
                مدة التسليم
              </span>
              <span className="mt-1 flex items-center justify-center gap-1.5 font-display text-2xl font-extrabold text-[#09152B]">
                <Clock className="h-5 w-5 text-[#1644C4]" aria-hidden="true" />
                <span>{app.timeLabel}</span>
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onOrderApp({
                appId: app.id,
                title: `تطبيق ${app.name}`,
                type: 'ready',
                originalPrice: app.price,
                price: finalPrice,
                days: app.days,
                timeLabel: app.timeLabel,
              })
            }
            className="mt-6 inline-flex min-h-[54px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#C2410C] px-6 py-3.5 font-display text-base font-bold text-white shadow-[0_10px_24px_-8px_rgba(194,65,12,0.45)] transition-all hover:bg-[#9A3412] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C2410C] sm:w-auto sm:min-w-[260px]"
          >
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            <span>اطلب الآن</span>
          </button>
        </div>
      )}
    </section>
  );
}
