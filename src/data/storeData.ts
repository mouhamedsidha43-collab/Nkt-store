export type LogoKey =
  | 'restaurant'
  | 'cafe'
  | 'clothing'
  | 'perfume'
  | 'phones'
  | 'school'
  | 'kindergarten'
  | 'delivery'
  | 'taxi'
  | 'barber'
  | 'womenSalon'
  | 'doctor'
  | 'pharmacy'
  | 'fish'
  | 'vegetables'
  | 'sweets'
  | 'bakery'
  | 'bookstore'
  | 'furniture'
  | 'carwash'
  | 'travel'
  | 'hotel'
  | 'weddingHall'
  | 'photographer'
  | 'tutor'
  | 'carSales'
  | 'gold'
  | 'charity'
  | 'mosque'
  | 'kidsGame';

export type ScreenLayoutVariant = 'home' | 'catalog' | 'order' | 'info';

export interface AppTheme {
  primary: string;
  secondary: string;
  cardBg: string;
  cardBorder: string;
  logoBg: string;
  onPrimary: string;
}

export interface AppScreenCardItem {
  title: string;
  meta: string;
  badge: string;
}

export interface InsideAppScreen {
  variant: ScreenLayoutVariant;
  screenTitle: string;
  bannerTitle: string;
  bannerSubtitle: string;
  items: [AppScreenCardItem, AppScreenCardItem, AppScreenCardItem];
  ctaLabel: string;
}

export interface CustomerStoreApp {
  id: string;
  name: string;
  price: number;
  days: number;
  timeLabel: string;
  logoKey: LogoKey;
  theme: AppTheme;
  dedicatedPhoto?: string;
  screens: [InsideAppScreen, InsideAppScreen, InsideAppScreen, InsideAppScreen];
}

export const PUBLIC_STORE_URL =
  'https://ais-pre-szf7lq46pxgfbah4ik7szx-432645802265.europe-west3.run.app';

export const BANKILY_NUMBER = '38120095';

export type OrderStatus =
  | 'new'
  | 'contacted'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export const ORDER_STATUS_META: Record<
  OrderStatus,
  {label: string; customerStep: string; stepIndex: number; badgeClass: string}
> = {
  new: {
    label: 'طلب جديد',
    customerStep: 'تم استلام طلبك بنجاح وبانتظار المراجعة والتواصل',
    stepIndex: 0,
    badgeClass: 'border-blue-200 bg-blue-50 text-[#1644C4]',
  },
  contacted: {
    label: 'تم التواصل',
    customerStep: 'تم التواصل معك وتأكيد تفاصيل التطبيق والعربون',
    stepIndex: 1,
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  in_progress: {
    label: 'قيد التنفيذ',
    customerStep: 'فريقنا يعمل الآن على تصميم وبرمجة تطبيقك',
    stepIndex: 2,
    badgeClass: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  },
  completed: {
    label: 'مكتمل وجاهز',
    customerStep: 'تطبيقك مكتمل وجاهز للتسليم والتشغيل',
    stepIndex: 3,
    badgeClass: 'border-emerald-200 bg-emerald-50 text-[#047857]',
  },
  cancelled: {
    label: 'ملغى',
    customerStep: 'تم إلغاء هذا الطلب',
    stepIndex: -1,
    badgeClass: 'border-red-200 bg-red-50 text-red-700',
  },
};

export type PaymentMethod = 'whatsapp' | 'bankily' | 'sedad' | 'masrivi' | 'cash';

export const PAYMENT_METHOD_OPTIONS: Array<{
  id: PaymentMethod;
  label: string;
  hint: string;
  accountNumber?: string;
}> = [
  {
    id: 'whatsapp',
    label: 'الاتفاق والدفع عبر الواتساب',
    hint: `تواصل مباشر على الرقم ${BANKILY_NUMBER} للاتفاق على الدفع والتسليم`,
    accountNumber: BANKILY_NUMBER,
  },
];

export function getPaymentMethodLabel(method?: PaymentMethod): string {
  if (!method || method === 'whatsapp') {
    return 'الاتفاق والدفع عبر الواتساب';
  }
  const found = PAYMENT_METHOD_OPTIONS.find((opt) => opt.id === method);
  return found ? found.label : 'الاتفاق والدفع عبر الواتساب';
}

export type AppCategoryKey =
  | 'all'
  | 'food'
  | 'retail'
  | 'transport'
  | 'health_edu'
  | 'services';

export const APP_CATEGORY_TABS: Array<{key: AppCategoryKey; label: string}> = [
  {key: 'all', label: 'الكل'},
  {key: 'food', label: 'مطاعم وكافيهات'},
  {key: 'retail', label: 'متاجر ومبيعات'},
  {key: 'transport', label: 'نقل وتوصيل'},
  {key: 'health_edu', label: 'صحة وتعليم'},
  {key: 'services', label: 'خدمات ومناسبات'},
];

const APP_CATEGORY_BY_ID: Record<string, Exclude<AppCategoryKey, 'all'>> = {
  'app-1': 'food',
  'app-2': 'food',
  'app-14': 'food',
  'app-15': 'food',
  'app-16': 'food',
  'app-17': 'food',
  'app-3': 'retail',
  'app-4': 'retail',
  'app-5': 'retail',
  'app-18': 'retail',
  'app-19': 'retail',
  'app-26': 'retail',
  'app-27': 'retail',
  'app-8': 'transport',
  'app-9': 'transport',
  'app-20': 'transport',
  'app-21': 'transport',
  'app-6': 'health_edu',
  'app-7': 'health_edu',
  'app-12': 'health_edu',
  'app-13': 'health_edu',
  'app-25': 'health_edu',
  'app-30': 'health_edu',
  'app-10': 'services',
  'app-11': 'services',
  'app-22': 'services',
  'app-23': 'services',
  'app-24': 'services',
  'app-28': 'services',
  'app-29': 'services',
};

export function getAppCategory(appId: string): Exclude<AppCategoryKey, 'all'> {
  return APP_CATEGORY_BY_ID[appId] ?? 'services';
}

export const STORE_FAQS: Array<{question: string; answer: string}> = [
  {
    question: 'هل يتغير اسم التطبيق والشعار والألوان باسم محلي أو مشروعي؟',
    answer:
      'نعم بالتأكيد، نخصّص لك التطبيق بالكامل باسم محلك وشعارك وألوانك وأرقام تواصلك قبل التسليم.',
  },
  {
    question: 'هل يعمل التطبيق على هواتف الأندرويد والآيفون؟',
    answer:
      'نعم، تطبيقاتنا مصممة لتعمل بسلاسة على الهواتف الذكية بمختلف مقاساتها وبسرعة استجابة عالية.',
  },
  {
    question: 'كيف يتم الدفع وتأكيد الطلب؟',
    answer: `بعد إرسال الطلب تتواصل معنا مباشرة عبر الواتساب (${BANKILY_NUMBER}) للاتفاق على طريقة الدفع وتفاصيل تطبيقك والبدء في التنفيذ فوراً.`,
  },
  {
    question: 'كيف أتابع مراحل تنفيذ تطبيقي بعد الطلب؟',
    answer:
      'تحصل فور الطلب على رقم طلب خاص (مثل NKC-1024)، ويمكنك إدخاله في صفحة «تتبع طلبك» في أي وقت لمعرفة المرحلة الحالية لتنفيذ التطبيق.',
  },
];

export interface AppOverride {
  price?: number;
  days?: number;
  timeLabel?: string;
}

export function formatArabicDaysLabel(days: number): string {
  if (days === 1) return '1 يوم';
  if (days === 2) return 'يومان';
  if (days >= 3 && days <= 10) return `${days} أيام`;
  return `${days} يوم`;
}

export function applyAppOverrides(
  apps: CustomerStoreApp[],
  overrides?: Record<string, AppOverride>
): CustomerStoreApp[] {
  if (!overrides) return apps;
  return apps.map((app) => {
    const ov = overrides[app.id];
    if (!ov) return app;
    const price =
      typeof ov.price === 'number' && ov.price >= 0 ? ov.price : app.price;
    const days =
      typeof ov.days === 'number' && ov.days > 0 ? ov.days : app.days;
    const timeLabel = ov.timeLabel || formatArabicDaysLabel(days);
    return {
      ...app,
      price,
      days,
      timeLabel,
    };
  });
}

export interface PromoCampaign {
  id: string;
  title: string;
  subtitle: string;
  discountAmount: number;
  startedAt: string;
  expiresAt: string;
  enabled?: boolean;
}

export const DEFAULT_INDEPENDENCE_PROMO: PromoCampaign = {
  id: 'independence-day-10k',
  title: 'بمناسبة عيد الاستقلال الوطني',
  subtitle: 'خصم 10,000 أوقية على جميع التطبيقات لمدة 3 أيام فقط',
  discountAmount: 10000,
  startedAt: '2026-11-27T12:40:00.000Z',
  expiresAt: '2026-11-30T12:40:00.000Z',
  enabled: false,
};

export function isPromoActive(
  promo: PromoCampaign | null | undefined,
  nowMs: number = Date.now()
): boolean {
  if (!promo) return false;
  if (promo.enabled === false) return false;
  const start = new Date(promo.startedAt).getTime();
  const end = new Date(promo.expiresAt).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return false;
  return nowMs >= start && nowMs < end;
}

export function getEffectivePrice(
  originalPrice: number,
  promo: PromoCampaign | null | undefined,
  nowMs: number = Date.now()
): number {
  if (!isPromoActive(promo, nowMs)) return originalPrice;
  const off = promo?.discountAmount ?? 0;
  return Math.max(0, originalPrice - off);
}

export function formatRemainingPromoTime(
  expiresAt: string,
  nowMs: number = Date.now()
): string {
  const diff = Math.max(0, new Date(expiresAt).getTime() - nowMs);
  if (diff <= 0) return 'انتهى العرض';
  const totalMinutes = Math.floor(diff / 60000);
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutes = totalMinutes % 60;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days} ${days === 1 ? 'يوم' : days === 2 ? 'يومان' : 'أيام'}`);
  if (hours > 0) parts.push(`${hours} ساعة`);
  if (minutes > 0 || parts.length === 0) parts.push(`${minutes} دقيقة`);
  return parts.join(' و ');
}

export interface CustomQuoteResult {
  ideaId?: string;
  idea: string;
  matchedCategory: string;
  originalPrice: number;
  price: number;
  days: number;
  replyMessage: string;
}

export interface OrderDraft {
  appId: string;
  title: string;
  type: 'ready' | 'custom';
  originalPrice?: number;
  price: number;
  days: number;
  timeLabel: string;
  ideaId?: string;
  ideaText?: string;
}

export interface IdeaRecord {
  id: string;
  idea: string;
  matchedCategory: string;
  price: number;
  days: number;
  ordered: boolean;
  createdAt: string;
}

export interface CustomerUser {
  id: string;
  name: string;
  phone: string;
  createdAt: string;
}

export interface CustomerAuthResponse {
  role?: 'customer';
  redirectTo?: '/dashboard';
  token: string;
  user: CustomerUser;
}

export type UnifiedAuthResponse = {
  role: 'customer';
  redirectTo: '/dashboard';
  token: string;
  user: CustomerUser;
};

export type TrackedLookupResult =
  | {
      kind: 'admin';
      token: string;
    }
  | {
      kind: 'order';
      order: TrackedOrderResponse;
    };

export function cleanNameInput(raw: string): string {
  return raw
    .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '')
    .trim()
    .replace(/\s+/g, ' ');
}

export function normalizePhoneMauritania(raw: string): string | null {
  const ascii = raw
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '')
    .trim();
  if (!ascii) return null;
  const hadPlus = ascii.startsWith('+');
  let digits = ascii.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('00222') && digits.length >= 13) {
    digits = digits.slice(2);
  } else if (digits.startsWith('00') && digits.length >= 10) {
    digits = digits.slice(2);
  }
  if (digits.startsWith('222') && digits.length === 11) {
    return `+${digits}`;
  }
  if (digits.length === 8 && !hadPlus) {
    return `+222${digits}`;
  }
  if (digits.length >= 8 && digits.length <= 15) {
    return digits.length === 8 ? `+222${digits}` : `+${digits}`;
  }
  return null;
}

export interface RegisteredCustomerSummary {
  id: string;
  name: string;
  phone: string;
  createdAt: string;
  ordersCount: number;
}

export interface OrderRecord {
  id: string;
  userId?: string;
  appId: string;
  appTitle: string;
  type: 'ready' | 'custom';
  price: number;
  days: number;
  customerName: string;
  customerPhone: string;
  paymentMethod?: PaymentMethod;
  status?: OrderStatus;
  managerNote?: string;
  ideaId?: string;
  ideaText?: string;
  fullIdea?: string;
  customerJourney?: string;
  ownerDashboard?: string;
  paymentAndWorkflow?: string;
  screens?: string[];
  features?: string[];
  designIdentity?: string;
  editableOnly?: string;
  executionPrompt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface TrackedOrderResponse {
  id: string;
  appTitle: string;
  type: 'ready' | 'custom';
  price: number;
  days: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface StoreConfigResponse {
  promo: PromoCampaign & {active: boolean};
  appOverrides: Record<string, AppOverride>;
}

export interface AdminAppBlueprint {
  id: string;
  number: number;
  name: string;
  price: number;
  days: number;
  timeLabel: string;
  designIdentity: string;
  fullIdea: string;
  customerJourney: string;
  ownerDashboard: string;
  paymentAndWorkflow: string;
  screens: string[];
  features: string[];
  editableOnly: string;
  executionPrompt: string;
}

export interface DailyStatPoint {
  dateKey: string;
  label: string;
  visits: number;
  installs?: number;
  orders: number;
  ideas: number;
  revenue: number;
}

export interface RecentVisitRecord {
  id: string;
  createdAt: string;
}

export interface RecentInstallRecord {
  id: string;
  deviceId?: string;
  platform: string;
  deviceLabel?: string;
  browser?: string;
  method?: 'native_prompt' | 'browser_menu' | 'standalone_launch';
  screen?: string;
  ipMask?: string;
  customerName?: string;
  customerPhone?: string;
  launchCount?: number;
  lastActiveAt?: string;
  createdAt: string;
}

export interface InstallPlatformBreakdown {
  android: number;
  ios: number;
  desktop: number;
  other: number;
}

export interface SavedAdRecord {
  id: string;
  title: string;
  subtitle: string;
  durationLabel: string;
  formatLabel: string;
  badge: string;
  videoUrl: string;
  downloadUrl: string;
  interactiveUrl: string;
  favorite: boolean;
  archived: boolean;
  createdAt: string;
}

export interface BlockedIpItem {
  ip: string;
  reason: string;
  blockedAt: string;
  userAgent?: string;
}

export interface SecurityEventItem {
  id: string;
  ip: string;
  reason: string;
  kind: 'code_intrusion' | 'brute_force' | 'admin_probe';
  userAgent?: string;
  createdAt: string;
}

export interface AdminSecurityStatus {
  deviceLockEnabled: boolean;
  trustedDevicesCount: number;
  currentDeviceTrusted: boolean;
  blockedIps: BlockedIpItem[];
  securityEvents: SecurityEventItem[];
}

export interface AdminStatsResponse {
  visitsToday: number;
  totalVisits?: number;
  recentVisits?: RecentVisitRecord[];
  installsToday?: number;
  totalInstalls?: number;
  recentInstalls?: RecentInstallRecord[];
  installBreakdown?: InstallPlatformBreakdown;
  savedAds?: SavedAdRecord[];
  ordersToday: number;
  ordersThisMonth: number;
  dailyStats?: DailyStatPoint[];
  orders: OrderRecord[];
  ideas: IdeaRecord[];
  users?: RegisteredCustomerSummary[];
  blueprints: AdminAppBlueprint[];
  promo?: PromoCampaign & {active: boolean};
  appOverrides?: Record<string, AppOverride>;
  security?: AdminSecurityStatus;
}

const DEDICATED_PHOTOS: Partial<Record<LogoKey, string>> = {
  restaurant: '/src/assets/images/app_restaurant_showcase_1795715578305.jpg',
  cafe: '/src/assets/images/app_cafe_bakery_showcase_1795780943220.jpg',
  clothing: '/src/assets/images/app_store_showcase_1795715578934.jpg',
  perfume: '/src/assets/images/app_jewelry_showcase_1795780941765.jpg',
  school: '/src/assets/images/app_school_showcase_1795715579350.jpg',
  delivery: '/src/assets/images/app_delivery_showcase_1795716582334.jpg',
  barber: '/src/assets/images/app_salon_beauty_showcase_1795780942139.jpg',
  womenSalon: '/src/assets/images/app_salon_beauty_showcase_1795780942139.jpg',
  doctor: '/src/assets/images/app_doctor_showcase_1795716582574.jpg',
  travel: '/src/assets/images/app_travel_showcase_1795716583217.jpg',
  hotel: '/src/assets/images/app_realestate_showcase_1795716582231.jpg',
  carSales: '/src/assets/images/app_auto_showcase_1795716582406.jpg',
  gold: '/src/assets/images/app_jewelry_showcase_1795780941765.jpg',
  mosque: '/src/assets/images/app_community_showcase_1795780944245.jpg',
  charity: '/src/assets/images/app_community_showcase_1795780944245.jpg',
};

interface AppSeed {
  id: string;
  name: string;
  price: number;
  days: number;
  timeLabel: string;
  logoKey: LogoKey;
  theme: AppTheme;
  banner: string;
  subtitle: string;
  catalogTitle: string;
  items: [
    AppScreenCardItem,
    AppScreenCardItem,
    AppScreenCardItem,
    AppScreenCardItem,
    AppScreenCardItem,
    AppScreenCardItem,
  ];
  orderTitle: string;
  orderFields: [AppScreenCardItem, AppScreenCardItem, AppScreenCardItem];
  infoTitle: string;
  infoFields: [AppScreenCardItem, AppScreenCardItem, AppScreenCardItem];
  ctaCatalog: string;
  ctaOrder: string;
}

const APP_SEEDS: AppSeed[] = [
  {
    id: 'app-1',
    name: 'مطعم',
    price: 80000,
    days: 9,
    timeLabel: '9 أيام',
    logoKey: 'restaurant',
    theme: {
      primary: '#DC2626',
      secondary: '#EA580C',
      cardBg: '#FFF7ED',
      cardBorder: '#FED7AA',
      logoBg: '#FEE2E2',
      onPrimary: '#FFFFFF',
    },
    banner: 'أشهى الوجبات الساخنة',
    subtitle: 'منيو المطعم · طلبات الطاولات والتوصيل',
    catalogTitle: 'قائمة الطعام والمشروبات',
    items: [
      {title: 'مشاوي مشكلة فاخرة', meta: 'لحم ودجاج مع الأرز', badge: '2500'},
      {title: 'بيتزا مارغريتا إيطالية', meta: 'عجينة طازجة بالجبن', badge: '1800'},
      {title: 'برغر دجاج مقرمش', meta: 'مع البطاطس والمشروب', badge: '1200'},
      {title: 'طاجن سمك مطبوخ', meta: 'بهارات تقليدية خاصة', badge: '2200'},
      {title: 'سلطة طازجة متنوعة', meta: 'خضار يومية طازجة', badge: '800'},
      {title: 'عصير مانجو طبيعي', meta: 'محضر عند الطلب', badge: '500'},
    ],
    orderTitle: 'سلة طلب الوجبة',
    orderFields: [
      {title: 'الوجبة المختارة', meta: 'مشاوي مشكلة فاخرة × 2', badge: 'جاهز'},
      {title: 'طريقة الاستلام', meta: 'توصيل لباب المنزل', badge: '25 د'},
      {title: 'الإجمالي', meta: 'شامل التغليف الحراري', badge: '5000'},
    ],
    infoTitle: 'عنوان المطعم وأوقات العمل',
    infoFields: [
      {title: 'الموقع', meta: 'تفرغ زينة - نواكشوط', badge: 'مفتوح'},
      {title: 'ساعات العمل', meta: '11:00 صباحا - 12:00 ليلا', badge: 'يوميا'},
      {title: 'الطلب السريع', meta: 'استقبال مباشر عبر الواتساب', badge: 'متاح'},
    ],
    ctaCatalog: 'تصفح المنيو',
    ctaOrder: 'أرسل طلب الطعام',
  },
  {
    id: 'app-2',
    name: 'كافيه',
    price: 60000,
    days: 8,
    timeLabel: '8 أيام',
    logoKey: 'cafe',
    theme: {
      primary: '#6B3F21',
      secondary: '#D6B898',
      cardBg: '#FDF8F2',
      cardBorder: '#E7D3BC',
      logoBg: '#F5E6D3',
      onPrimary: '#FFFFFF',
    },
    banner: 'قهوة مختصة كل صباح',
    subtitle: 'مشروبات ساخنة وباردة · حلويات يومية',
    catalogTitle: 'منيو القهوة والحلويات',
    items: [
      {title: 'كابتشينو محمص طازج', meta: 'حليب مبخر برغوة ناعمة', badge: '600'},
      {title: 'سبانش لاتيه مثلج', meta: 'قهوة باردة مع الكراميل', badge: '750'},
      {title: 'شاي بالنعناع المغربي', meta: 'تحضير تقليدي هادئ', badge: '400'},
      {title: 'كرواسون بالزبدة', meta: 'مخبوز صباحا', badge: '450'},
      {title: 'تشيز كيك التوت', meta: 'قطعة طازجة باردة', badge: '900'},
      {title: 'موهيتو ليمون ونعناع', meta: 'منعش طوال اليوم', badge: '650'},
    ],
    orderTitle: 'طلب كوبك الآن',
    orderFields: [
      {title: 'المشروب', meta: 'سبانش لاتيه مثلج - وسط', badge: 'بارد'},
      {title: 'الحلوى المضافة', meta: 'كرواسون بالزبدة', badge: 'طازج'},
      {title: 'وقت التجهيز', meta: 'جاهز للاستلام خلال', badge: '10 د'},
    ],
    infoTitle: 'فرع الكافيه والجلسات',
    infoFields: [
      {title: 'الجلسات', meta: 'صالة هادئة + جلسات خارجية', badge: 'مكيف'},
      {title: 'ساعات الفتح', meta: '07:00 صباحا - 11:30 مساء', badge: 'مفتوح'},
      {title: 'الإنترنت', meta: 'واي فاي مجاني للضيوف', badge: 'سريع'},
    ],
    ctaCatalog: 'قائمة القهوة',
    ctaOrder: 'تأكيد طلب القهوة',
  },
  {
    id: 'app-3',
    name: 'بيع ملابس',
    price: 50000,
    days: 7,
    timeLabel: '7 أيام',
    logoKey: 'clothing',
    theme: {
      primary: '#DB2777',
      secondary: '#F9A8D4',
      cardBg: '#FDF2F8',
      cardBorder: '#FBCFE8',
      logoBg: '#FFFFFF',
      onPrimary: '#FFFFFF',
    },
    banner: 'تشكيلة الأزياء الجديدة',
    subtitle: 'ملابس رجالية ونسائية بأحدث القصات',
    catalogTitle: 'الأقسام والموديلات',
    items: [
      {title: 'قميص قطني كلاسيك', meta: 'أزرق سماوي وأبيض', badge: '3500'},
      {title: 'ثوب تقليدي مطرز', meta: 'قماش فاخر مريح', badge: '8500'},
      {title: 'جاكيت كاجوال خفيف', meta: 'مقاسات S - M - L - XL', badge: '6000'},
      {title: 'فستان سهرة أنيق', meta: 'تصميم حصري للمناسبات', badge: '12000'},
      {title: 'بنطلون جينز عصري', meta: 'خامة عالية الجودة', badge: '4200'},
      {title: 'حذاء رياضي مريح', meta: 'جميع المقاسات متوفرة', badge: '5500'},
    ],
    orderTitle: 'اختيار المقاس والطلب',
    orderFields: [
      {title: 'القطعة', meta: 'قميص قطني كلاسيك', badge: 'متوفر'},
      {title: 'المقاس واللون', meta: 'مقاس L · أبيض ناصع', badge: 'L'},
      {title: 'التوصيل', meta: 'دفع عند الاستلام', badge: 'نواكشوط'},
    ],
    infoTitle: 'دليل المقاسات والمتجر',
    infoFields: [
      {title: 'الاستبدال', meta: 'تبديل المقاس خلال 48 ساعة', badge: 'مضمون'},
      {title: 'المعرض', meta: 'كابيتال - وسط المدينة', badge: 'مفتوح'},
      {title: 'طلب بالواتساب', meta: 'تأكيد فوري للقطعة', badge: 'مباشر'},
    ],
    ctaCatalog: 'عرض الملابس',
    ctaOrder: 'اطلب القطعة الآن',
  },
  {
    id: 'app-4',
    name: 'بيع عطور',
    price: 50000,
    days: 7,
    timeLabel: '7 أيام',
    logoKey: 'perfume',
    theme: {
      primary: '#18181B',
      secondary: '#D4AF37',
      cardBg: '#FEFCE8',
      cardBorder: '#E5C158',
      logoBg: '#18181B',
      onPrimary: '#FDE68A',
    },
    banner: 'أرقى العطور والبخور',
    subtitle: 'عطور فرنسية وشرقية ثابتة ومضمونة',
    catalogTitle: 'تشكيلة العطور الفاخرة',
    items: [
      {title: 'عطر عود ملكي 100 مل', meta: 'ثبات عالي للمناسبات', badge: '7500'},
      {title: 'عطر مسك أبيض صافي', meta: 'رائحة ناعمة يومية', badge: '4000'},
      {title: 'مجموعة بخور فاخر', meta: 'علبة هدايا فخمة', badge: '5500'},
      {title: 'عطر زهور فرنسي', meta: 'زجاجة نسائية أنيقة', badge: '6800'},
      {title: 'معطر سيارات ومنازل', meta: 'روائح منعشة متنوعة', badge: '2000'},
      {title: 'باقة عطرين هدية', meta: 'تغليف فاخر مجاني', badge: '11000'},
    ],
    orderTitle: 'تجهيز طلب العطر',
    orderFields: [
      {title: 'المنتج', meta: 'عطر عود ملكي 100 مل', badge: 'أصلي'},
      {title: 'التغليف', meta: 'صندوق هدايا أنيق', badge: 'مجاني'},
      {title: 'الشحن', meta: 'توصيل في نفس اليوم', badge: 'سريع'},
    ],
    infoTitle: 'بيانات محل العطور',
    infoFields: [
      {title: 'الأصالة', meta: 'ثبات وجودة مضمونة', badge: '100%'},
      {title: 'العنوان', meta: 'تفرغ زينة - شارع الرئيسي', badge: 'مفتوح'},
      {title: 'خدمة الهدايا', meta: 'كتابة إهداء خاص', badge: 'متاح'},
    ],
    ctaCatalog: 'استعرض العطور',
    ctaOrder: 'اطلب العطر الآن',
  },
  {
    id: 'app-5',
    name: 'بيع تلفونات',
    price: 55000,
    days: 7,
    timeLabel: '7 أيام',
    logoKey: 'phones',
    theme: {
      primary: '#1D4ED8',
      secondary: '#64748B',
      cardBg: '#F1F5F9',
      cardBorder: '#CBD5E1',
      logoBg: '#EFF6FF',
      onPrimary: '#FFFFFF',
    },
    banner: 'أحدث الهواتف الأصلية',
    subtitle: 'هواتف جديدة · إكسسوارات وضمان معتمد',
    catalogTitle: 'الهواتف والإكسسوارات',
    items: [
      {title: 'هاتف ذكي 256 جيجا', meta: 'شاشة عالية الدقة · كاميرا احترافية', badge: '38000'},
      {title: 'هاتف بطارية عملاقة', meta: 'شحن سريع · شريحتين', badge: '19500'},
      {title: 'سماعات لاسلكية', meta: 'عزل ضوضاء ووضوح صوت', badge: '4500'},
      {title: 'شاحن سريع أصلي 35W', meta: 'ضمان لمدة 6 أشهر', badge: '1800'},
      {title: 'ساعة ذكية رياضية', meta: 'ربط مباشر بالهاتف', badge: '5200'},
      {title: 'حماية شاشة وكفر', meta: 'مقاوم للصدمات', badge: '900'},
    ],
    orderTitle: 'حجز وشراء الهاتف',
    orderFields: [
      {title: 'الجهاز المختار', meta: 'هاتف ذكي 256 جيجا أزرق', badge: 'جديد'},
      {title: 'الضمان', meta: 'فاتورة وضمان محل رسمي', badge: 'سنة'},
      {title: 'التسليم', meta: 'فحص الجهاز عند الاستلام', badge: 'فوري'},
    ],
    infoTitle: 'معرض الهواتف والضمان',
    infoFields: [
      {title: 'الموقع', meta: 'سوق الهواتف - نواكشوط', badge: 'مفتوح'},
      {title: 'الصيانة', meta: 'قسم خاص للبرمجة والقطع', badge: 'متاح'},
      {title: 'التواصل', meta: 'رد مباشر عبر الواتساب', badge: 'سريع'},
    ],
    ctaCatalog: 'شاهد الهواتف',
    ctaOrder: 'احجز الجهاز',
  },
  {
    id: 'app-6',
    name: 'مدرسة',
    price: 130000,
    days: 14,
    timeLabel: '14 يوم',
    logoKey: 'school',
    theme: {
      primary: '#1E3A8A',
      secondary: '#FACC15',
      cardBg: '#EFF6FF',
      cardBorder: '#BFDBFE',
      logoBg: '#1E3A8A',
      onPrimary: '#FFFFFF',
    },
    banner: 'بوابة المدرسة الذكية',
    subtitle: 'متابعة التلاميذ · النتائج والإعلانات',
    catalogTitle: 'أقسام البوابة المدرسية',
    items: [
      {title: 'نتائج الفصول والاختبارات', meta: 'كشف نقاط محدث فوريا', badge: 'متاح'},
      {title: 'لوحة إعلانات الإدارة', meta: 'مواعيد العطل والاجتماعات', badge: 'جديد'},
      {title: 'دليل الأساتذة والمواد', meta: 'جداول الحصص الأسبوعية', badge: 'منظم'},
      {title: 'متابعة الحضور اليومي', meta: 'تنبيه فوري لولي الأمر', badge: 'مباشر'},
      {title: 'ملف التسجيل الجديد', meta: 'رفع الوثائق إلكترونيا', badge: 'مفتوح'},
      {title: 'الأقساط والرسوم', meta: 'متابعة الدفعات الشهرية', badge: 'واضح'},
    ],
    orderTitle: 'استمارة تسجيل تلميذ',
    orderFields: [
      {title: 'المستوى الدراسي', meta: 'التعليم الأساسي / الثانوي', badge: '2026'},
      {title: 'الوثائق المطلوبة', meta: 'صورة وشهادة ميلاد', badge: 'مرفق'},
      {title: 'القبول', meta: 'رد الإدارة خلال 24 ساعة', badge: 'سريع'},
    ],
    infoTitle: 'إدارة المدرسة والتواصل',
    infoFields: [
      {title: 'ساعات الدوام', meta: '08:00 صباحا - 02:00 ظهرا', badge: 'الأحد-الخميس'},
      {title: 'النقل المدرسي', meta: 'حافلات تغطي أحياء المدينة', badge: 'متوفر'},
      {title: 'مكتب التسجيل', meta: 'استقبال أولياء الأمور', badge: 'مفتوح'},
    ],
    ctaCatalog: 'خدمات المدرسة',
    ctaOrder: 'تقديم طلب تسجيل',
  },
  {
    id: 'app-7',
    name: 'روضة',
    price: 95000,
    days: 11,
    timeLabel: '11 يوم',
    logoKey: 'kindergarten',
    theme: {
      primary: '#16A34A',
      secondary: '#FACC15',
      cardBg: '#F0FDF4',
      cardBorder: '#BBF7D0',
      logoBg: '#FEF9C3',
      onPrimary: '#FFFFFF',
    },
    banner: 'عالم الطفولة والتعليم الآمن',
    subtitle: 'متابعة يومية للأطفال وطمأنة للأهالي',
    catalogTitle: 'برامج وأنشطة الروضة',
    items: [
      {title: 'تعليم الحروف والأرقام', meta: 'أساليب تفاعلية محببة', badge: 'تمهيدي'},
      {title: 'تحفيظ قصار السور', meta: 'حلقات صباحية يومية', badge: 'يومي'},
      {title: 'أنشطة الرسم والأشغال', meta: 'تنمية مهارات الطفل', badge: 'إبداع'},
      {title: 'تقارير اليوم للأم', meta: 'ملاحظات الأكل والنوم', badge: 'مباشر'},
      {title: 'رحلات ترفيهية آمنة', meta: 'بإشراف المربيات', badge: 'شهريا'},
      {title: 'النقل والمرافقة', meta: 'من البيت إلى الروضة', badge: 'آمن'},
    ],
    orderTitle: 'تسجيل طفل بالروضة',
    orderFields: [
      {title: 'الفئة العمرية', meta: 'من 3 إلى 5 سنوات', badge: 'مناسب'},
      {title: 'الفترة', meta: 'صباحية / كاملة', badge: 'مرن'},
      {title: 'التواصل', meta: 'رسالة تأكيد لولي الأمر', badge: 'فوري'},
    ],
    infoTitle: 'بيانات الروضة والموقع',
    infoFields: [
      {title: 'الإشراف', meta: 'مربيات متخصصات في الطفولة', badge: 'معتمد'},
      {title: 'المقر', meta: 'بيئة آمنة ومكيفة بالكامل', badge: 'نواكشوط'},
      {title: 'زيارة تعارف', meta: 'مفتوحة للأمهات يوميا', badge: 'مرحبا'},
    ],
    ctaCatalog: 'برامج الروضة',
    ctaOrder: 'سجل طفلك الآن',
  },
  {
    id: 'app-8',
    name: 'توصيل',
    price: 150000,
    days: 14,
    timeLabel: '14 يوم',
    logoKey: 'delivery',
    theme: {
      primary: '#EA580C',
      secondary: '#FFFFFF',
      cardBg: '#FFF7ED',
      cardBorder: '#FED7AA',
      logoBg: '#FFFFFF',
      onPrimary: '#FFFFFF',
    },
    banner: 'توصيل سريع لكل الأحياء',
    subtitle: 'توصيل الطرود والمشتريات داخل نواكشوط',
    catalogTitle: 'خدمات التوصيل المتاحة',
    items: [
      {title: 'توصيل طلبات المتاجر', meta: 'استلام وتسليم في نفس الساعة', badge: 'فوري'},
      {title: 'نقل طرود ومستندات', meta: 'تغليف وتسليم آمن باليد', badge: 'مضمون'},
      {title: 'توصيل وجبات ساخنة', meta: 'صناديق تحفظ الحرارة', badge: 'سريع'},
      {title: 'تحصيل الدفع عند الاستلام', meta: 'تسوية يومية للتاجر', badge: 'موثوق'},
      {title: 'تغطية كل المقاطعات', meta: 'تفرغ زينة، لكصر، عرفات، دار النعيم', badge: 'شامل'},
      {title: 'تتبع مسار المندوب', meta: 'تحديث مباشر لحالة الطلب', badge: 'مباشر'},
    ],
    orderTitle: 'اطلب مندوب توصيل',
    orderFields: [
      {title: 'نقطة الاستلام', meta: 'تحديد الحي ورقم الهاتف', badge: 'استلام'},
      {title: 'نقطة التسليم', meta: 'عنوان الزبون المستلم', badge: 'تسليم'},
      {title: 'المدة المتوقعة', meta: 'خلال 30 - 45 دقيقة', badge: 'سريع'},
    ],
    infoTitle: 'مناطق التغطية والتسعير',
    infoFields: [
      {title: 'داخل المقاطعة', meta: 'تسعيرة ثابتة ومناسبة', badge: 'اقتصادي'},
      {title: 'بين المقاطعات', meta: 'أسطول دراجات وسيارات', badge: 'جاهز'},
      {title: 'الدعم', meta: 'متابعة مستمرة طوال اليوم', badge: '24/7'},
    ],
    ctaCatalog: 'خدمات التوصيل',
    ctaOrder: 'اطلب توصيل الآن',
  },
  {
    id: 'app-9',
    name: 'تاكسي',
    price: 140000,
    days: 14,
    timeLabel: '14 يوم',
    logoKey: 'taxi',
    theme: {
      primary: '#18181B',
      secondary: '#FACC15',
      cardBg: '#FEFCE8',
      cardBorder: '#FDE047',
      logoBg: '#FEF08A',
      onPrimary: '#FACC15',
    },
    banner: 'مشوارك بضغطة زر',
    subtitle: 'سيارات مريحة وأسعار واضحة في نواكشوط',
    catalogTitle: 'خيارات الرحلات',
    items: [
      {title: 'رحلة اقتصادية سريعة', meta: 'مناسبة للمشاوير اليومية', badge: 'متاح'},
      {title: 'سيارة مكيفة مريحة', meta: 'للعائلات ورجال الأعمال', badge: 'مكيف'},
      {title: 'توصيل المطار ذهابا وإيابا', meta: 'التزام تام بالمواعيد', badge: 'مسبق'},
      {title: 'مشوار بالساعة', meta: 'انتظار وتنقلات متعددة', badge: 'مرن'},
      {title: 'توصيل موظفين وطلاب', meta: 'اشتراك شهري مخفض', badge: 'شهري'},
      {title: 'مشاركة موقع الانطلاق', meta: 'وصول السائق لأقرب نقطة', badge: 'دقيق'},
    ],
    orderTitle: 'تأكيد طلب التاكسي',
    orderFields: [
      {title: 'موقع الانطلاق', meta: 'تفرغ زينة - شارع السفارات', badge: 'محدد'},
      {title: 'الوجهة', meta: 'وسط المدينة - كابيتال', badge: 'مباشر'},
      {title: 'وصول السائق', meta: 'أقرب سيارة متاحة خلال 5 د', badge: 'قريب'},
    ],
    infoTitle: 'معايير الأمان والخدمة',
    infoFields: [
      {title: 'السائقون', meta: 'سائقون معروفون ومعتمدون', badge: 'موثوق'},
      {title: 'التسعيرة', meta: 'واضحة قبل انطلاق الرحلة', badge: 'ثابتة'},
      {title: 'العمل', meta: 'متاح صباحا ومساء', badge: 'طوال اليوم'},
    ],
    ctaCatalog: 'اختر نوع السيارة',
    ctaOrder: 'اطلب سيارة الآن',
  },
  {
    id: 'app-10',
    name: 'صالون حلاقة',
    price: 60000,
    days: 8,
    timeLabel: '8 أيام',
    logoKey: 'barber',
    theme: {
      primary: '#18181B',
      secondary: '#D4AF37',
      cardBg: '#F8FAFC',
      cardBorder: '#D4AF37',
      logoBg: '#18181B',
      onPrimary: '#FDE68A',
    },
    banner: 'أناقة واهتمام بدون انتظار',
    subtitle: 'حجز موعد الحلاقة واختيار الباقة',
    catalogTitle: 'خدمات الحلاقة والعناية',
    items: [
      {title: 'قص شعر عصري وكلاسيك', meta: 'تحديد دقيق ومرتب', badge: '1000'},
      {title: 'تهذيب وتحديد اللحية', meta: 'بالمنشفة الساخنة', badge: '600'},
      {title: 'باقة العناية بالبشرة', meta: 'تنظيف بخار وماسكات', badge: '1500'},
      {title: 'حلاقة أطفال', meta: 'تعامل هادئ ولطيف', badge: '700'},
      {title: 'باقة العريس الكاملة', meta: 'تجهيز شامل للمناسبات', badge: '4500'},
      {title: 'حجز وقت مفضل', meta: 'اختر الحلاق والساعة', badge: 'فوري'},
    ],
    orderTitle: 'حجز موعد بالصالون',
    orderFields: [
      {title: 'الخدمة', meta: 'قص شعر + تهذيب لحية', badge: 'باقة'},
      {title: 'الوقت المختار', meta: 'اليوم الساعة 05:30 مساء', badge: 'متاح'},
      {title: 'التأكيد', meta: 'حفظ دورك بدون انتظار', badge: 'مؤكد'},
    ],
    infoTitle: 'معلومات صالون الحلاقة',
    infoFields: [
      {title: 'التعقيم', meta: 'أدوات معقمة لكل زبون', badge: '100%'},
      {title: 'الموقع', meta: 'لكصر - نواكشوط', badge: 'مفتوح'},
      {title: 'العمل', meta: '10 صباحا - 11 مساء', badge: 'يوميا'},
    ],
    ctaCatalog: 'عرض الخدمات',
    ctaOrder: 'احجز دورك الآن',
  },
  {
    id: 'app-11',
    name: 'صالون نسائي',
    price: 65000,
    days: 8,
    timeLabel: '8 أيام',
    logoKey: 'womenSalon',
    theme: {
      primary: '#9333EA',
      secondary: '#EC4899',
      cardBg: '#FDF2F8',
      cardBorder: '#E9D5FF',
      logoBg: '#FCE7F3',
      onPrimary: '#FFFFFF',
    },
    banner: 'جمالك وعنايتك في خصوصية',
    subtitle: 'حجز مواعيد التجميل وباقات العرائس',
    catalogTitle: 'قسم التجميل والعناية',
    items: [
      {title: 'تصفيف وسشوار الشعر', meta: 'تسريحات مناسبات ويومية', badge: '2500'},
      {title: 'عناية وتنظيف البشرة', meta: 'مستحضرات طبيعية آمنة', badge: '3500'},
      {title: 'حناء تقليدية وعصرية', meta: 'نقوش دقيقة ومميزة', badge: '2000'},
      {title: 'مكياج حفلات وأفراح', meta: 'إطلالة ناعمة وثابتة', badge: '6000'},
      {title: 'باقة العروس المتكاملة', meta: 'عناية شاملة قبل الزفاف', badge: '18000'},
      {title: 'العناية بالأظافر واليدين', meta: 'أدوات خاصة ومعقمة', badge: '1800'},
    ],
    orderTitle: 'حجز جلسة التجميل',
    orderFields: [
      {title: 'الباقة المختارة', meta: 'تصفيف شعر + مكياج ناعم', badge: 'محجوز'},
      {title: 'الموعد', meta: 'الجمعة الساعة 04:00 عصرا', badge: 'متاح'},
      {title: 'الخدمة', meta: 'في الصالون أو بالمنزل', badge: 'اختياري'},
    ],
    infoTitle: 'سياسة الخصوصية والموقع',
    infoFields: [
      {title: 'الخصوصية', meta: 'طاقم نسائي متكامل 100%', badge: 'خاص'},
      {title: 'الموقع', meta: 'تفرغ زينة - حي هادئ', badge: 'مفتوح'},
      {title: 'الحجز المسبق', meta: 'تأكيد فوري عبر الواتساب', badge: 'سريع'},
    ],
    ctaCatalog: 'باقات التجميل',
    ctaOrder: 'احجزي موعدك الآن',
  },
  {
    id: 'app-12',
    name: 'طبيب',
    price: 120000,
    days: 12,
    timeLabel: '12 يوم',
    logoKey: 'doctor',
    theme: {
      primary: '#0284C7',
      secondary: '#FFFFFF',
      cardBg: '#F0F9FF',
      cardBorder: '#BAE6FD',
      logoBg: '#E0F2FE',
      onPrimary: '#FFFFFF',
    },
    banner: 'رعاية طبية وحجز سهل',
    subtitle: 'تنظيم مواعيد العيادة ومتابعة المرضى',
    catalogTitle: 'الخدمات الطبية بالعيادة',
    items: [
      {title: 'كشف واستشارة طبية', meta: 'فحص شامل وتشخيص دقيق', badge: 'عيادة'},
      {title: 'متابعة الحالات المزمنة', meta: 'تنظيم ملف المريض الطبي', badge: 'دوري'},
      {title: 'قراءة التحاليل والفحوصات', meta: 'مراجعة النتائج وإرشادات العلاج', badge: 'سريع'},
      {title: 'حجز موعد مسبق', meta: 'تقليل وقت الانتظار بالعيادة', badge: 'منظم'},
      {title: 'الاستشارة الهاتفية', meta: 'للحالات العاجلة والمتابعة', badge: 'متاح'},
      {title: 'تذكير بموعد الزيارة', meta: 'إشعار قبل الموعد بساعات', badge: 'تلقائي'},
    ],
    orderTitle: 'حجز موعد مع الطبيب',
    orderFields: [
      {title: 'نوع الزيارة', meta: 'كشف عام / مراجعة', badge: 'أولي'},
      {title: 'اليوم والساعة', meta: 'غدا الساعة 10:30 صباحا', badge: 'متاح'},
      {title: 'رقم الدور', meta: 'يتم إرساله تلقائيا للمريض', badge: 'مؤكد'},
    ],
    infoTitle: 'عنوان العيادة وأوقات الدوام',
    infoFields: [
      {title: 'الفترة الصباحية', meta: '09:00 صباحا - 02:00 ظهرا', badge: 'مفتوح'},
      {title: 'الفترة المسائية', meta: '05:00 مساء - 09:00 ليلا', badge: 'مفتوح'},
      {title: 'العنوان', meta: 'قرب المستشفى الوطني - نواكشوط', badge: 'واضح'},
    ],
    ctaCatalog: 'التخصصات والخدمات',
    ctaOrder: 'احجز موعدا بالعيادة',
  },
  {
    id: 'app-13',
    name: 'صيدلية',
    price: 110000,
    days: 12,
    timeLabel: '12 يوم',
    logoKey: 'pharmacy',
    theme: {
      primary: '#16A34A',
      secondary: '#FFFFFF',
      cardBg: '#F0FDF4',
      cardBorder: '#BBF7D0',
      logoBg: '#DCFCE7',
      onPrimary: '#FFFFFF',
    },
    banner: 'دواؤك متوفر ومضمون',
    subtitle: 'البحث عن الأدوية وإرسال الوصفة الطبية',
    catalogTitle: 'أقسام الصيدلية',
    items: [
      {title: 'أدوية بوصفة طبية', meta: 'إرسال صورة الوصفة للفحص', badge: 'متوفر'},
      {title: 'فيتامينات ومكملات', meta: 'مقويات عامة ومناعة', badge: 'أصلي'},
      {title: 'عناية بالأم والطفل', meta: 'حليب أطفال ومستلزمات طبية', badge: 'متنوع'},
      {title: 'أجهزة قياس الضغط والسكر', meta: 'أجهزة منزلية دقيقة', badge: 'مضمون'},
      {title: 'مستحضرات طبية للبشرة', meta: 'واقي شمس وكريمات طبية', badge: 'معتمد'},
      {title: 'توصيل الأدوية للمنزل', meta: 'حفظ مبرد وسريع', badge: 'سريع'},
    ],
    orderTitle: 'طلب دواء بالوصفة',
    orderFields: [
      {title: 'الوصفة الطبية', meta: 'صورة واضحة لوصفة الطبيب', badge: 'جاهز'},
      {title: 'الاستشارة الصيدلانية', meta: 'توضيح الجرعة وأوقات الاستخدام', badge: 'مشمول'},
      {title: 'الاستلام', meta: 'توصيل أو تجهيز مسبق بالصيدلية', badge: 'مرن'},
    ],
    infoTitle: 'الصيدلية والمناوبة الليلية',
    infoFields: [
      {title: 'ساعات العمل', meta: 'خدمة متواصلة حتى منتصف الليل', badge: 'مفتوح'},
      {title: 'التحقق من التوفر', meta: 'رد فوري حول توفر الدواء', badge: 'سريع'},
      {title: 'الموقع', meta: 'شارع جمال عبد الناصر - نواكشوط', badge: 'قريب'},
    ],
    ctaCatalog: 'تصفح الأقسام',
    ctaOrder: 'أرسل الوصفة الآن',
  },
  {
    id: 'app-14',
    name: 'بيع سمك',
    price: 55000,
    days: 7,
    timeLabel: '7 أيام',
    logoKey: 'fish',
    theme: {
      primary: '#0369A1',
      secondary: '#FFFFFF',
      cardBg: '#ECFEFF',
      cardBorder: '#A5F3FC',
      logoBg: '#E0F2FE',
      onPrimary: '#FFFFFF',
    },
    banner: 'سمك نواكشوط الطازج يوميا',
    subtitle: 'تنظيف وتغليف وتوصيل مباشرة من الشاطئ',
    catalogTitle: 'أسماك وفواكه البحر اليومية',
    items: [
      {title: 'سمك شيرو طازج (بالكيلو)', meta: 'صيد اليوم منظف وجاهز', badge: '1800'},
      {title: 'سمك كربينو فاخر', meta: 'مقطع شرائح أو كامل', badge: '2200'},
      {title: 'جمبري (كروفيت) طازج', meta: 'حجم كبير ونظيف', badge: '3500'},
      {title: 'سمك تيو للشواء والفرن', meta: 'مغلف بعناية ومبرد', badge: '1600'},
      {title: 'حبار (كلامار) مقطع', meta: 'جاهز للطبخ مباشرة', badge: '2800'},
      {title: 'صندوق عائلي مشكل 4 كيلو', meta: 'تشكيلة يومية منوعة', badge: '7000'},
    ],
    orderTitle: 'طلب وتجهيز السمك',
    orderFields: [
      {title: 'الكمية والنوع', meta: '2 كيلو سمك شيرو طازج', badge: 'طازج'},
      {title: 'طريقة التجهيز', meta: 'تنظيف وتقطيع حسب الطلب', badge: 'مجاني'},
      {title: 'التوصيل', meta: 'في حافظات مبردة نظيفة', badge: 'سريع'},
    ],
    infoTitle: 'جودة الصيد والتبريد',
    infoFields: [
      {title: 'مصدر السمك', meta: 'صيد يومي مباشر من نواكشوط', badge: 'طازج'},
      {title: 'النظافة', meta: 'غسل وتغليف صحي محكم', badge: 'مضمون'},
      {title: 'أوقات التوصيل', meta: 'من 09 صباحا حتى 06 مساء', badge: 'يوميا'},
    ],
    ctaCatalog: 'أسعار السمك اليوم',
    ctaOrder: 'اطلب سمك طازج',
  },
  {
    id: 'app-15',
    name: 'بيع خضرة',
    price: 55000,
    days: 7,
    timeLabel: '7 أيام',
    logoKey: 'vegetables',
    theme: {
      primary: '#16A34A',
      secondary: '#EA580C',
      cardBg: '#F0FDF4',
      cardBorder: '#BBF7D0',
      logoBg: '#DCFCE7',
      onPrimary: '#FFFFFF',
    },
    banner: 'خضار وفواكه طازجة يوميا',
    subtitle: 'اختيارات المطبخ اليومية بالكيلو والصندوق',
    catalogTitle: 'الخضار والفواكه الطازجة',
    items: [
      {title: 'طماطم طازجة (كيلو)', meta: 'منتقاة بعناية للطبخ والسلطة', badge: '350'},
      {title: 'بطاطس وبصل أحمر', meta: 'أكياس 2 كيلو و 5 كيلو', badge: '600'},
      {title: 'جزر وخيار وفلفل', meta: 'خضار مقرمشة طازجة', badge: '450'},
      {title: 'مانجو وموز وبرتقال', meta: 'فواكه موسمية حلوة', badge: '900'},
      {title: 'نعناع وبقدونس وكزبرة', meta: 'حزم طازجة يوميا', badge: '150'},
      {title: 'سلة الأسبوع العائلية', meta: 'كل أساسيات الخضار في صندوق', badge: '4500'},
    ],
    orderTitle: 'تجهيز سلة الخضار',
    orderFields: [
      {title: 'المختار', meta: 'سلة الأسبوع العائلية + فواكه', badge: '7 كيلو'},
      {title: 'الفرز', meta: 'تغليف نظيف ومنفصل', badge: 'مضمون'},
      {title: 'التسليم', meta: 'توصيل سريع للمنزل', badge: 'اليوم'},
    ],
    infoTitle: 'متجر الخضار والفواكه',
    infoFields: [
      {title: 'التوريد', meta: 'منتجات طازجة تصل كل صباح', badge: 'يومي'},
      {title: 'الميزان', meta: 'وزن دقيق وأسعار يومية واضحة', badge: 'أمين'},
      {title: 'الطلب', meta: 'عبر التطبيق أو الواتساب مباشرة', badge: 'سهل'},
    ],
    ctaCatalog: 'تصفح الخضار',
    ctaOrder: 'اطلب السلة الآن',
  },
  {
    id: 'app-16',
    name: 'حلويات',
    price: 55000,
    days: 7,
    timeLabel: '7 أيام',
    logoKey: 'sweets',
    theme: {
      primary: '#EC4899',
      secondary: '#78350F',
      cardBg: '#FDF2F8',
      cardBorder: '#FBCFE8',
      logoBg: '#FCE7F3',
      onPrimary: '#FFFFFF',
    },
    banner: 'حلويات فاخرة لكل المناسبات',
    subtitle: 'تورتات وأصناف ضيافة طازجة يوميا',
    catalogTitle: 'قائمة التورتات والحلويات',
    items: [
      {title: 'تورتة شوكولاتة فاخرة', meta: 'تكفي 10 أشخاص', badge: '4500'},
      {title: 'بقلاوة ومقروط بالعسل', meta: 'صينية ضيافة مشكلة', badge: '3200'},
      {title: 'كيكة عيد ميلاد مخصصة', meta: 'كتابة الاسم واختيار النكهة', badge: '5500'},
      {title: 'بسبوسة بالقشطة', meta: 'طازجة وساخنة يوميا', badge: '1800'},
      {title: 'ميني كب كيك (12 قطعة)', meta: 'مناسب للحفلات والمدارس', badge: '2400'},
      {title: 'تراميسو بارد', meta: 'علبة عائلية مميزة', badge: '3000'},
    ],
    orderTitle: 'طلب وتخصيص الحلوى',
    orderFields: [
      {title: 'الصنف', meta: 'كيكة عيد ميلاد - نكهة فانيليا', badge: 'طازج'},
      {title: 'العبارة المكتوبة', meta: 'كتابة تهنئة خاصة مجانا', badge: 'مشمول'},
      {title: 'موعد الاستلام', meta: 'جاهزة قبل الحفل بساعتين', badge: 'مضبوط'},
    ],
    infoTitle: 'بيانات محل الحلويات',
    infoFields: [
      {title: 'المكونات', meta: 'زبدة طبيعية ومكسرات طازجة', badge: 'فاخر'},
      {title: 'الضيافة', meta: 'تجهيز طلبات الأعراس والولائم', badge: 'متاح'},
      {title: 'الموقع', meta: 'تفرغ زينة - نواكشوط', badge: 'مفتوح'},
    ],
    ctaCatalog: 'شاهد الحلويات',
    ctaOrder: 'اطلب الحلوى الآن',
  },
  {
    id: 'app-17',
    name: 'مخبزة',
    price: 55000,
    days: 7,
    timeLabel: '7 أيام',
    logoKey: 'bakery',
    theme: {
      primary: '#78350F',
      secondary: '#EAB308',
      cardBg: '#FEFCE8',
      cardBorder: '#FDE047',
      logoBg: '#FEF9C3',
      onPrimary: '#FFFFFF',
    },
    banner: 'خبز ساخن من الفرن مباشرة',
    subtitle: 'خبز يومي ومعجنات طازجة كل ساعة',
    catalogTitle: 'الخبز والمعجنات الطازجة',
    items: [
      {title: 'خبز فرنسي مقرمش (باغيت)', meta: 'يخرج ساخنا كل ساعة', badge: '50'},
      {title: 'خبز قمح كامل صحي', meta: 'مخبوز بالحبوب الطبيعية', badge: '150'},
      {title: 'فطائر جبن وزعتر', meta: 'علبة صباحية دافئة', badge: '800'},
      {title: 'بريوش بالحليب والزبدة', meta: 'هش ومناسب للإفطار', badge: '600'},
      {title: 'توست شرائح طري', meta: 'مقطع ومغلف طازج', badge: '450'},
      {title: 'صندوق إفطار عائلي', meta: 'خبز متنوع + كرواسون + فطائر', badge: '1500'},
    ],
    orderTitle: 'حجز الخبز والمعجنات',
    orderFields: [
      {title: 'الطلب', meta: 'صندوق إفطار عائلي × 2', badge: 'ساخن'},
      {title: 'وقت الخروج', meta: 'دفعة الساعة 07:30 صباحا', badge: 'طازج'},
      {title: 'الاستلام', meta: 'تجهيز سريع بدون صف انتظار', badge: 'جاهز'},
    ],
    infoTitle: 'مواعيد الفرن والموقع',
    infoFields: [
      {title: 'الفترة الصباحية', meta: '06:00 صباحا - 12:00 ظهرا', badge: 'مفتوح'},
      {title: 'الفترة المسائية', meta: '04:00 عصرا - 10:00 ليلا', badge: 'مفتوح'},
      {title: 'توريد المطاعم', meta: 'تعاقد يومي للمطاعم والفنادق', badge: 'متاح'},
    ],
    ctaCatalog: 'أصناف المخبزة',
    ctaOrder: 'اطلب الخبز الساخن',
  },
  {
    id: 'app-18',
    name: 'مكتبة',
    price: 60000,
    days: 8,
    timeLabel: '8 أيام',
    logoKey: 'bookstore',
    theme: {
      primary: '#78350F',
      secondary: '#D6B898',
      cardBg: '#FDF8F2',
      cardBorder: '#E7D3BC',
      logoBg: '#F5E6D3',
      onPrimary: '#FFFFFF',
    },
    banner: 'عالم الكتب والأدوات المدرسية',
    subtitle: 'كتب ثقافية · مقررات دراسية وقرطاسية',
    catalogTitle: 'الكتب والقرطاسية',
    items: [
      {title: 'مقررات دراسية كاملة', meta: 'جميع المستويات التعليمية', badge: 'متوفر'},
      {title: 'كتب دينية وتاريخية', meta: 'طبعات أصلية ومجلدة', badge: '1800'},
      {title: 'روايات وأدب عربي', meta: 'أحدث الإصدارات المقروءة', badge: '1400'},
      {title: 'حقيبة أدوات مدرسية', meta: 'دفاتر، أقلام، وأدوات هندسية', badge: '2500'},
      {title: 'مصاحف مفسرة', meta: 'أحجام متعددة وخط واضح', badge: '2200'},
      {title: 'مستلزمات المكاتب', meta: 'ورق طباعة وملفات تنظيم', badge: '1600'},
    ],
    orderTitle: 'طلب الكتب والأدوات',
    orderFields: [
      {title: 'المشتريات', meta: 'حقيبة أدوات + 3 كتب', badge: 'جاهز'},
      {title: 'التغليف', meta: 'تجليد مجاني للكتب المدرسية', badge: 'خدمة'},
      {title: 'التسليم', meta: 'استلام من المكتبة أو توصيل', badge: 'متاح'},
    ],
    infoTitle: 'عن المكتبة والخدمات',
    infoFields: [
      {title: 'البحث', meta: 'نوفر أي كتاب غير متوفر بالطلب', badge: 'خدمة'},
      {title: 'الموقع', meta: 'قرب الجامعة والمدارس - نواكشوط', badge: 'مفتوح'},
      {title: 'الطباعة', meta: 'تصوير وتجليد المذكرات', badge: 'متاح'},
    ],
    ctaCatalog: 'تصفح الكتب',
    ctaOrder: 'اطلب من المكتبة',
  },
  {
    id: 'app-19',
    name: 'أثاث',
    price: 80000,
    days: 10,
    timeLabel: '10 أيام',
    logoKey: 'furniture',
    theme: {
      primary: '#451A03',
      secondary: '#D6B898',
      cardBg: '#FAF5EF',
      cardBorder: '#DFC7AE',
      logoBg: '#F3E3D0',
      onPrimary: '#FFFFFF',
    },
    banner: 'أثاث راقٍ يجمع الراحة والذوق',
    subtitle: 'صالونات · غرف نوم ومجالس مجهزة',
    catalogTitle: 'كتالوج الأثاث المنزلي',
    items: [
      {title: 'مجلس عربي مريح 8 مقاعد', meta: 'قماش فاخر وإسفنج مضغوط', badge: '45000'},
      {title: 'غرفة نوم كاملة حديثة', meta: 'سرير + خزانة + تسريحة', badge: '85000'},
      {title: 'طاولة طعام 6 كراسي', meta: 'خشب صلب مقاوم', badge: '28000'},
      {title: 'مكتب عمل ومطالعة', meta: 'تصميم عملي مع أدراج', badge: '14000'},
      {title: 'طقم طاولات ضيافة', meta: '3 قطع بأحجام متدرجة', badge: '9500'},
      {title: 'خزانة أحذية وتخزين', meta: 'أنيقة للمداخل والغرف', badge: '11000'},
    ],
    orderTitle: 'حجز وشراء الأثاث',
    orderFields: [
      {title: 'القطعة المختارة', meta: 'مجلس عربي لون أزرق وبيج', badge: 'متوفر'},
      {title: 'التركيب', meta: 'توصيل وتركيب في البيت مجانا', badge: 'مشمول'},
      {title: 'الضمان', meta: 'ضمان الخشب والإسفنج سنتين', badge: 'مضمون'},
    ],
    infoTitle: 'معرض الأثاث والمفروشات',
    infoFields: [
      {title: 'التفصيل', meta: 'إمكانية اختيار اللون والمقاس', badge: 'حسب الطلب'},
      {title: 'المعرض', meta: 'طريق نواذيبو - نواكشوط', badge: 'مفتوح'},
      {title: 'المعاينة', meta: 'زيارة المعرض أو إرسال فيديو', badge: 'واتساب'},
    ],
    ctaCatalog: 'تصفح الأثاث',
    ctaOrder: 'اطلب الأثاث الآن',
  },
  {
    id: 'app-20',
    name: 'مغسلة سيارات',
    price: 55000,
    days: 7,
    timeLabel: '7 أيام',
    logoKey: 'carwash',
    theme: {
      primary: '#2563EB',
      secondary: '#FFFFFF',
      cardBg: '#EFF6FF',
      cardBorder: '#BFDBFE',
      logoBg: '#DBEAFE',
      onPrimary: '#FFFFFF',
    },
    banner: 'سيارتك نظيفة ولامعة دائما',
    subtitle: 'غسيل داخلي وخارجي · باقات وتلميع',
    catalogTitle: 'باقات الغسيل والعناية',
    items: [
      {title: 'غسيل كامل داخلي وخارجي', meta: 'تنظيف عميق مع تعطير', badge: '800'},
      {title: 'غسيل سيارات الدفع الرباعي', meta: 'عناية بالهيكل والإطارات', badge: '1200'},
      {title: 'تلميع المصابيح والطلاء', meta: 'حماية وإزالة الخدوش الخفيفة', badge: '2500'},
      {title: 'غسيل المقاعد بالبخار', meta: 'إزالة البقع والروائح', badge: '3000'},
      {title: 'خدمة الغسيل أمام البيت', meta: 'نصلك بسيارة مجهزة بالكامل', badge: '1500'},
      {title: 'باقة الاشتراك الشهري (4 غسلات)', meta: 'أولوية بدون انتظار', badge: '2800'},
    ],
    orderTitle: 'حجز موعد الغسيل',
    orderFields: [
      {title: 'نوع السيارة', meta: 'صالون / دفع رباعي', badge: 'محدد'},
      {title: 'الباقة', meta: 'غسيل كامل + تعطير', badge: '800'},
      {title: 'الموعد', meta: 'اليوم الساعة 04:00 مساء', badge: 'متاح'},
    ],
    infoTitle: 'معلومات المغسلة والموقع',
    infoFields: [
      {title: 'المنظفات', meta: 'مواد آمنة تحافظ على الطلاء', badge: 'أصلية'},
      {title: 'المدة', meta: 'تجهيز السيارة خلال 35 دقيقة', badge: 'سريع'},
      {title: 'العمل', meta: '08 صباحا حتى 10 مساء', badge: 'يوميا'},
    ],
    ctaCatalog: 'شاهد الباقات',
    ctaOrder: 'احجز غسيل السيارة',
  },
  {
    id: 'app-21',
    name: 'وكالة سفر',
    price: 140000,
    days: 14,
    timeLabel: '14 يوم',
    logoKey: 'travel',
    theme: {
      primary: '#0EA5E9',
      secondary: '#FFFFFF',
      cardBg: '#F0F9FF',
      cardBorder: '#BAE6FD',
      logoBg: '#E0F2FE',
      onPrimary: '#FFFFFF',
    },
    banner: 'رحلات مريحة حول العالم',
    subtitle: 'حجز التذاكر · باقات العمرة والسياحة',
    catalogTitle: 'عروض السفر والرحلات',
    items: [
      {title: 'تذاكر طيران دولية وداخلية', meta: 'أفضل الأسعار والخطوط', badge: 'حجز فوري'},
      {title: 'رحلات العمرة الشاملة', meta: 'تأشيرة، طيران، وإقامة قريبة', badge: 'مميز'},
      {title: 'تأمين السفر والتأشيرات', meta: 'متابعة كاملة للملف', badge: 'مضمون'},
      {title: 'عروض سياحية عائلية', meta: 'برنامج يومي متكامل', badge: 'عائلي'},
      {title: 'حجز فنادق ومواصلات', meta: 'استقبال من المطار', badge: 'متاح'},
      {title: 'تعديل ومساعدة المسافر', meta: 'دعم طوال فترة الرحلة', badge: '24/7'},
    ],
    orderTitle: 'طلب حجز تذكرة سفر',
    orderFields: [
      {title: 'خط السير', meta: 'نواكشوط ← الدار البيضاء / جدة', badge: 'ذهاب وعودة'},
      {title: 'التاريخ', meta: 'اختيار اليوم المناسب', badge: 'مرن'},
      {title: 'إصدار التذكرة', meta: 'ترسل بصيغة PDF على الواتساب', badge: 'فوري'},
    ],
    infoTitle: 'عن وكالة السفر والاعتماد',
    infoFields: [
      {title: 'الاعتماد', meta: 'وكالة سفر مرخصة ومعتمدة', badge: 'رسمي'},
      {title: 'المقر', meta: 'شارع جمال عبد الناصر - نواكشوط', badge: 'مفتوح'},
      {title: 'الدفع', meta: 'خيارات دفع مرنة ومباشرة', badge: 'سهل'},
    ],
    ctaCatalog: 'عروض الرحلات',
    ctaOrder: 'احجز رحلتك الآن',
  },
  {
    id: 'app-22',
    name: 'فندق',
    price: 125000,
    days: 13,
    timeLabel: '13 يوم',
    logoKey: 'hotel',
    theme: {
      primary: '#B45309',
      secondary: '#FFFFFF',
      cardBg: '#FFFBEB',
      cardBorder: '#FDE68A',
      logoBg: '#FEF3C7',
      onPrimary: '#FFFFFF',
    },
    banner: 'إقامة هادئة وخدمة فندقية',
    subtitle: 'حجز الغرف والأجنحة والخدمات',
    catalogTitle: 'الغرف والأجنحة الفندقية',
    items: [
      {title: 'غرفة فردية مريحة', meta: 'سرير مريح + إفطار صباحي', badge: '12000'},
      {title: 'غرفة مزدوجة واسعة', meta: 'مكيفة مع إنترنت سريع', badge: '16000'},
      {title: 'جناح عائلي فاخر', meta: 'غرفتين وصالة ضيافة', badge: '28000'},
      {title: 'قاعة اجتماعات مجهزة', meta: 'شاشة عرض وضيافة القهوة', badge: '15000'},
      {title: 'خدمة الغرف 24 ساعة', meta: 'وجبات ومشروبات طازجة', badge: 'متاح'},
      {title: 'توصيل من وإلى المطار', meta: 'استقبال خاص لنزلاء الفندق', badge: 'مجاني'},
    ],
    orderTitle: 'تأكيد حجز الغرفة',
    orderFields: [
      {title: 'الغرفة', meta: 'غرفة مزدوجة مع إفطار', badge: 'ليلتان'},
      {title: 'تسجيل الدخول', meta: 'الساعة 02:00 ظهرا', badge: 'مرن'},
      {title: 'التأكيد', meta: 'حجز مضمون باسم النزيل', badge: 'فوري'},
    ],
    infoTitle: 'موقع الفندق والمزايا',
    infoFields: [
      {title: 'الموقع', meta: 'تفرغ زينة - قرب المراكز الحيوية', badge: 'هادئ'},
      {title: 'المواقف', meta: 'موقف سيارات خاص وآمن', badge: 'مجاني'},
      {title: 'الاستقبال', meta: 'متواجد لخدمتك على مدار الساعة', badge: '24/7'},
    ],
    ctaCatalog: 'شاهد الغرف',
    ctaOrder: 'احجز غرفتك الآن',
  },
  {
    id: 'app-23',
    name: 'قاعة أفراح',
    price: 90000,
    days: 10,
    timeLabel: '10 أيام',
    logoKey: 'weddingHall',
    theme: {
      primary: '#DB2777',
      secondary: '#D4AF37',
      cardBg: '#FDF2F8',
      cardBorder: '#FBCFE8',
      logoBg: '#FEF3C7',
      onPrimary: '#FFFFFF',
    },
    banner: 'لحظاتك السعيدة بأجمل تنظيم',
    subtitle: 'حجز القاعة · الديكور وخدمات الضيافة',
    catalogTitle: 'باقات القاعة والمناسبات',
    items: [
      {title: 'القاعة الكبرى (500 ضيف)', meta: 'تكييف مركزي وإضاءة حديثة', badge: 'باقة كاملة'},
      {title: 'تزيين الكوشة والطاولات', meta: 'ألوان وتصاميم حسب الذوق', badge: 'فاخر'},
      {title: 'نظام صوتي متكامل', meta: 'صوت نقي وتوزيع متوازن', badge: 'مشمول'},
      {title: 'ضيافة القهوة والشاي والحلويات', meta: 'طاقم خدمة محترف', badge: 'منظم'},
      {title: 'صالة استقبال خاصة', meta: 'راحة تامة لأهل المناسبة', badge: 'خاص'},
      {title: 'تقويم الأيام المتاحة', meta: 'تأكيد التاريخ فورا بدون تعارض', badge: 'محدث'},
    ],
    orderTitle: 'حجز موعد معاينة أو حفل',
    orderFields: [
      {title: 'تاريخ المناسبة', meta: 'الجمعة القادمة - الفترة المسائية', badge: 'متاح'},
      {title: 'الباقة', meta: 'القاعة الكبرى + الديكور والضيافة', badge: 'شامل'},
      {title: 'تثبيت الحجز', meta: 'تواصل مباشر مع إدارة القاعة', badge: 'سريع'},
    ],
    infoTitle: 'تفاصيل القاعة والموقع',
    infoFields: [
      {title: 'الموقف', meta: 'ساحة واسعة لسيارات الضيوف', badge: 'مؤمن'},
      {title: 'الموقع', meta: 'نواكشوط - وصول سهل للجميع', badge: 'واضح'},
      {title: 'المعاينة', meta: 'زيارة يومية من 04 إلى 08 مساء', badge: 'مفتوح'},
    ],
    ctaCatalog: 'شاهد الباقات',
    ctaOrder: 'احجز القاعة الآن',
  },
  {
    id: 'app-24',
    name: 'مصور',
    price: 65000,
    days: 8,
    timeLabel: '8 أيام',
    logoKey: 'photographer',
    theme: {
      primary: '#18181B',
      secondary: '#FFFFFF',
      cardBg: '#F8FAFC',
      cardBorder: '#CBD5E1',
      logoBg: '#18181B',
      onPrimary: '#FFFFFF',
    },
    banner: 'توثيق احترافي لكل لحظة',
    subtitle: 'تصوير أفراح · منتجات وجلسات خاصة',
    catalogTitle: 'خدمات التصوير والإنتاج',
    items: [
      {title: 'تصوير حفلات الزفاف', meta: 'صور عالية الدقة + فيديو كامل', badge: 'باقة'},
      {title: 'تصوير منتجات المتاجر', meta: 'إضاءة استوديو احترافية', badge: 'تجاري'},
      {title: 'جلسات تصوير عائلية', meta: 'داخل الاستوديو أو في الهواء الطلق', badge: 'خاص'},
      {title: 'تغطية مؤتمرات وفعاليات', meta: 'تسليم الصور في نفس اليوم', badge: 'فوري'},
      {title: 'ألبوم مطبوع فاخر', meta: 'تصميم وطباعة بجودة عالية', badge: 'مميز'},
      {title: 'تعديل ومونتاج الفيديو', meta: 'لقطات قصيرة للنشر الرقمي', badge: 'احترافي'},
    ],
    orderTitle: 'حجز يوم التصوير',
    orderFields: [
      {title: 'نوع الجلسة', meta: 'تصوير منتجات / تغطية مناسبة', badge: 'محدد'},
      {title: 'الموعد', meta: 'تثبيت اليوم والساعة بدقة', badge: 'متاح'},
      {title: 'التسليم', meta: 'رابط صور عالي الجودة', badge: 'سريع'},
    ],
    infoTitle: 'الاستوديو والتجهيزات',
    infoFields: [
      {title: 'المعدات', meta: 'كاميرات 4K وإضاءة حديثة', badge: 'احترافي'},
      {title: 'معرض الأعمال', meta: 'نماذج حقيقية داخل التطبيق', badge: 'متجدد'},
      {title: 'الموقع', meta: 'تفرغ زينة - نواكشوط', badge: 'مفتوح'},
    ],
    ctaCatalog: 'خدمات التصوير',
    ctaOrder: 'احجز جلسة تصوير',
  },
  {
    id: 'app-25',
    name: 'معلم خصوصي',
    price: 60000,
    days: 8,
    timeLabel: '8 أيام',
    logoKey: 'tutor',
    theme: {
      primary: '#1D4ED8',
      secondary: '#16A34A',
      cardBg: '#EFF6FF',
      cardBorder: '#BFDBFE',
      logoBg: '#DCFCE7',
      onPrimary: '#FFFFFF',
    },
    banner: 'تفوق دراسي ومتابعة فردية',
    subtitle: 'دروس تقوية · تحضير للباكالوريا والبريفه',
    catalogTitle: 'المواد والمستويات الدراسية',
    items: [
      {title: 'دروس الرياضيات والفيزياء', meta: 'شرح مبسط وحل تمارين الامتحانات', badge: 'ثانوي'},
      {title: 'تقوية اللغة العربية والفرنسية', meta: 'تحسين القراءة والتعبير', badge: 'أساسي'},
      {title: 'تحضير شهادة الباكالوريا', meta: 'مراجعة مكثفة ونماذج محلولة', badge: 'شهادات'},
      {title: 'دروس فردية بالمنزل', meta: 'تركيز كامل على مستوى الطالب', badge: 'خاص'},
      {title: 'مجموعات صغيرة (4 طلاب)', meta: 'تشجيع وتفاعل مثمر', badge: 'اقتصادي'},
      {title: 'تقرير دوري لولي الأمر', meta: 'متابعة التقدم في كل حصة', badge: 'مباشر'},
    ],
    orderTitle: 'حجز حصة دراسية',
    orderFields: [
      {title: 'المادة والمستوى', meta: 'رياضيات - السنة السابعة', badge: 'محدد'},
      {title: 'الأيام المناسبة', meta: 'الاثنين والأربعاء 05:00 مساء', badge: 'متاح'},
      {title: 'البدء', meta: 'حصة تقييم أولية سريعة', badge: 'قريب'},
    ],
    infoTitle: 'بيانات المعلم والخبرة',
    infoFields: [
      {title: 'الخبرة', meta: 'خبرة في المناهج الموريتانية', badge: 'معتمد'},
      {title: 'المرونة', meta: 'حضوري أو متابعة عن بعد', badge: 'مرن'},
      {title: 'التواصل', meta: 'تحديد الجدول عبر الواتساب', badge: 'سريع'},
    ],
    ctaCatalog: 'المواد المتاحة',
    ctaOrder: 'احجز دروسك الآن',
  },
  {
    id: 'app-26',
    name: 'بيع سيارات',
    price: 105000,
    days: 12,
    timeLabel: '12 يوم',
    logoKey: 'carSales',
    theme: {
      primary: '#475569',
      secondary: '#DC2626',
      cardBg: '#F1F5F9',
      cardBorder: '#CBD5E1',
      logoBg: '#E2E8F0',
      onPrimary: '#FFFFFF',
    },
    banner: 'سيارات مفحوصة وجاهزة للشراء',
    subtitle: 'معرض سيارات جديدة ومستعملة بنواكشوط',
    catalogTitle: 'السيارات المتوفرة بالمعرض',
    items: [
      {title: 'تويوتا هيلوكس دبل كابين', meta: 'نظيفة جدا · فحص كامل', badge: 'متوفرة'},
      {title: 'سيارة صالون اقتصادية', meta: 'استهلاك منخفض للوقود', badge: 'ممتازة'},
      {title: 'سيارة دفع رباعي عائلية', meta: 'تكييف ممتاز وإطارات جديدة', badge: 'جاهزة'},
      {title: 'سيارات وارد حديث', meta: 'مواصفات كاملة وأوراق جاهزة', badge: 'جديد'},
      {title: 'فحص فني شامل', meta: 'تقرير حالة المحرك والهيكل', badge: 'مضمون'},
      {title: 'حجز موعد معاينة وتجربة', meta: 'بالحضور المباشر للمعرض', badge: 'متاح'},
    ],
    orderTitle: 'حجز معاينة سيارة',
    orderFields: [
      {title: 'السيارة المطلوبة', meta: 'سيارة صالون موديل حديث', badge: 'مفحوصة'},
      {title: 'الأوراق', meta: 'نقل ملكية فوري وسهل', badge: 'مكتمل'},
      {title: 'المعاينة', meta: 'اليوم في ساحة المعرض', badge: 'مفتوح'},
    ],
    infoTitle: 'معرض السيارات والضمان',
    infoFields: [
      {title: 'الشفافية', meta: 'عرض المواصفات والعداد بوضوح', badge: 'أمانة'},
      {title: 'الموقع', meta: 'معارض السيارات - نواكشوط', badge: 'مفتوح'},
      {title: 'التواصل', meta: 'تفاوض مباشر عبر الواتساب', badge: 'سريع'},
    ],
    ctaCatalog: 'عرض السيارات',
    ctaOrder: 'اطلب معاينة السيارة',
  },
  {
    id: 'app-27',
    name: 'محل ذهب',
    price: 85000,
    days: 10,
    timeLabel: '10 أيام',
    logoKey: 'gold',
    theme: {
      primary: '#18181B',
      secondary: '#D4AF37',
      cardBg: '#FEFCE8',
      cardBorder: '#E5C158',
      logoBg: '#18181B',
      onPrimary: '#FDE68A',
    },
    banner: 'أرقى المشغولات الذهبية المضمونة',
    subtitle: 'عيار 21 و 18 · أطقم أعراس وهدايا فاخرة',
    catalogTitle: 'تشكيلة الذهب والمجوهرات',
    items: [
      {title: 'أطقم أعراس عيار 21', meta: 'نقوش فاخرة وأوزان متنوعة', badge: 'عيار 21'},
      {title: 'خواتم وسلاسل ناعمة', meta: 'تصاميم عصرية يومية', badge: 'عيار 18'},
      {title: 'أساور ذهبية تقليدية', meta: 'صياغة متقنة وختم رسمي', badge: 'مضمون'},
      {title: 'هدايا مواليد ومناسبات', meta: 'تغليف مخملي فاخر', badge: 'هدية'},
      {title: 'سعر الجرام اليومي', meta: 'تحديث يومي لأسعار الذهب', badge: 'مباشر'},
      {title: 'حجز القطعة مسبقا', meta: 'تأكيد الوزن والسعر قبل الحضور', badge: 'متاح'},
    ],
    orderTitle: 'حجز قطعة ذهبية',
    orderFields: [
      {title: 'القطعة', meta: 'طقم عروس عيار 21', badge: 'مختوم'},
      {title: 'الفاتورة', meta: 'فاتورة رسمية توضح الوزن والعيار', badge: 'معتمد'},
      {title: 'الاستلام', meta: 'من المحل مع فحص القطعة', badge: 'آمن'},
    ],
    infoTitle: 'بيانات محل الذهب والمجوهرات',
    infoFields: [
      {title: 'المصداقية', meta: 'ذهب صافي ومختوم رسميا', badge: '100%'},
      {title: 'الموقع', meta: 'السوق المركزي - نواكشوط', badge: 'مفتوح'},
      {title: 'الصيانة', meta: 'تنظيف وتلميع مجاني للمجوهرات', badge: 'خدمة'},
    ],
    ctaCatalog: 'شاهد المجوهرات',
    ctaOrder: 'احجز القطعة الآن',
  },
  {
    id: 'app-28',
    name: 'جمعية خيرية',
    price: 85000,
    days: 10,
    timeLabel: '10 أيام',
    logoKey: 'charity',
    theme: {
      primary: '#16A34A',
      secondary: '#FFFFFF',
      cardBg: '#F0FDF4',
      cardBorder: '#BBF7D0',
      logoBg: '#DCFCE7',
      onPrimary: '#FFFFFF',
    },
    banner: 'معا لمد يد العون والخير',
    subtitle: 'مشاريع السقيا · كفالة الأسر والتقارير الشفافة',
    catalogTitle: 'المشاريع والحالات الخيرية',
    items: [
      {title: 'مشروع سلال غذائية للأسر', meta: 'توزيع شهري للأسر المتعففة', badge: 'مستمر'},
      {title: 'حفر آبار وسقيا الماء', meta: 'توفير مياه صالحة في القرى', badge: 'صدقة'},
      {title: 'كفالة طالب علم ويتيم', meta: 'رعاية تعليمية وصحية شاملة', badge: 'شهري'},
      {title: 'حملة كسوة العيد والشتاء', meta: 'تجهيز ملابس جديدة للأطفال', badge: 'موسمي'},
      {title: 'تقارير الإنجاز المصورة', meta: 'توثيق وصول المساعدات لمستحقيها', badge: 'شفاف'},
      {title: 'انضمام متطوع جديد', meta: 'المساهمة بالجهد والوقت في الميدان', badge: 'مفتوح'},
    ],
    orderTitle: 'المساهمة في مشروع خيري',
    orderFields: [
      {title: 'المشروع المختار', meta: 'كفالة سلة غذائية لأسرة', badge: 'خير'},
      {title: 'الطريقة', meta: 'تحويل بنكي أو عبر المحافظ', badge: 'موثق'},
      {title: 'الإيصال', meta: 'تأكيد فوري للمساهمة', badge: 'مباشر'},
    ],
    infoTitle: 'عن الجمعية والتواصل',
    infoFields: [
      {title: 'الترخيص', meta: 'جمعية خيرية معتمدة رسميا', badge: 'موثوقة'},
      {title: 'المقر', meta: 'نواكشوط - مفتوح للمحسنين', badge: 'مفتوح'},
      {title: 'التطوع', meta: 'تنسيق الحملات عبر الواتساب', badge: 'متاح'},
    ],
    ctaCatalog: 'مشاريع الخير',
    ctaOrder: 'ساهم في الخير الآن',
  },
  {
    id: 'app-29',
    name: 'مسجد',
    price: 70000,
    days: 8,
    timeLabel: '8 أيام',
    logoKey: 'mosque',
    theme: {
      primary: '#14532D',
      secondary: '#D4AF37',
      cardBg: '#F0FDF4',
      cardBorder: '#86EFAC',
      logoBg: '#14532D',
      onPrimary: '#FDE68A',
    },
    banner: 'بيت الله · مواقيت الصلاة والدروس',
    subtitle: 'تنبيهات الأذان · حلقات القرآن وإعلانات المسجد',
    catalogTitle: 'أقسام تطبيق المسجد',
    items: [
      {title: 'مواقيت الصلاة بتوقيت نواكشوط', meta: 'الفجر · الظهر · العصر · المغرب · العشاء', badge: 'يومي'},
      {title: 'جدول الدروس والمحاضرات', meta: 'دروس الفقه والسيرة بعد المغرب', badge: 'أسبوعي'},
      {title: 'محظرة وحلقات تحفيظ القرآن', meta: 'تسجيل الأطفال والشباب بالمسجد', badge: 'مفتوح'},
      {title: 'إعلانات الإمام والإدارة', meta: 'خطبة الجمعة وأوقات التجمعات', badge: 'مباشر'},
      {title: 'صندوق صيانة ورعاية المسجد', meta: 'ساهم في عمارة بيت الله', badge: 'صدقة'},
      {title: 'موقع المسجد والاتجاهات', meta: 'وصول سهل للزوار والمسافرين', badge: 'خريطة'},
    ],
    orderTitle: 'التسجيل في حلقات المسجد',
    orderFields: [
      {title: 'الحلقة', meta: 'تحفيظ القرآن الكريم - الفترة المسائية', badge: 'متاح'},
      {title: 'الفئة', meta: 'أطفال / شباب / كبار', badge: 'للجميع'},
      {title: 'التأكيد', meta: 'التواصل مع مسؤول المحظرة', badge: 'فوري'},
    ],
    infoTitle: 'معلومات المسجد',
    infoFields: [
      {title: 'المرافق', meta: 'مصلى نساء + مكان وضوء مهيأ', badge: 'متوفر'},
      {title: 'الجمعة', meta: 'الأذان الأول 01:15 ظهرا', badge: 'ثابت'},
      {title: 'الإدارة', meta: 'إشراف مباشر من لجنة المسجد', badge: 'نواكشوط'},
    ],
    ctaCatalog: 'مواقيت وبرامج المسجد',
    ctaOrder: 'التواصل مع المسجد',
  },
  {
    id: 'app-30',
    name: 'لعبة أطفال',
    price: 65000,
    days: 8,
    timeLabel: '8 أيام',
    logoKey: 'kidsGame',
    theme: {
      primary: '#2563EB',
      secondary: '#DC2626',
      cardBg: '#FEFCE8',
      cardBorder: '#93C5FD',
      logoBg: '#EFF6FF',
      onPrimary: '#FFFFFF',
    },
    banner: 'العب وتعلم بأمان ومرح',
    subtitle: 'ألعاب ذكاء · حروف وألغاز عربية للأطفال',
    catalogTitle: 'مراحل اللعبة التعليمية',
    items: [
      {title: 'مغامرة الحروف العربية', meta: 'تلوين ونطق الحروف بالصوت', badge: 'مرحلة 1'},
      {title: 'تحدي الأرقام والجمع', meta: 'ألغاز حسابية ممتعة ومبسطة', badge: 'مرحلة 2'},
      {title: 'لعبة الذاكرة والحيوانات', meta: 'مطابقة الصور وتنمية التركيز', badge: 'مرحلة 3'},
      {title: 'تركيب الأشكال والألوان', meta: 'تنمية الذكاء المكاني للطفل', badge: 'مرحلة 4'},
      {title: 'نظام النجوم والجوائز', meta: 'تشجيع الطفل بعد كل إنجاز', badge: 'ممتع'},
      {title: 'بيئة آمنة بدون إعلانات', meta: 'محتوى عربي تربوي هادف', badge: 'آمن 100%'},
    ],
    orderTitle: 'ملف الطفل والتقدم',
    orderFields: [
      {title: 'البطل الصغير', meta: '120 نجمة مكتسبة في المستويات', badge: 'متفوق'},
      {title: 'المستوى الحالي', meta: 'المستوى الرابع - عالم الألغاز', badge: 'نشط'},
      {title: 'حفظ التقدم', meta: 'بدون حاجة للإنترنت أثناء اللعب', badge: 'أوفلاين'},
    ],
    infoTitle: 'مزايا اللعبة للأهل',
    infoFields: [
      {title: 'الفئة العمرية', meta: 'مناسبة من سن 4 إلى 10 سنوات', badge: 'تربوي'},
      {title: 'الأمان', meta: 'خالية تماما من المحتوى غير المناسب', badge: 'مضمون'},
      {title: 'التشغيل', meta: 'تعمل على كل الهواتف والأجهزة اللوحية', badge: 'سلس'},
    ],
    ctaCatalog: 'جرب المراحل',
    ctaOrder: 'ابدأ اللعب الآن',
  },
];

function buildScreens(seed: AppSeed): CustomerStoreApp['screens'] {
  return [
    {
      variant: 'home',
      screenTitle: 'الواجهة الرئيسية',
      bannerTitle: seed.banner,
      bannerSubtitle: seed.subtitle,
      items: [seed.items[0], seed.items[1], seed.items[2]],
      ctaLabel: seed.ctaCatalog,
    },
    {
      variant: 'catalog',
      screenTitle: seed.catalogTitle,
      bannerTitle: seed.catalogTitle,
      bannerSubtitle: `كل ما يقدمه تطبيق ${seed.name} في مكان واحد`,
      items: [seed.items[3], seed.items[4], seed.items[5]],
      ctaLabel: seed.ctaOrder,
    },
    {
      variant: 'order',
      screenTitle: seed.orderTitle,
      bannerTitle: seed.orderTitle,
      bannerSubtitle: `خطوات سريعة داخل تطبيق ${seed.name}`,
      items: seed.orderFields,
      ctaLabel: seed.ctaOrder,
    },
    {
      variant: 'info',
      screenTitle: seed.infoTitle,
      bannerTitle: seed.infoTitle,
      bannerSubtitle: `معلومات وخدمات تطبيق ${seed.name}`,
      items: seed.infoFields,
      ctaLabel: 'تواصل مباشر',
    },
  ];
}

export const CUSTOMER_APPS: CustomerStoreApp[] = APP_SEEDS.map((seed) => ({
  id: seed.id,
  name: seed.name,
  price: seed.price,
  days: seed.days,
  timeLabel: seed.timeLabel,
  logoKey: seed.logoKey,
  theme: seed.theme,
  dedicatedPhoto: DEDICATED_PHOTOS[seed.logoKey],
  screens: buildScreens(seed),
}));

export const IDEA_EXAMPLES: string[] = [
  'أريد تطبيق مطعم لطلب الوجبات في نواكشوط',
  'أريد تطبيق بيع ملابس وعطور أونلاين',
  'أريد تطبيق مدرسة لمتابعة الطلاب والنتائج',
  'أريد تطبيق توصيل طلبات سريع',
  'أريد تطبيق عيادة طبيب لحجز المواعيد',
];

export function calculateCustomQuote(
  rawIdea: string,
  promo: PromoCampaign | null | undefined = DEFAULT_INDEPENDENCE_PROMO,
  nowMs: number = Date.now()
): CustomQuoteResult {
  const idea = rawIdea.trim();
  const normalized = idea
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه');

  let originalPrice = 85000;
  let days = 10;
  let matchedCategory = 'تطبيق متوسط مخصص';

  if (normalized.includes('توصيل')) {
    originalPrice = 150000;
    days = 14;
    matchedCategory = 'تطبيق توصيل (كبير)';
  } else if (normalized.includes('تاكسي') || normalized.includes('سفر')) {
    originalPrice = 140000;
    days = 14;
    matchedCategory = 'تطبيق نقل وسفر (كبير)';
  } else if (normalized.includes('مدرسه')) {
    originalPrice = 130000;
    days = 14;
    matchedCategory = 'تطبيق مدرسة (كبير)';
  } else if (normalized.includes('فندق')) {
    originalPrice = 125000;
    days = 13;
    matchedCategory = 'تطبيق فندق (كبير)';
  } else if (
    normalized.includes('طبيب') ||
    normalized.includes('عياده') ||
    normalized.includes('صيدليه')
  ) {
    originalPrice = 120000;
    days = 12;
    matchedCategory = 'تطبيق طبي وصحي (كبير)';
  } else if (normalized.includes('لعبه') || normalized.includes('العاب')) {
    originalPrice = 65000;
    days = 8;
    matchedCategory = 'تطبيق لعبة (خفيف)';
  } else if (normalized.includes('مطعم')) {
    originalPrice = 80000;
    days = 9;
    matchedCategory = 'تطبيق مطعم (متوسط)';
  } else if (normalized.includes('روضه') || normalized.includes('قاعه')) {
    originalPrice = 90000;
    days = 10;
    matchedCategory = 'تطبيق حجز وإدارة (متوسط)';
  } else if (
    normalized.includes('كافيه') ||
    normalized.includes('صالون') ||
    normalized.includes('مكتبه') ||
    normalized.includes('مسجد')
  ) {
    originalPrice = 60000;
    days = 8;
    matchedCategory = 'تطبيق خدمي خفيف';
  } else if (
    normalized.includes('بيع') ||
    normalized.includes('متجر') ||
    normalized.includes('خفيف')
  ) {
    originalPrice = 50000;
    days = 7;
    matchedCategory = 'تطبيق بيع (خفيف)';
  }

  const active = isPromoActive(promo, nowMs);
  const price = getEffectivePrice(originalPrice, promo, nowMs);
  const discountLabel = (promo?.discountAmount ?? 0).toLocaleString('en-US');
  const replyMessage = active
    ? `فكرتك تكلف ${price} أوقية بدلا من ${originalPrice} أوقية (خصم ${discountLabel} أوقية)، ومدة التسليم ${days} يوم.`
    : `فكرتك تكلف ${price} أوقية، ومدة التسليم ${days} يوم.`;

  return {
    idea,
    matchedCategory,
    originalPrice,
    price,
    days,
    replyMessage,
  };
}
