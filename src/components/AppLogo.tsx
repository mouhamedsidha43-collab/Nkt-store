import type {AppTheme, LogoKey} from '../data/storeData';

interface AppLogoProps {
  logoKey: LogoKey;
  theme?: AppTheme;
  size?: 'sm' | 'md' | 'lg';
  bare?: boolean;
}

function renderLogoVector(logoKey: LogoKey) {
  switch (logoKey) {
    case 'restaurant':
      // مطعم: أحمر + برتقالي - اللوجو فيه بيتزا
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 20 Q32 10 50 20 L32 54 Z" fill="#EA580C" stroke="#9A3412" strokeWidth="2.2" />
          <path d="M12 20 Q32 9 52 20 L49 25 Q32 16 15 25 Z" fill="#FDBA74" stroke="#C2410C" strokeWidth="1.8" />
          <circle cx="32" cy="30" r="3.6" fill="#DC2626" />
          <circle cx="26" cy="37" r="3" fill="#DC2626" />
          <circle cx="37" cy="38" r="2.8" fill="#DC2626" />
          <circle cx="32" cy="44" r="2.4" fill="#DC2626" />
        </g>
      );

    case 'cafe':
      // كافيه: بني + بيج - اللوجو فيه كاس قهوة
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M24 14 c0-3 3-4 3-7 M32 14 c0-3 3-4 3-7 M40 14 c0-3 3-4 3-7" stroke="#A16207" strokeWidth="2.2" fill="none" />
          <path d="M18 22 h24 v14 a12 12 0 0 1-24 0 Z" fill="#6B3F21" />
          <path d="M42 25 h4 a4 4 0 0 1 0 8 h-4" stroke="#6B3F21" strokeWidth="2.8" fill="none" />
          <rect x="14" y="47" width="32" height="4" rx="2" fill="#451A03" />
          <path d="M23 28 h14" stroke="#E7D3BC" strokeWidth="2" />
        </g>
      );

    case 'clothing':
      // بيع ملابس: وردي + أبيض - اللوجو فيه قميص
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M22 14 L12 22 L17 31 L22 28 V50 H42 V28 L47 31 L52 22 L42 14 Q32 20 22 14 Z"
            fill="#DB2777"
            stroke="#9D174D"
            strokeWidth="2"
          />
          <path d="M26 15 L32 22 L38 15" fill="#FFFFFF" />
          <rect x="33" y="29" width="6" height="6" rx="1" fill="#FBCFE8" />
        </g>
      );

    case 'perfume':
      // بيع عطور: ذهبي + أسود - اللوجو فيه قارورة عطر
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x="27" y="11" width="10" height="7" rx="1.5" fill="#D4AF37" />
          <rect x="29" y="18" width="6" height="4" fill="#FDE68A" />
          <rect x="18" y="22" width="28" height="29" rx="6" fill="#27272A" stroke="#D4AF37" strokeWidth="2.5" />
          <rect x="23" y="29" width="18" height="14" rx="3" fill="#D4AF37" />
          <path d="M27 36 h10" stroke="#18181B" strokeWidth="2.2" />
        </g>
      );

    case 'phones':
      // بيع تلفونات: أزرق + رمادي - اللوجو فيه تلفون
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x="20" y="10" width="24" height="44" rx="5" fill="#475569" />
          <rect x="23" y="15" width="18" height="32" rx="2" fill="#FFFFFF" />
          <rect x="26" y="19" width="12" height="8" rx="2" fill="#1D4ED8" />
          <rect x="26" y="30" width="5" height="5" rx="1" fill="#3B82F6" />
          <rect x="33" y="30" width="5" height="5" rx="1" fill="#94A3B8" />
          <circle cx="32" cy="50" r="1.6" fill="#E2E8F0" />
        </g>
      );

    case 'school':
      // مدرسة: أزرق غامق + أصفر - اللوجو فيه كتاب
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 18 c8-3 15 0 20 4 c5-4 12-7 20-4 v28 c-8-3-15 0-20 4 c-5-4-12-7-20-4 Z" fill="#FACC15" stroke="#FEF08A" strokeWidth="2" />
          <path d="M32 22 v28" stroke="#1E3A8A" strokeWidth="2.5" />
          <path d="M17 26 h9 M17 33 h9 M38 26 h9 M38 33 h9" stroke="#1E3A8A" strokeWidth="2.2" />
        </g>
      );

    case 'kindergarten':
      // روضة: أخضر فاتح + أصفر - اللوجو فيه طفل
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <circle cx="32" cy="24" r="10" fill="#FDE047" stroke="#16A34A" strokeWidth="2.2" />
          <circle cx="28.5" cy="23" r="1.6" fill="#14532D" />
          <circle cx="35.5" cy="23" r="1.6" fill="#14532D" />
          <path d="M28 27 q4 4 8 0" stroke="#14532D" strokeWidth="2" fill="none" />
          <path d="M20 50 c0-10 24-10 24 0 Z" fill="#22C55E" stroke="#15803D" strokeWidth="2" />
          <path d="M15 39 l7-4 M49 39 l-7-4" stroke="#16A34A" strokeWidth="3" />
        </g>
      );

    case 'delivery':
      // توصيل: برتقالي + أبيض - اللوجو فيه دراجة
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <circle cx="19" cy="43" r="7" fill="none" stroke="#EA580C" strokeWidth="3.2" />
          <circle cx="46" cy="43" r="7" fill="none" stroke="#EA580C" strokeWidth="3.2" />
          <path d="M19 43 l8-14 h11 l8 14 M27 29 h-8 v-7 h10 v7" fill="#FB923C" stroke="#C2410C" strokeWidth="2.2" />
          <path d="M38 29 l4-9 h5" stroke="#9A3412" strokeWidth="2.6" fill="none" />
          <rect x="14" y="19" width="12" height="9" rx="2" fill="#EA580C" />
        </g>
      );

    case 'taxi':
      // تاكسي: أسود + أصفر - اللوجو فيه سيارة
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x="25" y="15" width="14" height="6" rx="2" fill="#18181B" />
          <path d="M16 30 l5-9 h22 l5 9 h4 a3 3 0 0 1 3 3 v10 H9 v-9 a3 3 0 0 1 3-3 Z" fill="#FACC15" stroke="#18181B" strokeWidth="2" />
          <path d="M20 30 l4-6 h16 l4 6 Z" fill="#18181B" />
          <circle cx="19" cy="44" r="5" fill="#18181B" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="45" cy="44" r="5" fill="#18181B" stroke="#FFFFFF" strokeWidth="2" />
          <rect x="26" y="35" width="12" height="3" rx="1" fill="#18181B" />
        </g>
      );

    case 'barber':
      // صالون حلاقة: أسود + ذهبي - اللوجو فيه مقص
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <circle cx="20" cy="44" r="6" fill="none" stroke="#D4AF37" strokeWidth="3" />
          <circle cx="44" cy="44" r="6" fill="none" stroke="#D4AF37" strokeWidth="3" />
          <path d="M24 39 L44 15 M40 39 L20 15" stroke="#FDE68A" strokeWidth="3.2" />
          <circle cx="32" cy="27" r="2.5" fill="#D4AF37" />
        </g>
      );

    case 'womenSalon':
      // صالون نسائي: وردي + بنفسجي - اللوجو فيه وردة
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M32 34 v18" stroke="#7E22CE" strokeWidth="3" />
          <path d="M32 45 c-6 0-10-4-10-7 c5 0 9 3 10 7 Z" fill="#9333EA" />
          <circle cx="32" cy="24" r="7" fill="#EC4899" />
          <circle cx="25" cy="24" r="6" fill="#F472B6" />
          <circle cx="39" cy="24" r="6" fill="#F472B6" />
          <circle cx="32" cy="17" r="6" fill="#DB2777" />
          <circle cx="32" cy="24" r="4" fill="#9333EA" />
        </g>
      );

    case 'doctor':
      // طبيب: أزرق فاتح + أبيض - اللوجو فيه طبيب
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <circle cx="32" cy="22" r="9" fill="#0284C7" />
          <circle cx="32" cy="14" r="3" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.8" />
          <path d="M16 50 c0-11 32-11 32 0 Z" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.5" />
          <path d="M25 38 v7 a7 7 0 0 0 14 0 v-7" stroke="#0284C7" strokeWidth="2.4" fill="none" />
          <circle cx="39" cy="43" r="2.4" fill="#38BDF8" />
        </g>
      );

    case 'pharmacy':
      // صيدلية: أخضر + أبيض - اللوجو فيه دواء
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x="22" y="12" width="20" height="7" rx="2" fill="#15803D" />
          <rect x="18" y="19" width="28" height="33" rx="6" fill="#FFFFFF" stroke="#16A34A" strokeWidth="2.5" />
          <path d="M32 27 v16 M24 35 h16" stroke="#16A34A" strokeWidth="5" />
        </g>
      );

    case 'fish':
      // بيع سمك: أزرق بحري + أبيض - اللوجو فيه سمكة
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 30 c9-13 25-13 33 0 c-8 13-24 13-33 0 Z" fill="#0369A1" />
          <polygon points="46,30 56,21 56,39" fill="#075985" />
          <circle cx="23" cy="28" r="2.3" fill="#FFFFFF" />
          <path d="M12 46 q10-5 20 0 t20 0" stroke="#38BDF8" strokeWidth="2.5" fill="none" />
        </g>
      );

    case 'vegetables':
      // بيع خضرة: أخضر + برتقالي - اللوجو فيه خضرة
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M36 16 c3-5 8-5 10-2 c-3 3-6 5-10 2 Z" fill="#16A34A" />
          <path d="M32 14 c-2-5 2-8 5-7 c1 3 0 6-5 7 Z" fill="#15803D" />
          <path d="M28 22 l14 14 l-22 14 c-2 1-4-1-3-3 Z" fill="#EA580C" />
          <path d="M27 29 l4 4 M23 36 l3 3" stroke="#FFFFFF" strokeWidth="2" />
        </g>
      );

    case 'sweets':
      // حلويات: وردي + بني - اللوجو فيه كيك
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x="14" y="34" width="36" height="16" rx="3" fill="#78350F" />
          <rect x="19" y="23" width="26" height="11" rx="3" fill="#EC4899" />
          <path d="M14 38 q4 3 9 0 t9 0 t9 0 t9 0" stroke="#FBCFE8" strokeWidth="2.2" fill="none" />
          <circle cx="32" cy="17" r="4" fill="#DB2777" />
        </g>
      );

    case 'bakery':
      // مخبزة: أصفر + بني - اللوجو فيه خبز
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 40 c2-15 14-21 18-21 s16 6 18 21 c-6 4-12 4-18 2 c-6 2-12 2-18-2 Z" fill="#D97706" stroke="#78350F" strokeWidth="2.2" />
          <path d="M25 22 l-2 18 M32 21 v20 M39 22 l2 18" stroke="#FEF08A" strokeWidth="2.2" />
        </g>
      );

    case 'bookstore':
      // مكتبة: بني + بيج - اللوجو فيه كتب
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x="15" y="16" width="11" height="34" rx="2" fill="#78350F" />
          <rect x="27" y="12" width="11" height="38" rx="2" fill="#A16207" />
          <rect x="39" y="20" width="11" height="30" rx="2" fill="#92400E" />
          <path d="M18 23 h5 M30 20 h5 M42 27 h5" stroke="#F5E6D3" strokeWidth="2" />
        </g>
      );

    case 'furniture':
      // أثاث: بني غامق + بيج - اللوجو فيه كرسي
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 16 h28 a4 4 0 0 1 4 4 v14 H14 V20 a4 4 0 0 1 4-4 Z" fill="#D6B898" stroke="#451A03" strokeWidth="2" />
          <rect x="11" y="28" width="7" height="16" rx="3" fill="#451A03" />
          <rect x="46" y="28" width="7" height="16" rx="3" fill="#451A03" />
          <rect x="18" y="34" width="28" height="10" rx="2" fill="#78350F" />
          <path d="M16 44 v6 M48 44 v6" stroke="#451A03" strokeWidth="2.8" />
        </g>
      );

    case 'carwash':
      // مغسلة سيارات: أزرق + أبيض - اللوجو فيه سيارة نظيفة
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 33 l4-8 h22 l4 8 h4 a2 2 0 0 1 2 2 v9 H11 v-9 a2 2 0 0 1 2-2 Z" fill="#2563EB" />
          <path d="M21 33 l3-5 h16 l3 5 Z" fill="#FFFFFF" />
          <circle cx="20" cy="45" r="4.5" fill="#1E3A8A" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="44" cy="45" r="4.5" fill="#1E3A8A" stroke="#FFFFFF" strokeWidth="2" />
          <path d="M18 14 v6 m-3-3 h6 M47 12 v6 m-3-3 h6 M32 10 v5 m-2.5-2.5 h5" stroke="#38BDF8" strokeWidth="2.2" />
        </g>
      );

    case 'travel':
      // وكالة سفر: أزرق سماوي + أبيض - اللوجو فيه طائرة
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <circle cx="32" cy="32" r="21" fill="#0EA5E9" />
          <path d="M16 34 L30 28 L34 14 L39 14 L37 28 L49 31 L49 35 L37 34 L35 45 L39 48 L39 51 L32 49 L25 51 L25 48 L29 45 L27 34 Z" fill="#FFFFFF" />
        </g>
      );

    case 'hotel':
      // فندق: ذهبي + أبيض - اللوجو فيه فندق
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x="17" y="16" width="30" height="36" rx="3" fill="#D97706" />
          <rect x="23" y="22" width="5" height="5" rx="1" fill="#FFFFFF" />
          <rect x="36" y="22" width="5" height="5" rx="1" fill="#FFFFFF" />
          <rect x="23" y="31" width="5" height="5" rx="1" fill="#FFFFFF" />
          <rect x="36" y="31" width="5" height="5" rx="1" fill="#FFFFFF" />
          <rect x="28" y="42" width="8" height="10" rx="1" fill="#FEF3C7" />
          <path d="M25 11 l2 2 l2-2 M32 9 l2 2 l2-2 M39 11 l2 2 l2-2" stroke="#D97706" strokeWidth="2" fill="none" />
        </g>
      );

    case 'weddingHall':
      // قاعة أفراح: ذهبي + وردي - اللوجو فيه عروس
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 18 c0-6 20-6 20 0 c2 7 6 12 4 17 H18 c-2-5 2-10 4-17 Z" fill="#FDE68A" stroke="#D4AF37" strokeWidth="1.8" />
          <circle cx="32" cy="21" r="6" fill="#EC4899" />
          <path d="M32 28 L16 52 H48 Z" fill="#EC4899" stroke="#D4AF37" strokeWidth="2" />
          <circle cx="32" cy="36" r="3" fill="#FEF08A" />
        </g>
      );

    case 'photographer':
      // مصور: أسود + أبيض - اللوجو فيه كاميرا
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 16 h20 l3 5 h7 a4 4 0 0 1 4 4 v20 a4 4 0 0 1-4 4 H12 a4 4 0 0 1-4-4 V25 a4 4 0 0 1 4-4 h7 Z" fill="#FFFFFF" stroke="#18181B" strokeWidth="2.5" />
          <circle cx="32" cy="34" r="9" fill="#18181B" />
          <circle cx="32" cy="34" r="4" fill="#FFFFFF" />
          <circle cx="47" cy="27" r="2" fill="#18181B" />
        </g>
      );

    case 'tutor':
      // معلم خصوصي: أزرق + أخضر - اللوجو فيه قلم
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M44 12 L52 20 L24 48 L14 50 L16 40 Z" fill="#1D4ED8" stroke="#16A34A" strokeWidth="2.2" />
          <path d="M39 17 L47 25" stroke="#22C55E" strokeWidth="3" />
          <path d="M16 40 L24 48" stroke="#FFFFFF" strokeWidth="2" />
        </g>
      );

    case 'carSales':
      // بيع سيارات: رمادي + أحمر - اللوجو فيه سيارة
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 33 l5-11 h24 l5 11 h4 a3 3 0 0 1 3 3 v9 H8 v-9 a3 3 0 0 1 3-3 Z" fill="#DC2626" stroke="#475569" strokeWidth="2" />
          <path d="M20 33 l4-7 h16 l4 7 Z" fill="#E2E8F0" />
          <circle cx="19" cy="45" r="5" fill="#334155" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="45" cy="45" r="5" fill="#334155" stroke="#FFFFFF" strokeWidth="2" />
        </g>
      );

    case 'gold':
      // محل ذهب: ذهبي + أسود - اللوجو فيه ذهب
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <polygon points="20,18 44,18 54,30 32,52 10,30" fill="#D4AF37" stroke="#FDE68A" strokeWidth="2" />
          <polygon points="20,18 44,18 39,30 25,30" fill="#FEF08A" />
          <polygon points="25,30 39,30 32,52" fill="#FACC15" />
        </g>
      );

    case 'charity':
      // جمعية خيرية: أخضر + أبيض - اللوجو فيه قلب
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M32 49 C16 39 11 29 11 22 a10.5 10.5 0 0 1 21-4 a10.5 10.5 0 0 1 21 4 c0 7-5 17-21 27 Z" fill="#16A34A" stroke="#15803D" strokeWidth="2" />
          <path d="M23 24 a5 5 0 0 1 5-4" stroke="#FFFFFF" strokeWidth="2.5" fill="none" />
        </g>
      );

    case 'mosque':
      // مسجد: أخضر غامق + ذهبي - اللوجو فيه مسجد
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M32 10 a4 4 0 1 0 3 6.5 a3 3 0 1 1-3-6.5 Z" fill="#D4AF37" />
          <path d="M18 34 c0-10 7-15 14-16 c7 1 14 6 14 16 Z" fill="#D4AF37" />
          <rect x="14" y="34" width="36" height="17" rx="2" fill="#166534" stroke="#D4AF37" strokeWidth="1.8" />
          <path d="M28 51 V42 a4 4 0 0 1 8 0 V51" fill="#FEF08A" />
          <rect x="50" y="24" width="5" height="27" rx="1" fill="#D4AF37" />
        </g>
      );

    case 'kidsGame':
      // لعبة أطفال: أحمر + أصفر + أزرق - اللوجو فيه لعبة
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x="10" y="21" width="44" height="24" rx="12" fill="#2563EB" />
          <path d="M21 28 v10 M16 33 h10" stroke="#FACC15" strokeWidth="3.5" />
          <circle cx="41" cy="29" r="3" fill="#DC2626" />
          <circle cx="46" cy="35" r="3" fill="#FACC15" />
          <circle cx="36" cy="35" r="2.6" fill="#FFFFFF" />
        </g>
      );
  }
}

export function AppLogo({logoKey, theme, size = 'lg', bare = false}: AppLogoProps) {
  if (bare) {
    return (
      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
        {renderLogoVector(logoKey)}
      </svg>
    );
  }

  const dimensions =
    size === 'lg'
      ? 'h-24 w-24 sm:h-28 sm:w-28'
      : size === 'md'
        ? 'h-16 w-16'
        : 'h-10 w-10';

  return (
    <div
      style={
        theme
          ? {
              backgroundColor: theme.logoBg,
              borderColor: theme.cardBorder,
            }
          : undefined
      }
      className={`flex items-center justify-center rounded-3xl border p-3 shadow-xs ${dimensions} ${
        !theme ? 'border-blue-100 bg-blue-50' : ''
      }`}
    >
      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
        {renderLogoVector(logoKey)}
      </svg>
    </div>
  );
}
