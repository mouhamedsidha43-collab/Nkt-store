import {useEffect, useMemo, useState} from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  Bell,
  BellRing,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Film,
  Image as ImageIcon,
  Layers,
  Lightbulb,
  Lock,
  MessageCircle,
  Monitor,
  Palette,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Star,
  Tag,
  Trash2,
  TrendingUp,
  Unlock,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  type AdminStatsResponse,
  CUSTOMER_APPS,
  DEFAULT_INDEPENDENCE_PROMO,
  ORDER_STATUS_META,
  type OrderRecord,
  type OrderStatus,
  type RecentInstallRecord,
  applyAppOverrides,
  getPaymentMethodLabel,
} from '../data/storeData';
import {ManagerAdStudio} from './ManagerAdStudio';
import {ManagerAnalyticsCharts} from './ManagerAnalyticsCharts';

interface ManagerDashboardProps {
  stats: AdminStatsResponse | null;
  loading: boolean;
  liveAlerts: OrderRecord[];
  liveInstallAlerts?: RecentInstallRecord[];
  soundEnabled: boolean;
  notificationsGranted: boolean;
  onToggleSound: () => void;
  onRequestNotifications: () => void;
  onTestAlert: () => void;
  onDismissAlerts: () => void;
  onDismissInstallAlerts?: () => void;
  onRefresh: () => void;
  onExit: () => void;
  onUpdateOrder: (
    orderId: string,
    patch: {status?: OrderStatus; managerNote?: string}
  ) => Promise<boolean>;
  onDeleteOrder: (orderId: string) => Promise<boolean>;
  onUpdatePromo: (payload: {
    enabled: boolean;
    title: string;
    subtitle: string;
    discountAmount: number;
    durationDays?: number;
  }) => Promise<boolean>;
  onSaveAppOverride: (
    appId: string,
    price: number,
    days: number
  ) => Promise<boolean>;
  onResetAppOverride: (appId: string) => Promise<boolean>;
  onDeleteUser?: (userId: string) => Promise<boolean>;
  onDeleteInstall?: (installId: string) => Promise<boolean>;
  onUpdateSavedAd?: (
    adId: string,
    patch: {favorite?: boolean; archived?: boolean}
  ) => Promise<boolean>;
  onLoadPasscodeStatus?: () => Promise<{managedByEnv: boolean} | null>;
  onUpdatePasscode?: (
    newCode: string
  ) => Promise<{ok: boolean; error?: string}>;
  onToggleDeviceLock?: (
    enabled: boolean
  ) => Promise<{ok: boolean; error?: string}>;
  onUnblockIp?: (ip: string) => Promise<boolean>;
  onClearSecurityEvents?: () => Promise<boolean>;
}

type ManagerTab =
  | 'orders'
  | 'installs'
  | 'visitors'
  | 'users'
  | 'ideas'
  | 'pricing'
  | 'blueprints'
  | 'ads'
  | 'security';

function formatArabicDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('ar-MR', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatArabicDayOnly(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('ar-MR', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

function formatCustomerWhatsAppUrl(order: OrderRecord): string {
  const digits = order.customerPhone.replace(/\D/g, '');
  const fullNumber = digits.length === 8 ? `222${digits}` : digits;
  const text = `السلام عليكم ${order.customerName}، بخصوص طلبكم (${order.appTitle} - رقم ${order.id}) في شركة موريتانيا للتطبيقات، نحن نتابع معكم تنفيذ التطبيق حتى الانتهاء.`;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(text)}`;
}

function escapeCsvCell(value: string | number | undefined): string {
  const raw = value === undefined || value === null ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function exportOrdersToCsv(orders: OrderRecord[]): void {
  const headers = [
    'رقم الطلب',
    'التطبيق المطلوب',
    'النوع',
    'الحالة',
    'السعر (أوقية)',
    'مدة التسليم (أيام)',
    'طريقة الدفع',
    'اسم الزبون / المحل',
    'رقم الواتساب',
    'ملاحظة المدير',
    'التاريخ',
    'الفكرة الكاملة / التفاصيل',
  ];

  const rows = orders.map((order) => {
    const st = order.status || 'new';
    return [
      escapeCsvCell(order.id),
      escapeCsvCell(order.appTitle),
      escapeCsvCell(order.type === 'custom' ? 'فكرة خاصة' : 'تطبيق جاهز'),
      escapeCsvCell(ORDER_STATUS_META[st]?.label || 'طلب جديد'),
      escapeCsvCell(order.price),
      escapeCsvCell(order.days),
      escapeCsvCell(getPaymentMethodLabel(order.paymentMethod)),
      escapeCsvCell(order.customerName),
      escapeCsvCell(order.customerPhone),
      escapeCsvCell(order.managerNote || ''),
      escapeCsvCell(order.createdAt),
      escapeCsvCell(order.fullIdea || order.ideaText || ''),
    ];
  });

  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join(
      '\r\n'
    );

  const blob = new Blob([csvContent], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `mauritania-apps-orders-${dateStamp}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function ManagerDashboard({
  stats,
  loading,
  liveAlerts,
  liveInstallAlerts = [],
  soundEnabled,
  notificationsGranted,
  onToggleSound,
  onRequestNotifications,
  onTestAlert,
  onDismissAlerts,
  onDismissInstallAlerts,
  onRefresh,
  onExit,
  onUpdateOrder,
  onDeleteOrder,
  onUpdatePromo,
  onSaveAppOverride,
  onResetAppOverride,
  onDeleteUser,
  onDeleteInstall,
  onUpdateSavedAd,
  onLoadPasscodeStatus,
  onUpdatePasscode,
  onToggleDeviceLock,
  onUnblockIp,
  onClearSecurityEvents,
}: ManagerDashboardProps) {
  const [activeTab, setActiveTab] = useState<ManagerTab>('orders');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>(
    'all'
  );
  const [orderSearch, setOrderSearch] = useState('');
  const [installSearch, setInstallSearch] = useState('');
  const [confirmDeleteInstallId, setConfirmDeleteInstallId] = useState<string | null>(null);
  const [showArchivedAds, setShowArchivedAds] = useState(false);
  const [showLegacyAdTools, setShowLegacyAdTools] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [ideaFilter, setIdeaFilter] = useState<'all' | 'ordered' | 'quote_only'>(
    'all'
  );
  const [ideaSearch, setIdeaSearch] = useState('');
  const [blueprintSearch, setBlueprintSearch] = useState('');
  const [pricingSearch, setPricingSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [csvExported, setCsvExported] = useState(false);
  const [expandedOrderIds, setExpandedOrderIds] = useState<
    Record<string, boolean>
  >({});
  const [expandedPromptIds, setExpandedPromptIds] = useState<
    Record<string, boolean>
  >({});

  // Order notes & delete confirmation state
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingOrderId, setSavingOrderId] = useState<string | null>(null);
  const [savedOrderKey, setSavedOrderKey] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(
    null
  );

  // Promo form state
  const promoSource = stats?.promo || DEFAULT_INDEPENDENCE_PROMO;
  const [promoEnabled, setPromoEnabled] = useState<boolean>(
    promoSource.enabled !== false
  );
  const [promoTitle, setPromoTitle] = useState(promoSource.title);
  const [promoSubtitle, setPromoSubtitle] = useState(promoSource.subtitle);
  const [promoDiscount, setPromoDiscount] = useState(
    String(promoSource.discountAmount)
  );
  const [promoDurationDays, setPromoDurationDays] = useState('3');
  const [savingPromo, setSavingPromo] = useState(false);
  const [promoSavedBanner, setPromoSavedBanner] = useState(false);

  // App pricing drafts
  const [appPriceDrafts, setAppPriceDrafts] = useState<
    Record<string, {price: string; days: string}>
  >({});
  const [savingAppId, setSavingAppId] = useState<string | null>(null);
  const [savedAppId, setSavedAppId] = useState<string | null>(null);

  // Secret track passcode change state
  const [newPasscodeDraft, setNewPasscodeDraft] = useState('');
  const [passcodeManagedByEnv, setPasscodeManagedByEnv] = useState(false);
  const [savingPasscode, setSavingPasscode] = useState(false);
  const [passcodeMessage, setPasscodeMessage] = useState('');
  const [passcodeError, setPasscodeError] = useState('');

  // Device lock & IP blocking UI state
  const [togglingDeviceLock, setTogglingDeviceLock] = useState(false);
  const [deviceLockMsg, setDeviceLockMsg] = useState('');
  const [unblockingIp, setUnblockingIp] = useState<string | null>(null);
  const [clearingSecurityEvents, setClearingSecurityEvents] = useState(false);

  useEffect(() => {
    if (!stats?.promo) return;
    setPromoEnabled(stats.promo.enabled !== false);
    setPromoTitle(stats.promo.title);
    setPromoSubtitle(stats.promo.subtitle);
    setPromoDiscount(String(stats.promo.discountAmount));
  }, [stats?.promo]);

  useEffect(() => {
    if (!onLoadPasscodeStatus) return;
    void onLoadPasscodeStatus().then((status) => {
      if (!status) return;
      setPasscodeManagedByEnv(status.managedByEnv);
    });
  }, [onLoadPasscodeStatus]);

  const effectiveApps = useMemo(
    () => applyAppOverrides(CUSTOMER_APPS, stats?.appOverrides),
    [stats?.appOverrides]
  );

  const orderCountsByStatus = useMemo(() => {
    const counts: Record<'all' | OrderStatus, number> = {
      all: 0,
      new: 0,
      contacted: 0,
      in_progress: 0,
      completed: 0,
      cancelled: 0,
    };
    for (const o of stats?.orders ?? []) {
      const st: OrderStatus = o.status || 'new';
      counts.all += 1;
      counts[st] = (counts[st] ?? 0) + 1;
    }
    return counts;
  }, [stats?.orders]);

  const visitorMetrics = useMemo(() => {
    const daily = stats?.dailyStats ?? [];
    const last7 = daily.slice(-7);
    const visits7Days = last7.reduce((sum, d) => sum + d.visits, 0);
    const visits14Days = daily.reduce((sum, d) => sum + d.visits, 0);
    const orders14Days = daily.reduce((sum, d) => sum + d.orders, 0);
    const totalVisits = stats?.totalVisits ?? visits14Days;
    const conversionRate =
      visits14Days > 0
        ? ((orders14Days / visits14Days) * 100).toFixed(1)
        : '0.0';
    return {
      visitsToday: stats?.visitsToday ?? 0,
      visits7Days,
      visits14Days,
      totalVisits,
      installsToday: stats?.installsToday ?? 0,
      totalInstalls: stats?.totalInstalls ?? 0,
      conversionRate,
    };
  }, [stats]);

  const monthRevenue = useMemo(() => {
    const now = new Date();
    const y = now.getUTCFullYear();
    const m = now.getUTCMonth();
    return (stats?.orders ?? []).reduce((sum, o) => {
      if (o.status === 'cancelled') return sum;
      const d = new Date(o.createdAt);
      if (
        !Number.isNaN(d.getTime()) &&
        d.getUTCFullYear() === y &&
        d.getUTCMonth() === m
      ) {
        return sum + (Number(o.price) || 0);
      }
      return sum;
    }, 0);
  }, [stats?.orders]);

  const handleExportCsv = () => {
    const orders = stats?.orders ?? [];
    if (orders.length === 0) return;
    exportOrdersToCsv(orders);
    setCsvExported(true);
    setTimeout(() => setCsvExported(false), 2400);
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback ignored in sandboxed iframe if clipboard restricted
    }
    setCopiedId(key);
    setTimeout(() => {
      setCopiedId((curr) => (curr === key ? null : curr));
    }, 2200);
  };

  const toggleOrderExpand = (id: string) => {
    setExpandedOrderIds((prev) => ({...prev, [id]: !prev[id]}));
  };

  const togglePromptPreview = (id: string) => {
    setExpandedPromptIds((prev) => ({...prev, [id]: !prev[id]}));
  };

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return (stats?.orders ?? []).filter((order) => {
      if (orderStatusFilter !== 'all') {
        if ((order.status || 'new') !== orderStatusFilter) return false;
      }
      if (!q) return true;
      return (
        order.id.toLowerCase().includes(q) ||
        order.appTitle.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.customerPhone.toLowerCase().includes(q)
      );
    });
  }, [stats?.orders, orderStatusFilter, orderSearch]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return (stats?.users ?? []).filter((usr) => {
      if (!q) return true;
      return (
        usr.name.toLowerCase().includes(q) ||
        usr.phone.toLowerCase().includes(q)
      );
    });
  }, [stats?.users, userSearch]);

  const filteredIdeas = useMemo(() => {
    const q = ideaSearch.trim().toLowerCase();
    return (stats?.ideas ?? []).filter((item) => {
      if (ideaFilter === 'ordered' && !item.ordered) return false;
      if (ideaFilter === 'quote_only' && item.ordered) return false;
      if (!q) return true;
      return item.idea.toLowerCase().includes(q);
    });
  }, [stats?.ideas, ideaFilter, ideaSearch]);

  const filteredBlueprints = useMemo(() => {
    const q = blueprintSearch.trim();
    return (stats?.blueprints ?? []).filter((bp) => {
      if (!q) return true;
      return (
        bp.name.includes(q) ||
        bp.fullIdea.includes(q) ||
        (bp.customerJourney && bp.customerJourney.includes(q)) ||
        (bp.ownerDashboard && bp.ownerDashboard.includes(q)) ||
        (bp.paymentAndWorkflow && bp.paymentAndWorkflow.includes(q)) ||
        bp.designIdentity.includes(q) ||
        bp.editableOnly.includes(q) ||
        bp.screens.some((s) => s.includes(q)) ||
        bp.features.some((f) => f.includes(q))
      );
    });
  }, [stats?.blueprints, blueprintSearch]);

  const filteredPricingApps = useMemo(() => {
    const q = pricingSearch.trim();
    return effectiveApps.filter((app) => {
      if (!q) return true;
      return app.name.includes(q);
    });
  }, [effectiveApps, pricingSearch]);

  const filteredInstalls = useMemo(() => {
    const q = installSearch.trim().toLowerCase();
    const list = stats?.recentInstalls ?? [];
    if (!q) return list;
    return list.filter((inst) => {
      return (
        (inst.platform || '').toLowerCase().includes(q) ||
        (inst.deviceLabel || '').toLowerCase().includes(q) ||
        (inst.browser || '').toLowerCase().includes(q) ||
        (inst.customerName || '').toLowerCase().includes(q) ||
        (inst.customerPhone || '').toLowerCase().includes(q) ||
        (inst.ipMask || '').toLowerCase().includes(q)
      );
    });
  }, [stats?.recentInstalls, installSearch]);

  const savedAdsList = useMemo(() => {
    const raw = stats?.savedAds ?? [];
    return [...raw].sort((a, b) => {
      const favDiff = Number(b.favorite) - Number(a.favorite);
      if (favDiff !== 0) return favDiff;
      return (
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime()
      );
    });
  }, [stats?.savedAds]);

  const activeSavedAdsCount = useMemo(
    () => savedAdsList.filter((a) => !a.archived).length,
    [savedAdsList]
  );

  const sectionButtons: Array<{
    id: ManagerTab;
    label: string;
    subtitle: string;
    count?: number | string;
    icon: typeof ShoppingBag;
    accentClass: string;
  }> = [
    {
      id: 'orders',
      label: 'الطلبات',
      subtitle:
        orderCountsByStatus.new > 0
          ? `${orderCountsByStatus.new} طلب جديد`
          : 'إدارة جميع الطلبات',
      count: stats?.orders.length ?? 0,
      icon: ShoppingBag,
      accentClass: 'bg-[#1D4ED8] text-white border-[#1E40AF]',
    },
    {
      id: 'installs',
      label: 'تحميلات التطبيق',
      subtitle: `اليوم: ${visitorMetrics.installsToday} · فوري وحقيقي`,
      count: visitorMetrics.totalInstalls,
      icon: Smartphone,
      accentClass: 'bg-[#006233] text-white border-[#004A26]',
    },
    {
      id: 'visitors',
      label: 'الزوار',
      subtitle: `اليوم: ${visitorMetrics.visitsToday}`,
      count: visitorMetrics.totalVisits,
      icon: Eye,
      accentClass: 'bg-[#047857] text-white border-[#065F46]',
    },
    {
      id: 'users',
      label: 'العملاء المسجلين',
      subtitle: 'حسابات الزبائن',
      count: stats?.users?.length ?? 0,
      icon: Users,
      accentClass: 'bg-[#0F2C6B] text-white border-[#09152B]',
    },
    {
      id: 'ideas',
      label: 'أفكار الزبائن',
      subtitle: 'طلبات اطلب تطبيقك',
      count: stats?.ideas.length ?? 0,
      icon: Lightbulb,
      accentClass: 'bg-[#B45309] text-white border-[#92400E]',
    },
    {
      id: 'pricing',
      label: 'العروض والأسعار',
      subtitle: 'الخصم وأسعار التطبيقات',
      count: 30,
      icon: Tag,
      accentClass: 'bg-[#047857] text-white border-[#065F46]',
    },
    {
      id: 'blueprints',
      label: 'أفكار الـ 30 تطبيق',
      subtitle: 'سرية للمدير فقط',
      count: stats?.blueprints.length ?? 30,
      icon: FileText,
      accentClass: 'bg-[#09152B] text-white border-[#09152B]',
    },
    {
      id: 'ads',
      label: 'إعلانات الشركة',
      subtitle: 'المكتبة المحفوظة ★',
      count: activeSavedAdsCount,
      icon: Film,
      accentClass: 'bg-[#1D4ED8] text-white border-[#1E3A8A]',
    },
    {
      id: 'security',
      label: 'الأمان والحظر',
      subtitle: stats?.security?.deviceLockEnabled
        ? 'قفل الجهاز مفعل'
        : 'حماية وكشف المحتالين',
      count: stats?.security?.blockedIps.length ?? 0,
      icon: ShieldAlert,
      accentClass: 'bg-[#B91C1C] text-white border-[#991B1B]',
    },
  ];

  return (
    <section
      aria-labelledby="manager-dashboard-heading"
      className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
    >
      {/* Top Bar */}
      <div className="flex flex-col gap-4 border-b border-[#DCE4F0] pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#1644C4]">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>لوحة الإدارة الخاصة — شركة موريتانيا للتطبيقات</span>
          </p>
          <h1
            id="manager-dashboard-heading"
            className="mt-1 font-display text-2xl font-extrabold text-[#09152B] sm:text-3xl"
          >
            إدارة المتجر والطلبات والزوار
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleSound}
            className={`inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
              soundEnabled
                ? 'border-[#D5E1F7] bg-[#EEF4FF] text-[#0F2C6B] hover:bg-[#E0EAFF]'
                : 'border-[#DCE4F0] bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{soundEnabled ? 'الصوت مفعل' : 'الصوت مكتوم'}</span>
          </button>

          <button
            type="button"
            onClick={onTestAlert}
            className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 transition-colors hover:bg-amber-100 whitespace-nowrap shrink-0"
          >
            <BellRing className="h-4 w-4" aria-hidden="true" />
            <span>اختبار التنبيه</span>
          </button>

          {!notificationsGranted && (
            <button
              type="button"
              onClick={onRequestNotifications}
              className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-[#047857] transition-colors hover:bg-emerald-100 whitespace-nowrap shrink-0"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              <span>تفعيل الإشعارات</span>
            </button>
          )}

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#D5E1F7] bg-[#EEF4FF] px-3 py-2 text-xs font-bold text-[#0F2C6B] transition-colors hover:bg-[#E0EAFF] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>تحديث</span>
          </button>

          <button
            type="button"
            onClick={onExit}
            className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#09152B] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#132952] whitespace-nowrap shrink-0"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            <span>العودة للمتجر</span>
          </button>
        </div>
      </div>

      {/* Urgent Live Alert Banner for Incoming Orders */}
      {liveAlerts.length > 0 && (
        <div
          role="alert"
          className="mt-6 rounded-2xl border-2 border-red-500 bg-red-50 p-5 shadow-sm"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white">
                <BellRing className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-extrabold text-red-950 sm:text-xl">
                  تنبيه عاجل: وصل {liveAlerts.length} طلب جديد الآن!
                </h2>
                <p className="mt-1 text-sm font-semibold text-red-900">
                  {liveAlerts[0].appTitle} · {liveAlerts[0].price} أوقية · الزبون:{' '}
                  {liveAlerts[0].customerName} ({liveAlerts[0].customerPhone})
                </p>
                {liveAlerts[0].fullIdea && (
                  <p className="mt-1.5 text-xs font-medium leading-relaxed text-red-950">
                    الفكرة الكاملة: {liveAlerts[0].fullIdea}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {liveAlerts[0].executionPrompt && (
                <button
                  type="button"
                  onClick={() =>
                    void copyText(
                      `alert_${liveAlerts[0].id}`,
                      liveAlerts[0].executionPrompt || ''
                    )
                  }
                  className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
                >
                  {copiedId === `alert_${liveAlerts[0].id}` ? (
                    <>
                      <Check
                        className="h-4 w-4 text-emerald-400"
                        aria-hidden="true"
                      />
                      <span>تم نسخ الفكرة</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>نسخ الفكرة للتنفيذ</span>
                    </>
                  )}
                </button>
              )}

              <a
                href={formatCustomerWhatsAppUrl(liveAlerts[0])}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#15803D] whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>تواصل بالواتساب</span>
              </a>

              <button
                type="button"
                onClick={onDismissAlerts}
                className="inline-flex min-h-[42px] cursor-pointer items-center justify-center rounded-xl bg-red-700 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-red-800 whitespace-nowrap"
              >
                تم الاطلاع
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Alert Banner for Real App Downloads / Installations */}
      {liveInstallAlerts.length > 0 && (
        <div
          role="status"
          className="mt-5 rounded-2xl border-2 border-[#006233] bg-[#ECFDF5] p-5 shadow-sm"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#006233] text-[#FFC400]">
                <Smartphone className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#004A26]">
                  تنبيه فوري: قام {liveInstallAlerts.length} عميل بتحميل وتثبيت التطبيق الآن!
                </h2>
                <p className="mt-1 text-sm font-bold text-[#09152B]">
                  {liveInstallAlerts[0].deviceLabel || liveInstallAlerts[0].platform}
                  {liveInstallAlerts[0].browser
                    ? ` · ${liveInstallAlerts[0].browser}`
                    : ''}
                  {liveInstallAlerts[0].customerName
                    ? ` · العميل: ${liveInstallAlerts[0].customerName} (${liveInstallAlerts[0].customerPhone || ''})`
                    : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('installs')}
                className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#006233] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#004A26]"
              >
                <Smartphone className="h-4 w-4 text-[#FFC400]" aria-hidden="true" />
                <span>عرض كل التحميلات</span>
              </button>
              {onDismissInstallAlerts && (
                <button
                  type="button"
                  onClick={onDismissInstallAlerts}
                  className="inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-xl border border-[#006233]/30 bg-white px-4 py-2 text-xs font-bold text-[#004A26] transition-colors hover:bg-emerald-50"
                >
                  تم الاطلاع
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Security Alert Strip if Blocked Intruders Exist */}
      {(stats?.security?.securityEvents.length ?? 0) > 0 &&
        activeTab !== 'security' && (
          <div
            role="region"
            aria-label="تنبيهات الحماية والحظر"
            className="mt-5 flex flex-col gap-3 rounded-2xl border border-red-300 bg-red-50/90 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-2.5">
              <ShieldAlert
                className="h-5 w-5 shrink-0 text-red-700"
                aria-hidden="true"
              />
              <p className="text-xs font-extrabold text-red-950 sm:text-sm">
                تم رصد وحظر{' '}
                {stats?.security?.blockedIps.length ?? 0} جهاز مشبوه (آخر
                محاولة: {stats?.security?.securityEvents[0]?.reason})
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('security')}
              className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center justify-center rounded-xl bg-red-700 px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-red-800"
            >
              عرض سجل الحظر والأمان
            </button>
          </div>
        )}

      {/* 5 Compact Summary KPI Cards (Clicking jumps straight to the matching section) */}
      <div className="mt-6 grid grid-cols-2 gap-3.5 lg:grid-cols-5">
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className="cursor-pointer rounded-2xl border border-[#DCE4F0] bg-white p-4 text-right transition-colors hover:border-[#1D4ED8]/50 hover:bg-[#F8FAFF]"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold">طلبات اليوم / الكل</span>
            <ShoppingBag className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#1D4ED8] tabular-nums">
            {stats ? stats.ordersToday : '—'}
            <span className="mr-1.5 text-sm font-bold text-slate-500">
              / {stats?.orders.length ?? 0}
            </span>
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('installs')}
          className="cursor-pointer rounded-2xl border border-[#006233]/35 bg-[#ECFDF5] p-4 text-right transition-colors hover:border-[#006233] hover:bg-[#D1FAE5]/60"
        >
          <div className="flex items-center justify-between text-[#004A26]">
            <span className="text-xs font-bold">حملوا التطبيق (اليوم / الكل)</span>
            <Smartphone className="h-4 w-4 text-[#006233]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#006233] tabular-nums">
            {stats ? visitorMetrics.installsToday : '—'}
            <span className="mr-1.5 text-sm font-bold text-[#047857]">
              / {visitorMetrics.totalInstalls}
            </span>
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('visitors')}
          className="cursor-pointer rounded-2xl border border-[#DCE4F0] bg-white p-4 text-right transition-colors hover:border-[#006233]/50 hover:bg-[#F4FBF7]"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold">زوار اليوم / الإجمالي</span>
            <Eye className="h-4 w-4 text-[#047857]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#047857] tabular-nums">
            {stats ? visitorMetrics.visitsToday : '—'}
            <span className="mr-1.5 text-sm font-bold text-slate-500">
              / {visitorMetrics.totalVisits}
            </span>
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className="cursor-pointer rounded-2xl border border-[#DCE4F0] bg-white p-4 text-right transition-colors hover:border-[#0F2C6B]/40 hover:bg-[#F8FAFF]"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold">العملاء المسجلين</span>
            <Users className="h-4 w-4 text-[#0F2C6B]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#09152B] tabular-nums">
            {stats ? stats.users?.length ?? 0 : '—'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className="col-span-2 cursor-pointer rounded-2xl border border-[#DCE4F0] bg-white p-4 text-right transition-colors hover:border-[#047857]/40 hover:bg-[#F4FBF7] lg:col-span-1"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold">طلبات ومبيعات الشهر</span>
            <Calendar className="h-4 w-4 text-[#047857]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-display text-xl font-extrabold text-[#09152B] tabular-nums sm:text-2xl">
            {stats ? `${stats.ordersThisMonth} طلب` : '—'}
            <span className="mt-0.5 block text-xs font-bold text-[#047857]">
              {stats ? `${monthRevenue.toLocaleString('en-US')} أوقية` : ''}
            </span>
          </p>
        </button>
      </div>

      {/* Dedicated Organized Section Buttons Bar */}
      <nav
        aria-label="أقسام لوحة المدير"
        className="mt-6 rounded-2xl border border-[#DCE4F0] bg-[#F1F5FA] p-2.5"
      >
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-9">
          {sectionButtons.map((sec) => {
            const Icon = sec.icon;
            const isActive = activeTab === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveTab(sec.id)}
                aria-pressed={isActive}
                className={`flex min-h-[58px] cursor-pointer flex-col justify-between rounded-xl border px-3.5 py-2.5 text-right transition-colors ${
                  isActive
                    ? `${sec.accentClass} shadow-xs`
                    : 'border-transparent bg-white text-[#09152B] hover:border-[#CBD5E1] hover:bg-white'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1.5">
                  <span className="flex items-center gap-1.5 font-display text-sm font-extrabold whitespace-nowrap">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{sec.label}</span>
                  </span>
                  {sec.count !== undefined && (
                    <span
                      className={`text-xs font-extrabold tabular-nums ${
                        isActive ? 'text-white/95' : 'text-[#1644C4]'
                      }`}
                    >
                      {sec.count}
                    </span>
                  )}
                </div>
                <span
                  className={`mt-1 truncate text-[11px] font-medium ${
                    isActive ? 'text-white/85' : 'text-slate-500'
                  }`}
                >
                  {sec.subtitle}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* SECTION 1: ORDERS */}
      {activeTab === 'orders' && (
        <div className="mt-6 rounded-2xl border border-[#DCE4F0] bg-white shadow-2xs">
          <div className="flex flex-col gap-4 border-b border-[#DCE4F0] p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#09152B] sm:text-xl">
                  قسم الطلبات ({filteredOrders.length})
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  ابحث أو فلتر حسب الحالة، حدّث مراحل التنفيذ، أو تواصل مباشرة عبر الواتساب.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative w-full sm:w-64">
                  <Search
                    className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="ابحث بالاسم، الهاتف، أو رقم الطلب..."
                    className="min-h-[40px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] pr-9 pl-3 text-xs text-[#09152B] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={!stats || stats.orders.length === 0}
                  className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-[#047857] transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {csvExported ? (
                    <>
                      <Check
                        className="h-4 w-4 text-[#047857]"
                        aria-hidden="true"
                      />
                      <span>تم تصدير CSV</span>
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>تصدير CSV</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  'all',
                  'new',
                  'contacted',
                  'in_progress',
                  'completed',
                  'cancelled',
                ] as const
              ).map((key) => {
                const active = orderStatusFilter === key;
                const label =
                  key === 'all' ? 'الكل' : ORDER_STATUS_META[key].label;
                const cnt = orderCountsByStatus[key] ?? 0;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setOrderStatusFilter(key)}
                    className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap tabular-nums ${
                      active
                        ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                        : 'border-[#DCE4F0] bg-[#F8FAFC] text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {label} ({cnt})
                  </button>
                );
              })}
            </div>
          </div>

          {!stats || filteredOrders.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-slate-600">
              {stats && stats.orders.length > 0
                ? 'لا توجد طلبات مطابقة للبحث أو الحالة المختارة.'
                : 'لا توجد طلبات مسجلة حتى الآن.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {filteredOrders.map((order) => {
                const isExpanded = !!expandedOrderIds[order.id];
                const promptText =
                  order.executionPrompt || order.fullIdea || order.ideaText || '';
                const currentStatus: OrderStatus = order.status || 'new';
                const statusMeta = ORDER_STATUS_META[currentStatus];
                const noteValue =
                  noteDrafts[order.id] ?? order.managerNote ?? '';
                const isConfirmingDelete = confirmDeleteId === order.id;

                return (
                  <article key={order.id} className="p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="font-display text-lg font-extrabold text-[#09152B]">
                            {order.appTitle}
                          </h3>
                          <span
                            className="font-mono text-xs font-bold text-[#1644C4]"
                            dir="ltr"
                          >
                            {order.id}
                          </span>
                          <span className="text-xs font-bold text-slate-400">
                            ·
                          </span>
                          <span
                            className={`text-xs font-extrabold ${
                              currentStatus === 'completed'
                                ? 'text-[#047857]'
                                : currentStatus === 'cancelled'
                                  ? 'text-red-700'
                                  : currentStatus === 'new'
                                    ? 'text-[#1D4ED8]'
                                    : 'text-amber-800'
                            }`}
                          >
                            {statusMeta.label}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500 tabular-nums">
                          {formatArabicDate(order.createdAt)} · الدفع:{' '}
                          <span className="font-semibold text-slate-700">
                            {getPaymentMethodLabel(order.paymentMethod)}
                          </span>
                        </p>
                      </div>

                      <div className="text-left">
                        <span className="block font-display text-xl font-extrabold text-[#047857] tabular-nums">
                          {order.price.toLocaleString('en-US')} أوقية
                        </span>
                        <span className="block text-xs font-semibold text-slate-500 tabular-nums">
                          مدة التسليم: {order.days} يوم
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl bg-[#F4F7FB] p-4 sm:grid-cols-2">
                      <div>
                        <span className="block text-xs text-slate-500">
                          اسم الزبون / المحل
                        </span>
                        <span className="mt-0.5 block text-sm font-bold text-[#09152B]">
                          {order.customerName}
                        </span>
                      </div>
                      <div>
                        <span className="block text-xs text-slate-500">
                          رقم الواتساب
                        </span>
                        <span
                          className="mt-0.5 block text-right text-sm font-bold text-[#1644C4] tabular-nums"
                          dir="ltr"
                        >
                          {order.customerPhone}
                        </span>
                      </div>
                    </div>

                    {/* Manager Order Status & Private Note Controls */}
                    <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-[#DCE4F0] bg-[#FAFBFD] p-3.5 sm:grid-cols-[200px_1fr]">
                      <div>
                        <label
                          htmlFor={`status-${order.id}`}
                          className="mb-1 block text-xs font-bold text-[#09152B]"
                        >
                          تحديث حالة الطلب
                        </label>
                        <select
                          id={`status-${order.id}`}
                          value={currentStatus}
                          disabled={savingOrderId === order.id}
                          onChange={(e) => {
                            const nextStatus = e.target.value as OrderStatus;
                            setSavingOrderId(order.id);
                            void onUpdateOrder(order.id, {
                              status: nextStatus,
                            }).then((ok) => {
                              setSavingOrderId(null);
                              if (ok) {
                                setSavedOrderKey(`st_${order.id}`);
                                setTimeout(() => setSavedOrderKey(null), 1800);
                              }
                            });
                          }}
                          className="min-h-[40px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-bold text-[#09152B] focus:border-[#1D4ED8] focus:outline-none"
                        >
                          {(
                            [
                              'new',
                              'contacted',
                              'in_progress',
                              'completed',
                              'cancelled',
                            ] as const
                          ).map((st) => (
                            <option key={st} value={st}>
                              {ORDER_STATUS_META[st].label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`note-${order.id}`}
                          className="mb-1 block text-xs font-bold text-[#09152B]"
                        >
                          ملاحظة المدير (سرية)
                        </label>
                        <div className="flex gap-2">
                          <input
                            id={`note-${order.id}`}
                            type="text"
                            value={noteValue}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({
                                ...prev,
                                [order.id]: e.target.value,
                              }))
                            }
                            placeholder="مثلا: تم الاتفاق مع الزبون عبر الواتساب، اللون المطلوب أزرق..."
                            className="min-h-[40px] flex-1 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs text-[#09152B] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={savingOrderId === order.id}
                            onClick={() => {
                              setSavingOrderId(order.id);
                              void onUpdateOrder(order.id, {
                                managerNote: noteValue,
                              }).then((ok) => {
                                setSavingOrderId(null);
                                if (ok) {
                                  setSavedOrderKey(`note_${order.id}`);
                                  setTimeout(() => setSavedOrderKey(null), 1800);
                                }
                              });
                            }}
                            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1 rounded-xl border border-[#D5E1F7] bg-[#EEF4FF] px-3 text-xs font-bold text-[#1644C4] transition-colors hover:bg-[#E0EAFF] disabled:opacity-60 whitespace-nowrap"
                          >
                            {savedOrderKey === `note_${order.id}` ||
                            savedOrderKey === `st_${order.id}` ? (
                              <>
                                <Check
                                  className="h-3.5 w-3.5 text-[#047857]"
                                  aria-hidden="true"
                                />
                                <span className="text-[#047857]">تم الحفظ</span>
                              </>
                            ) : (
                              <>
                                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>حفظ</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    {(order.fullIdea || order.ideaText || promptText) && (
                      <div className="mt-4 rounded-2xl border border-[#D5E1F7] bg-[#F3F7FF]/80 p-4 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#0F2C6B]">
                            <Sparkles
                              className="h-4 w-4 text-[#1644C4]"
                              aria-hidden="true"
                            />
                            <span>
                              فكرة التطبيق الكاملة الجاهزة للتنفيذ (للمدير فقط):
                            </span>
                          </p>

                          <button
                            type="button"
                            onClick={() =>
                              void copyText(`order_${order.id}`, promptText)
                            }
                            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#09152B] px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#132952]"
                          >
                            {copiedId === `order_${order.id}` ? (
                              <>
                                <Check
                                  className="h-3.5 w-3.5 text-emerald-400"
                                  aria-hidden="true"
                                />
                                <span>تم نسخ الفكرة كاملة</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>نسخ الفكرة كاملة للتنفيذ</span>
                              </>
                            )}
                          </button>
                        </div>

                        <p className="mt-2.5 leading-relaxed font-medium text-[#09152B]">
                          {order.fullIdea || order.ideaText}
                        </p>

                        {(order.designIdentity || order.editableOnly) && (
                          <p className="mt-2.5 text-xs font-semibold text-slate-700">
                            {order.designIdentity && (
                              <span>الهوية: {order.designIdentity}</span>
                            )}
                            {order.designIdentity && order.editableOnly && (
                              <span className="mx-2 text-slate-400">·</span>
                            )}
                            {order.editableOnly && (
                              <span>التعديل للزبون: {order.editableOnly}</span>
                            )}
                          </p>
                        )}

                        {(order.screens?.length ||
                          order.features?.length ||
                          order.executionPrompt) && (
                          <div className="mt-3 border-t border-blue-200/70 pt-2.5">
                            <button
                              type="button"
                              onClick={() => toggleOrderExpand(order.id)}
                              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-blue-800 hover:text-blue-950"
                            >
                              {isExpanded ? (
                                <>
                                  <ChevronUp
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    إخفاء تفاصيل الشاشات وأمر التنفيذ الجاهز
                                  </span>
                                </>
                              ) : (
                                <>
                                  <ChevronDown
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    عرض كل الشاشات والمميزات وأمر التنفيذ الجاهز
                                  </span>
                                </>
                              )}
                            </button>

                            {isExpanded && (
                              <div className="mt-3 space-y-3 rounded-xl border border-blue-200 bg-white p-4">
                                {order.customerJourney && (
                                  <div>
                                    <h4 className="text-xs font-extrabold text-blue-950">
                                      رحلة الزبون الكاملة خطوة بخطوة:
                                    </h4>
                                    <p className="mt-1 text-xs leading-relaxed text-slate-700">
                                      {order.customerJourney}
                                    </p>
                                  </div>
                                )}

                                {order.ownerDashboard && (
                                  <div>
                                    <h4 className="text-xs font-extrabold text-blue-950">
                                      لوحة تحكم صاحب المشروع:
                                    </h4>
                                    <p className="mt-1 text-xs leading-relaxed text-slate-700">
                                      {order.ownerDashboard}
                                    </p>
                                  </div>
                                )}

                                {order.paymentAndWorkflow && (
                                  <div>
                                    <h4 className="text-xs font-extrabold text-blue-950">
                                      مسار الدفع والتوصيل والواتساب:
                                    </h4>
                                    <p className="mt-1 text-xs leading-relaxed text-slate-700">
                                      {order.paymentAndWorkflow}
                                    </p>
                                  </div>
                                )}

                                {order.screens && order.screens.length > 0 && (
                                  <div>
                                    <h4 className="text-xs font-extrabold text-blue-950">
                                      الشاشات المطلوبة داخل التطبيق:
                                    </h4>
                                    <ul className="mt-1.5 list-disc space-y-1 pr-5 text-xs leading-relaxed text-slate-700">
                                      {order.screens.map((screen, idx) => (
                                        <li key={idx}>{screen}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}

                                {order.features && order.features.length > 0 && (
                                  <div>
                                    <h4 className="text-xs font-extrabold text-blue-950">
                                      المميزات والوظائف الجاهزة:
                                    </h4>
                                    <ul className="mt-1.5 list-disc space-y-1 pr-5 text-xs leading-relaxed text-slate-700">
                                      {order.features.map((feature, idx) => (
                                        <li key={idx}>{feature}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}

                                {order.executionPrompt && (
                                  <div>
                                    <h4 className="text-xs font-extrabold text-emerald-800">
                                      النص الجاهز للتنفيذ المباشر (مخصص باسم{' '}
                                      {order.customerName}):
                                    </h4>
                                    <pre className="mt-1.5 whitespace-pre-wrap rounded-xl bg-slate-950 p-3.5 font-sans text-xs leading-relaxed text-slate-100">
                                      {order.executionPrompt}
                                    </pre>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-red-700">
                            تأكيد حذف هذا الطلب نهائياً؟
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              void onDeleteOrder(order.id).then(() => {
                                setConfirmDeleteId(null);
                              });
                            }}
                            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                          >
                            نعم، احذف
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="inline-flex min-h-[36px] cursor-pointer items-center rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(order.id)}
                          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 bg-red-50/70 px-3 py-1.5 text-xs font-bold text-red-700 transition-colors hover:bg-red-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>حذف</span>
                        </button>
                      )}

                      <a
                        href={formatCustomerWhatsAppUrl(order)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#15803D] sm:text-sm"
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        <span>تواصل مع الزبون بالواتساب</span>
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SECTION 1B: REAL APP DOWNLOADS & INSTALLATIONS */}
      {activeTab === 'installs' && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#006233]/35 bg-[#ECFDF5] p-4 shadow-2xs">
              <div className="flex items-center justify-between text-[#004A26]">
                <span className="text-xs font-bold">إجمالي الذين حمّلوا التطبيق</span>
                <Smartphone className="h-4 w-4 text-[#006233]" aria-hidden="true" />
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold text-[#006233] tabular-nums">
                {visitorMetrics.totalInstalls}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-[#047857]">
                تثبيت حقيقي مسجل تلقائياً
              </p>
            </div>

            <div className="rounded-2xl border border-[#DCE4F0] bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-bold">تحميلات اليوم</span>
                <TrendingUp className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold text-[#1D4ED8] tabular-nums">
                {visitorMetrics.installsToday}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">أجهزة جديدة اليوم</p>
            </div>

            <div className="rounded-2xl border border-[#DCE4F0] bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-bold">هواتف أندرويد / آيفون</span>
                <Smartphone className="h-4 w-4 text-[#006233]" aria-hidden="true" />
              </div>
              <p className="mt-2 font-display text-xl font-extrabold text-[#09152B] tabular-nums">
                {stats?.installBreakdown?.android ?? 0} أندرويد ·{' '}
                {stats?.installBreakdown?.ios ?? 0} آيفون
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">توزيع الهواتف المحمولة</p>
            </div>

            <div className="rounded-2xl border border-[#DCE4F0] bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-bold">أجهزة الكمبيوتر</span>
                <Monitor className="h-4 w-4 text-[#0F2C6B]" aria-hidden="true" />
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold text-[#09152B] tabular-nums">
                {(stats?.installBreakdown?.desktop ?? 0) +
                  (stats?.installBreakdown?.other ?? 0)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">ويندوز / ماك / أخرى</p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#006233]/25 bg-white shadow-2xs">
            <div className="flex flex-col gap-3 border-b border-[#DCE4F0] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#09152B]">
                  سجل العملاء الذين حمّلوا التطبيق على أجهزتهم ({filteredInstalls.length})
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  يُسجَّل كل تحميل أو تثبيت تلقائياً وبشكل حقيقي مع نوع الهاتف، المتصفح، وعدد مرات فتح التطبيق.
                </p>
              </div>

              <div className="relative w-full sm:w-64">
                <Search
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={installSearch}
                  onChange={(e) => setInstallSearch(e.target.value)}
                  placeholder="ابحث بالجهاز، العميل، أو المتصفح..."
                  className="min-h-[40px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] pr-9 pl-3 text-xs text-[#09152B] placeholder:text-slate-400 focus:border-[#006233] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {filteredInstalls.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-slate-600">
                {stats?.recentInstalls && stats.recentInstalls.length > 0
                  ? 'لا توجد نتائج مطابقة للبحث.'
                  : 'لم يقم أي عميل بتثبيت التطبيق على جهازه بعد — فور تثبيته سيظهر هنا فوراً.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                    <tr>
                      <th className="px-4 py-3">#</th>
                      <th className="px-4 py-3">الجهاز والنظام</th>
                      <th className="px-4 py-3">العميل / الشبكة</th>
                      <th className="px-4 py-3">طريقة التثبيت</th>
                      <th className="px-3 py-3">مرات الفتح</th>
                      <th className="px-4 py-3">تاريخ التثبيت</th>
                      {onDeleteInstall && <th className="px-3 py-3">حذف</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredInstalls.map((inst, idx) => {
                      const methodLabel =
                        inst.method === 'native_prompt'
                          ? 'تثبيت مباشر بضغطة'
                          : inst.method === 'browser_menu'
                            ? 'من قائمة المتصفح'
                            : 'تشغيل من الشاشة الرئيسية';
                      const confirming = confirmDeleteInstallId === inst.id;
                      return (
                        <tr key={inst.id} className="hover:bg-emerald-50/35">
                          <td className="px-4 py-3 font-bold text-[#006233] tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-bold text-[#09152B]">
                              {inst.deviceLabel || inst.platform}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {[inst.browser, inst.screen]
                                .filter(Boolean)
                                .join(' · ') || inst.platform}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            {inst.customerName ? (
                              <div>
                                <p className="font-bold text-[#09152B]">
                                  {inst.customerName}
                                </p>
                                <p
                                  className="font-mono text-[11px] font-bold text-[#1644C4]"
                                  dir="ltr"
                                >
                                  {inst.customerPhone}
                                </p>
                              </div>
                            ) : (
                              <div>
                                <p className="font-semibold text-slate-700">
                                  مستخدم جديد
                                </p>
                                {inst.ipMask && (
                                  <p
                                    className="font-mono text-[10px] text-slate-400"
                                    dir="ltr"
                                  >
                                    {inst.ipMask}
                                  </p>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-[#006233]">
                              {methodLabel}
                            </span>
                          </td>
                          <td className="px-3 py-3 font-extrabold text-[#1D4ED8] tabular-nums">
                            {inst.launchCount || 1}×
                          </td>
                          <td className="px-4 py-3 text-slate-600 tabular-nums whitespace-nowrap">
                            <p className="font-bold text-[#09152B]">
                              {formatArabicDate(inst.createdAt)}
                            </p>
                            {inst.lastActiveAt &&
                              inst.lastActiveAt !== inst.createdAt && (
                                <p className="text-[10px] text-slate-400">
                                  آخر فتح: {formatArabicDate(inst.lastActiveAt)}
                                </p>
                              )}
                          </td>
                          {onDeleteInstall && (
                            <td className="px-3 py-3 whitespace-nowrap">
                              {confirming ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setConfirmDeleteInstallId(null);
                                      void onDeleteInstall(inst.id);
                                    }}
                                    className="cursor-pointer rounded-lg bg-red-600 px-2 py-1 text-[11px] font-bold text-white"
                                  >
                                    تأكيد
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteInstallId(null)}
                                    className="cursor-pointer rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-600"
                                  >
                                    إلغاء
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteInstallId(inst.id)}
                                  aria-label="حذف السجل"
                                  className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 2: VISITORS & ANALYTICS */}
      {activeTab === 'visitors' && (
        <div className="mt-6 space-y-6">
          {/* Visitors & App Installs KPI Strip */}
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-5">
            <div className="rounded-2xl border border-[#DCE4F0] bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-bold">زوار اليوم</span>
                <Eye className="h-4 w-4 text-[#006233]" aria-hidden="true" />
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold text-[#006233] tabular-nums">
                {visitorMetrics.visitsToday}
              </p>
            </div>

            <div className="rounded-2xl border border-[#DCE4F0] bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-bold">زوار آخر 7 أيام</span>
                <Calendar className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold text-[#09152B] tabular-nums">
                {visitorMetrics.visits7Days}
              </p>
            </div>

            <div className="rounded-2xl border border-[#DCE4F0] bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-bold">إجمالي الزوار</span>
                <Users className="h-4 w-4 text-[#0F2C6B]" aria-hidden="true" />
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold text-[#09152B] tabular-nums">
                {visitorMetrics.totalVisits}
              </p>
            </div>

            <div className="rounded-2xl border border-[#006233]/30 bg-[#ECFDF5] p-4 shadow-2xs">
              <div className="flex items-center justify-between text-[#004A26]">
                <span className="text-xs font-bold">ثبتوا التطبيق</span>
                <Smartphone
                  className="h-4 w-4 text-[#006233]"
                  aria-hidden="true"
                />
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold text-[#006233] tabular-nums">
                {visitorMetrics.totalInstalls}
                <span className="mr-1.5 text-xs font-bold text-[#047857]">
                  (اليوم {visitorMetrics.installsToday})
                </span>
              </p>
            </div>

            <div className="col-span-2 rounded-2xl border border-[#DCE4F0] bg-white p-4 shadow-2xs lg:col-span-1">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-bold">نسبة التحويل إلى طلب</span>
                <TrendingUp
                  className="h-4 w-4 text-[#047857]"
                  aria-hidden="true"
                />
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold text-[#047857] tabular-nums">
                {visitorMetrics.conversionRate}%
              </p>
            </div>
          </div>

          {/* Interactive Charts inside dedicated Visitors Section */}
          <ManagerAnalyticsCharts
            dailyStats={stats?.dailyStats}
            loading={loading}
          />

          {/* Daily Breakdown Table + Recent Visitor Activity Log */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Daily Table */}
            <div className="rounded-2xl border border-[#DCE4F0] bg-white shadow-2xs">
              <div className="border-b border-[#DCE4F0] px-5 py-4">
                <h2 className="font-display text-base font-extrabold text-[#09152B]">
                  جدول الزوار والطلبات اليومي (آخر 14 يوم)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  ملخص رقمي دقيق لكل يوم مرتباً من الأحدث للأقدم.
                </p>
              </div>
              {!stats?.dailyStats || stats.dailyStats.length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-slate-500">
                  لا توجد إحصائيات يومية بعد.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                      <tr>
                        <th className="px-4 py-3">اليوم</th>
                        <th className="px-3 py-3">الزوار</th>
                        <th className="px-3 py-3">التثبيتات</th>
                        <th className="px-3 py-3">الطلبات</th>
                        <th className="px-3 py-3">الأفكار</th>
                        <th className="px-4 py-3">المبيعات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {[...stats.dailyStats].reverse().map((row) => (
                        <tr key={row.dateKey} className="hover:bg-slate-50/70">
                          <td className="px-4 py-2.5 font-bold text-[#09152B]">
                            {row.label}
                          </td>
                          <td className="px-3 py-2.5 font-extrabold text-[#1D4ED8]">
                            {row.visits}
                          </td>
                          <td className="px-3 py-2.5 font-extrabold text-[#006233]">
                            {row.installs ?? 0}
                          </td>
                          <td className="px-3 py-2.5 font-extrabold text-[#047857]">
                            {row.orders}
                          </td>
                          <td className="px-3 py-2.5 font-semibold text-amber-700">
                            {row.ideas}
                          </td>
                          <td className="px-4 py-2.5 font-bold text-[#09152B]">
                            {row.revenue.toLocaleString('en-US')} أوقية
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Recent Visits Log */}
            <div className="rounded-2xl border border-[#DCE4F0] bg-white shadow-2xs">
              <div className="border-b border-[#DCE4F0] px-5 py-4">
                <h2 className="font-display text-base font-extrabold text-[#09152B]">
                  سجل أحدث الزيارات للمتجر
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  آخر {stats?.recentVisits?.length ?? 0} زيارة مسجلة بالتاريخ والساعة.
                </p>
              </div>
              {!stats?.recentVisits || stats.recentVisits.length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-slate-500">
                  لم تُسجل زيارات فردية حديثة بعد.
                </div>
              ) : (
                <div className="max-h-[420px] divide-y divide-slate-100 overflow-y-auto">
                  {stats.recentVisits.map((visit, index) => (
                    <div
                      key={visit.id}
                      className="flex items-center justify-between gap-3 px-5 py-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF5] font-bold text-[#006233] tabular-nums">
                          {index + 1}
                        </span>
                        <div>
                          <p className="font-bold text-[#09152B]">
                            زائر دخل إلى المتجر
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {formatArabicDayOnly(visit.createdAt)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 font-bold text-slate-600 tabular-nums whitespace-nowrap">
                        <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        <span>{formatArabicDate(visit.createdAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent App Installations Log */}
          <div className="rounded-2xl border border-[#006233]/25 bg-white shadow-2xs">
            <div className="flex items-center justify-between border-b border-[#DCE4F0] px-5 py-4">
              <div>
                <h2 className="font-display text-base font-extrabold text-[#09152B]">
                  سجل تثبيتات التطبيق على الهواتف ({visitorMetrics.totalInstalls})
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  كل عميل ثبّت التطبيق على هاتفه يظهر هنا تلقائياً بنوع الجهاز والوقت.
                </p>
              </div>
              <Smartphone
                className="h-5 w-5 text-[#006233]"
                aria-hidden="true"
              />
            </div>

            {!stats?.recentInstalls || stats.recentInstalls.length === 0 ? (
              <div className="px-5 py-10 text-center text-sm text-slate-500">
                لم يثبّت أي عميل التطبيق على شاشة هاتفه بعد.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {stats.recentInstalls.map((inst, index) => (
                  <div
                    key={inst.id}
                    className="flex items-center justify-between gap-3 px-5 py-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF5] font-bold text-[#006233] tabular-nums">
                        {index + 1}
                      </span>
                      <div>
                        <p className="font-bold text-[#09152B]">
                          {inst.deviceLabel || inst.platform}
                          {inst.browser ? ` · ${inst.browser}` : ''}
                          {inst.customerName ? ` — ${inst.customerName}` : ''}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {formatArabicDayOnly(inst.createdAt)} · مرات الفتح:{' '}
                          {inst.launchCount || 1}×
                        </p>
                      </div>
                    </div>
                    <span className="font-bold text-slate-600 tabular-nums whitespace-nowrap">
                      {formatArabicDate(inst.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 3: REGISTERED CUSTOMERS */}
      {activeTab === 'users' && (
        <div className="mt-6 rounded-2xl border border-[#DCE4F0] bg-white shadow-2xs">
          <div className="flex flex-col gap-3 border-b border-[#DCE4F0] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#09152B]">
                قسم العملاء المسجلين ({filteredUsers.length})
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                العملاء الذين أنشأوا حساباً بالاسم ورقم الهاتف لمتابعة طلباتهم.
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="ابحث باسم العميل أو الهاتف..."
                className="min-h-[40px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] pr-9 pl-3 text-xs text-[#09152B] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {!stats?.users || filteredUsers.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-slate-600">
              {stats?.users && stats.users.length > 0
                ? 'لا يوجد عميل مطابق لبحثك.'
                : 'لم يسجل أي عميل حساباً بعد.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-5 py-3">الاسم</th>
                    <th className="px-4 py-3">رقم الهاتف</th>
                    <th className="px-4 py-3">الطلبات المسجلة</th>
                    <th className="px-4 py-3">تاريخ التسجيل</th>
                    {onDeleteUser && <th className="px-4 py-3">إجراء</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((usr) => {
                    const confirmingUser = confirmDeleteUserId === usr.id;
                    return (
                      <tr key={usr.id} className="hover:bg-blue-50/30">
                        <td className="px-5 py-3.5 font-bold text-[#09152B]">
                          {usr.name}
                        </td>
                        <td
                          className="px-4 py-3.5 text-right font-mono text-xs font-bold text-[#1644C4] tabular-nums"
                          dir="ltr"
                        >
                          {usr.phone}
                        </td>
                        <td className="px-4 py-3.5 font-bold text-[#047857] tabular-nums">
                          {usr.ordersCount}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                          {formatArabicDate(usr.createdAt)}
                        </td>
                        {onDeleteUser && (
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            {confirmingUser ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    void onDeleteUser(usr.id).then(() => {
                                      setConfirmDeleteUserId(null);
                                    });
                                  }}
                                  className="cursor-pointer rounded-lg bg-red-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-red-700"
                                >
                                  تأكيد
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteUserId(null)}
                                  className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-50"
                                >
                                  إلغاء
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteUserId(usr.id)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700 hover:bg-red-100"
                              >
                                <Trash2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>حذف</span>
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SECTION 4: CUSTOM IDEAS WRITTEN IN "اطلب تطبيقك" */}
      {activeTab === 'ideas' && (
        <div className="mt-6 rounded-2xl border border-[#DCE4F0] bg-white shadow-2xs">
          <div className="flex flex-col gap-3 border-b border-[#DCE4F0] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#09152B]">
                أفكار الزبائن في خانة «اطلب تطبيقك» ({filteredIdeas.length})
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(
                  [
                    {id: 'all', label: 'الكل'},
                    {id: 'ordered', label: 'تم تأكيد الطلب'},
                    {id: 'quote_only', label: 'استفسار سعر فقط'},
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setIdeaFilter(tab.id)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors ${
                      ideaFilter === tab.id
                        ? 'border-[#B45309] bg-[#B45309] text-white'
                        : 'border-[#DCE4F0] bg-[#F8FAFC] text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={ideaSearch}
                onChange={(e) => setIdeaSearch(e.target.value)}
                placeholder="ابحث داخل الأفكار..."
                className="min-h-[40px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] pr-9 pl-3 text-xs text-[#09152B] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {!stats || filteredIdeas.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-slate-600">
              {stats && stats.ideas.length > 0
                ? 'لا توجد أفكار مطابقة للفلتر أو البحث.'
                : 'لم يكتب أي زبون فكرة في خانة «اطلب تطبيقك» بعد.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-5 py-3">الفكرة المكتوبة</th>
                    <th className="px-4 py-3">السعر</th>
                    <th className="px-4 py-3">المدة</th>
                    <th className="px-4 py-3">الحالة</th>
                    <th className="px-4 py-3">التاريخ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredIdeas.map((item) => (
                    <tr key={item.id} className="hover:bg-blue-50/30">
                      <td className="max-w-md px-5 py-3.5 font-medium text-slate-900">
                        {item.idea}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-emerald-700 tabular-nums whitespace-nowrap">
                        {item.price.toLocaleString('en-US')} أوقية
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 tabular-nums whitespace-nowrap">
                        {item.days} يوم
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`text-xs font-bold ${
                            item.ordered ? 'text-emerald-700' : 'text-slate-600'
                          }`}
                        >
                          {item.ordered ? 'تم الطلب' : 'حساب سعر فقط'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatArabicDate(item.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SECTION 5: DYNAMIC PROMO, OWNER SECURITY & 30 APPS PRICING EDITOR */}
      {activeTab === 'pricing' && (
        <div className="mt-6 space-y-6">
          {/* Secret Manager Passcode Settings */}
          <div className="rounded-2xl border border-[#DCE4F0] bg-white p-5 shadow-2xs sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE4F0] pb-4">
              <div>
                <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-[#09152B]">
                  <Lock className="h-5 w-5 text-[#1D4ED8]" aria-hidden="true" />
                  <span>الرمز السري للدخول عبر خانة «تتبع حالة طلبك»</span>
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  اكتب هذا الرمز في خانة تتبع الطلب واضغط بحث للوصول مباشرة إلى صفحة المدير السرية.
                </p>
              </div>
            </div>

            {passcodeManagedByEnv ? (
              <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
                الرمز السري مُدار حالياً عبر إعدادات الأسرار (ADMIN_TRACK_CODE).
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="max-w-md">
                  <label className="mb-1 block text-xs font-bold text-[#09152B]">
                    تعيين رمز سري جديد (6 أحرف أو أرقام على الأقل)
                  </label>
                  <input
                    type="password"
                    dir="ltr"
                    value={newPasscodeDraft}
                    onChange={(e) => setNewPasscodeDraft(e.target.value)}
                    placeholder="أدخل الرمز السري الجديد"
                    className="min-h-[42px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-right font-mono text-sm font-bold text-[#09152B] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                  />
                </div>

                {passcodeError && (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                    {passcodeError}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={savingPasscode || !onUpdatePasscode}
                    onClick={() => {
                      if (!onUpdatePasscode) return;
                      setPasscodeError('');
                      setPasscodeMessage('');
                      setSavingPasscode(true);
                      void onUpdatePasscode(newPasscodeDraft).then((res) => {
                        setSavingPasscode(false);
                        if (!res.ok) {
                          setPasscodeError(res.error || 'تعذر الحفظ');
                          return;
                        }
                        setNewPasscodeDraft('');
                        setPasscodeMessage('تم تحديث الرمز السري بنجاح');
                        setTimeout(() => setPasscodeMessage(''), 3000);
                      });
                    }}
                    className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-[#006233] px-4 py-2 font-display text-xs font-bold text-white transition-colors hover:bg-[#004A26] disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {savingPasscode ? 'جاري الحفظ...' : 'حفظ الرمز السري الجديد'}
                    </span>
                  </button>

                  {passcodeMessage && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#047857]">
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>{passcodeMessage}</span>
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Promo Campaign Editor */}
          <div className="rounded-2xl border border-[#DCE4F0] bg-white p-5 shadow-2xs sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE4F0] pb-4">
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#09152B]">
                  إدارة عرض الخصم العلوي
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  شغّل العرض أو أوقفه أو عدّل قيمة الخصم وعدد الأيام فوراً لكل الزوار.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#DCE4F0] bg-[#F4F7FB] px-3.5 py-2 text-xs font-bold text-[#09152B]">
                <input
                  type="checkbox"
                  checked={promoEnabled}
                  onChange={(e) => setPromoEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[#1D4ED8]"
                />
                <span>{promoEnabled ? 'العرض مفعل' : 'العرض متوقف'}</span>
              </label>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#09152B]">
                  عنوان العرض
                </label>
                <input
                  type="text"
                  value={promoTitle}
                  onChange={(e) => setPromoTitle(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-sm text-[#09152B] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#09152B]">
                  وصف العرض
                </label>
                <input
                  type="text"
                  value={promoSubtitle}
                  onChange={(e) => setPromoSubtitle(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-sm text-[#09152B] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#09152B]">
                  قيمة الخصم (أوقية)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={promoDiscount}
                  onChange={(e) => setPromoDiscount(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-sm font-bold text-[#09152B] tabular-nums focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#09152B]">
                  مدة العرض من الآن (بالأيام)
                </label>
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={promoDurationDays}
                  onChange={(e) => setPromoDurationDays(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-sm font-bold text-[#09152B] tabular-nums focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={savingPromo}
                onClick={() => {
                  const discountNum = Math.max(0, Number(promoDiscount) || 0);
                  const daysNum = Math.min(
                    90,
                    Math.max(1, Number(promoDurationDays) || 3)
                  );
                  setSavingPromo(true);
                  void onUpdatePromo({
                    enabled: promoEnabled,
                    title: promoTitle,
                    subtitle: promoSubtitle,
                    discountAmount: discountNum,
                    durationDays: daysNum,
                  }).then((ok) => {
                    setSavingPromo(false);
                    if (ok) {
                      setPromoSavedBanner(true);
                      setTimeout(() => setPromoSavedBanner(false), 2400);
                    }
                  });
                }}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-l from-[#1D4ED8] to-[#1E3A8A] px-5 py-2.5 font-display text-sm font-bold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>{savingPromo ? 'جاري الحفظ...' : 'حفظ وتطبيق العرض'}</span>
              </button>

              {promoSavedBanner && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#047857]">
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>تم تحديث العرض في المتجر فوراً</span>
                </span>
              )}
            </div>
          </div>

          {/* 30 Ready Apps Price & Delivery Days Editor */}
          <div className="rounded-2xl border border-[#DCE4F0] bg-white p-5 shadow-2xs sm:p-6">
            <div className="flex flex-col gap-3 border-b border-[#DCE4F0] pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#09152B]">
                  تعديل أسعار ومدة تسليم التطبيقات الـ 30
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  أي تعديل تحفظه هنا يظهر مباشرة للزبائن في المتجر.
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={pricingSearch}
                  onChange={(e) => setPricingSearch(e.target.value)}
                  placeholder="ابحث عن تطبيق..."
                  className="min-h-[40px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] pr-9 pl-3 text-xs text-[#09152B] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 divide-y divide-slate-100">
              {filteredPricingApps.map((app) => {
                const draft = appPriceDrafts[app.id] || {
                  price: String(app.price),
                  days: String(app.days),
                };
                const hasOverride = Boolean(stats?.appOverrides?.[app.id]);
                const isSaving = savingAppId === app.id;
                const isSaved = savedAppId === app.id;

                return (
                  <div
                    key={app.id}
                    className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-display text-sm font-extrabold text-[#09152B]">
                        {app.name}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        الحالي: {app.price.toLocaleString('en-US')} أوقية ·{' '}
                        {app.timeLabel}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1.5">
                        <label className="text-[11px] font-semibold text-slate-500">
                          السعر:
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={500}
                          value={draft.price}
                          onChange={(e) =>
                            setAppPriceDrafts((prev) => ({
                              ...prev,
                              [app.id]: {...draft, price: e.target.value},
                            }))
                          }
                          className="min-h-[38px] w-28 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 text-xs font-bold text-[#09152B] tabular-nums focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center gap-1.5">
                        <label className="text-[11px] font-semibold text-slate-500">
                          الأيام:
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={60}
                          value={draft.days}
                          onChange={(e) =>
                            setAppPriceDrafts((prev) => ({
                              ...prev,
                              [app.id]: {...draft, days: e.target.value},
                            }))
                          }
                          className="min-h-[38px] w-16 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 text-xs font-bold text-[#09152B] tabular-nums focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                        />
                      </div>

                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => {
                          const p = Math.max(0, Number(draft.price) || 0);
                          const d = Math.min(
                            60,
                            Math.max(1, Number(draft.days) || 1)
                          );
                          setSavingAppId(app.id);
                          void onSaveAppOverride(app.id, p, d).then((ok) => {
                            setSavingAppId(null);
                            if (ok) {
                              setSavedAppId(app.id);
                              setTimeout(() => setSavedAppId(null), 1800);
                            }
                          });
                        }}
                        className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-xl border border-[#D5E1F7] bg-[#EEF4FF] px-3 text-xs font-bold text-[#1644C4] hover:bg-[#E0EAFF] disabled:opacity-60"
                      >
                        {isSaved ? (
                          <>
                            <Check
                              className="h-3.5 w-3.5 text-[#047857]"
                              aria-hidden="true"
                            />
                            <span className="text-[#047857]">تم</span>
                          </>
                        ) : (
                          <span>حفظ</span>
                        )}
                      </button>

                      {hasOverride && (
                        <button
                          type="button"
                          onClick={() => {
                            void onResetAppOverride(app.id).then(() => {
                              setAppPriceDrafts((prev) => {
                                const copy = {...prev};
                                delete copy[app.id];
                                return copy;
                              });
                            });
                          }}
                          title="إرجاع للسعر الأصلي"
                          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                        >
                          <RotateCcw
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>افتراضي</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 6: SECRET FULL BLUEPRINTS FOR ALL 30 APPS (MANAGER ONLY) */}
      {activeTab === 'blueprints' && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-[#006233]/25 bg-[#ECFDF5] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="flex items-center gap-1.5 text-sm font-extrabold text-[#004A26]">
                <Lock className="h-4 w-4 text-[#006233]" aria-hidden="true" />
                <span>
                  الوصف والأفكار الكاملة للـ 30 تطبيقاً — مخفية عن الزبائن وللمدير فقط
                </span>
              </p>
              <p className="mt-1 text-xs font-medium text-[#065F46]">
                كل تطبيق يحتوي على الفكرة الكاملة، رحلة الزبون، لوحة صاحب المشروع، الدفع والتوصيل، وجميع الشاشات والمميزات كاملةً دون اختصار.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={blueprintSearch}
                onChange={(e) => setBlueprintSearch(e.target.value)}
                placeholder="ابحث في الـ 30 تطبيق..."
                className="min-h-[42px] w-full rounded-xl border border-[#006233]/25 bg-white pr-9 pl-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#006233] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {filteredBlueprints.map((bp) => {
              const showFullPrompt = !!expandedPromptIds[bp.id];
              return (
                <article
                  key={bp.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                      <div>
                        <h3 className="font-display text-lg font-extrabold text-[#09152B]">
                          {bp.number}. {bp.name}
                        </h3>
                        <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                          <Palette
                            className="h-3.5 w-3.5 text-[#006233]"
                            aria-hidden="true"
                          />
                          <span>{bp.designIdentity}</span>
                        </p>
                      </div>
                      <div className="text-left text-xs font-bold text-[#047857] tabular-nums whitespace-nowrap">
                        {bp.price.toLocaleString('en-US')} أوقية ·{' '}
                        <span className="text-[#09152B]">{bp.timeLabel}</span>
                      </div>
                    </div>

                    <div className="mt-3.5 space-y-3.5 text-sm">
                      <div>
                        <h4 className="text-xs font-extrabold text-[#004A26]">
                          1. الفكرة والرؤية الكاملة للتطبيق:
                        </h4>
                        <p className="mt-1 leading-relaxed text-slate-800">
                          {bp.fullIdea}
                        </p>
                      </div>

                      {bp.customerJourney && (
                        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/45 p-3.5">
                          <h4 className="text-xs font-extrabold text-[#004A26]">
                            2. رحلة الزبون داخل التطبيق (خطوة بخطوة):
                          </h4>
                          <p className="mt-1 text-xs leading-relaxed text-slate-800">
                            {bp.customerJourney}
                          </p>
                        </div>
                      )}

                      {bp.ownerDashboard && (
                        <div className="rounded-xl border border-amber-200/80 bg-amber-50/45 p-3.5">
                          <h4 className="text-xs font-extrabold text-amber-950">
                            3. لوحة تحكم صاحب المشروع (المشتري):
                          </h4>
                          <p className="mt-1 text-xs leading-relaxed text-slate-800">
                            {bp.ownerDashboard}
                          </p>
                        </div>
                      )}

                      {bp.paymentAndWorkflow && (
                        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
                          <h4 className="text-xs font-extrabold text-[#09152B]">
                            4. آلية الدفع والتوصيل والتنسيق:
                          </h4>
                          <p className="mt-1 text-xs leading-relaxed text-slate-800">
                            {bp.paymentAndWorkflow}
                          </p>
                        </div>
                      )}

                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5">
                        <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-blue-950">
                          <Layers
                            className="h-3.5 w-3.5 text-blue-700"
                            aria-hidden="true"
                          />
                          <span>
                            5. الشاشات والأقسام الكاملة ({bp.screens.length}{' '}
                            شاشات):
                          </span>
                        </h4>
                        <ul className="mt-2 list-disc space-y-1.5 pr-4 text-xs leading-relaxed text-slate-700">
                          {bp.screens.map((screen, idx) => (
                            <li key={idx}>{screen}</li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h4 className="text-xs font-extrabold text-blue-950">
                          6. جميع المميزات والوظائف التقنية (
                          {bp.features.length}):
                        </h4>
                        <ul className="mt-1.5 list-disc space-y-1 pr-4 text-xs leading-relaxed text-slate-700">
                          {bp.features.map((feat, idx) => (
                            <li key={idx}>{feat}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="rounded-xl bg-blue-50/80 px-3.5 py-2.5 text-xs">
                        <span className="font-extrabold text-blue-950">
                          7. ما يتم تعديله للزبون عند التسليم:{' '}
                        </span>
                        <span className="font-semibold text-blue-800">
                          {bp.editableOnly}
                        </span>
                      </div>

                      {showFullPrompt && (
                        <div className="rounded-xl border border-slate-300 bg-slate-950 p-3.5">
                          <p className="mb-1.5 text-[11px] font-bold text-emerald-400">
                            النص الكامل المجمّع للنسخ والتنفيذ الفوري:
                          </p>
                          <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-100">
                            {bp.executionPrompt}
                          </pre>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                    <button
                      type="button"
                      onClick={() => togglePromptPreview(bp.id)}
                      className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      {showFullPrompt ? (
                        <>
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>إخفاء النص المجمّع</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>عرض النص المجمّع للتنفيذ</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => void copyText(bp.id, bp.executionPrompt)}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#006233] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#004A26]"
                    >
                      {copiedId === bp.id ? (
                        <>
                          <Check
                            className="h-4 w-4 text-[#FFC400]"
                            aria-hidden="true"
                          />
                          <span>تم نسخ الوصف والفكرة كاملة</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" aria-hidden="true" />
                          <span>نسخ الوصف والفكرة كاملة</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 7: SAVED COMPANY VIDEO ADS & OPTIONAL DESIGN TOOLS */}
      {activeTab === 'ads' && (
        <div className="mt-6 space-y-6">
          <div className="rounded-2xl border border-[#006233]/25 bg-white p-5 shadow-2xs sm:p-6">
            <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#006233]">
                  <Star className="h-4 w-4 fill-[#FFC400] text-[#D97706]" aria-hidden="true" />
                  <span>مكتبة الإعلانات المحفوظة — شركة موريتانيا للتطبيقات</span>
                </p>
                <h2 className="mt-1 font-display text-lg font-extrabold text-[#09152B] sm:text-xl">
                  فيديوهات الإعلانات المعتمدة والمحفوظة
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  إعلان النبض الموريتاني (30 ثانية) وإعلان الموشن جرافيك (40 ثانية) محفوظان في المقدمة للمشاهدة والتحميل الفوري بصيغة MP4.
                </p>
              </div>

              {savedAdsList.some((a) => a.archived) && (
                <button
                  type="button"
                  onClick={() => setShowArchivedAds((prev) => !prev)}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {showArchivedAds ? 'إخفاء المؤرشفة' : 'عرض الإعلانات المخفية'}
                  </span>
                </button>
              )}
            </div>

            <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
              {savedAdsList
                .filter((ad) => (showArchivedAds ? true : !ad.archived))
                .map((ad) => {
                  const shareUrl =
                    typeof window !== 'undefined'
                      ? `${window.location.origin}${ad.interactiveUrl}`
                      : ad.interactiveUrl;
                  return (
                    <article
                      key={ad.id}
                      className={`flex flex-col justify-between rounded-2xl border p-4 transition-shadow ${
                        ad.favorite
                          ? 'border-[#006233]/40 bg-[#F4FBF7] shadow-sm'
                          : 'border-[#DCE4F0] bg-white'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${
                              ad.favorite
                                ? 'bg-[#006233] text-[#FFC400]'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {ad.favorite && (
                              <Star className="h-3 w-3 fill-[#FFC400]" aria-hidden="true" />
                            )}
                            <span>{ad.badge}</span>
                          </span>
                          <span className="text-[11px] font-bold text-slate-500">
                            {ad.durationLabel} · {ad.formatLabel}
                          </span>
                        </div>

                        <div className="mt-3.5 flex justify-center">
                          <video
                            controls
                            playsInline
                            preload="metadata"
                            src={ad.videoUrl}
                            className="aspect-[9/16] w-full max-w-[230px] rounded-2xl border border-slate-200 bg-black shadow-xs"
                          />
                        </div>

                        <h3 className="mt-3.5 font-display text-base font-extrabold text-[#09152B]">
                          {ad.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          {ad.subtitle}
                        </p>
                      </div>

                      <div className="mt-4 space-y-2 border-t border-slate-200/70 pt-3.5">
                        <a
                          href={ad.downloadUrl}
                          download
                          className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#006233] px-4 py-2 font-display text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-[#004A26]"
                        >
                          <Download className="h-4 w-4 text-[#FFC400]" aria-hidden="true" />
                          <span>تحميل الفيديو MP4 ({ad.durationLabel})</span>
                        </a>

                        <div className="grid grid-cols-2 gap-2">
                          <a
                            href={ad.interactiveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#DCE4F0] bg-white px-3 py-1.5 text-xs font-bold text-[#09152B] hover:bg-slate-50"
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>فتح العرض</span>
                          </a>

                          <button
                            type="button"
                            onClick={() => void copyText(`ad_${ad.id}`, shareUrl)}
                            className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#DCE4F0] bg-white px-3 py-1.5 text-xs font-bold text-[#09152B] hover:bg-slate-50"
                          >
                            {copiedId === `ad_${ad.id}` ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-[#006233]" aria-hidden="true" />
                                <span>تم النسخ</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>نسخ الرابط</span>
                              </>
                            )}
                          </button>
                        </div>

                        {onUpdateSavedAd && (
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                void onUpdateSavedAd(ad.id, {favorite: !ad.favorite})
                              }
                              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                                ad.favorite
                                  ? 'bg-amber-100 text-amber-900'
                                  : 'bg-slate-100 text-slate-600 hover:bg-amber-50'
                              }`}
                            >
                              <Star
                                className={`h-3 w-3 ${ad.favorite ? 'fill-amber-500 text-amber-600' : ''}`}
                                aria-hidden="true"
                              />
                              <span>
                                {ad.favorite ? 'مثبت في المفضلة' : 'حفظ كمفضل'}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                void onUpdateSavedAd(ad.id, {archived: !ad.archived})
                              }
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                            >
                              {ad.archived ? (
                                <>
                                  <ArchiveRestore className="h-3 w-3" aria-hidden="true" />
                                  <span>استرجاع</span>
                                </>
                              ) : (
                                <>
                                  <Archive className="h-3 w-3" aria-hidden="true" />
                                  <span>إخفاء</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
            </div>
          </div>

          <div className="rounded-2xl border border-[#DCE4F0] bg-white p-4">
            <button
              type="button"
              onClick={() => setShowLegacyAdTools((prev) => !prev)}
              className="flex w-full cursor-pointer items-center justify-between text-right text-xs font-bold text-slate-600 hover:text-[#09152B]"
            >
              <span className="flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <span>أدوات التصميم الثابتة الإضافية (اختياري)</span>
              </span>
              {showLegacyAdTools ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            {showLegacyAdTools && <ManagerAdStudio />}
          </div>
        </div>
      )}

      {/* SECTION 8: SECURITY, TRUSTED DEVICE LOCK & INTRUDER BLOCKLIST */}
      {activeTab === 'security' && (
        <div className="mt-6 space-y-6">
          {/* Card 1: Trusted Device Lock (Instant Block on Unknown Device Entering Code) */}
          <div className="rounded-2xl border border-[#DCE4F0] bg-white p-5 shadow-2xs sm:p-6">
            <div className="flex flex-col gap-4 border-b border-[#DCE4F0] pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                    stats?.security?.deviceLockEnabled
                      ? 'bg-emerald-100 text-[#047857]'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {stats?.security?.deviceLockEnabled ? (
                    <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                  ) : (
                    <ShieldAlert className="h-6 w-6" aria-hidden="true" />
                  )}
                </span>
                <div>
                  <h2 className="font-display text-lg font-extrabold text-[#09152B]">
                    قفل الجهاز الموثوق — حظر أي محتال يعرف الكود فوراً
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    عند تفعيل هذا القفل من هاتفك أو متصفحك الرسمي بعد النشر، يتم
                    توثيق جهازك بكوكي أمني مشفر. إذا كتب أي شخص آخر الكود
                    السري من جهازه، يتم حظره فوراً في نفس اللحظة وتسجيل محاولته
                    هنا.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={togglingDeviceLock || !onToggleDeviceLock}
                onClick={() => {
                  if (!onToggleDeviceLock) return;
                  const nextState = !stats?.security?.deviceLockEnabled;
                  setTogglingDeviceLock(true);
                  setDeviceLockMsg('');
                  void onToggleDeviceLock(nextState).then((res) => {
                    setTogglingDeviceLock(false);
                    if (res.ok) {
                      setDeviceLockMsg(
                        nextState
                          ? 'تم قفل لوحة المدير على جهازك فقط — أي جهاز آخر يكتب الكود سيُحظر فوراً.'
                          : 'تم إيقاف قفل الجهاز الموثوق.'
                      );
                      setTimeout(() => setDeviceLockMsg(''), 4000);
                    } else if (res.error) {
                      setDeviceLockMsg(res.error);
                    }
                  });
                }}
                className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-2.5 font-display text-xs font-extrabold transition-colors disabled:opacity-60 ${
                  stats?.security?.deviceLockEnabled
                    ? 'border border-red-300 bg-red-50 text-red-800 hover:bg-red-100'
                    : 'bg-[#006233] text-white hover:bg-[#004A26]'
                }`}
              >
                {stats?.security?.deviceLockEnabled ? (
                  <>
                    <Unlock className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {togglingDeviceLock
                        ? 'جاري التحديث...'
                        : 'إيقاف قفل الجهاز'}
                    </span>
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {togglingDeviceLock
                        ? 'جاري التفعيل...'
                        : 'تفعيل القفل على جهازي الآن'}
                    </span>
                  </>
                )}
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-[#F4F7FB] p-3.5">
                <span className="block text-[11px] font-semibold text-slate-500">
                  حالة قفل الجهاز
                </span>
                <span
                  className={`mt-1 block font-display text-sm font-extrabold ${
                    stats?.security?.deviceLockEnabled
                      ? 'text-[#047857]'
                      : 'text-amber-800'
                  }`}
                >
                  {stats?.security?.deviceLockEnabled
                    ? 'مفعل (حظر فوري لأي جهاز غريب)'
                    : 'غير مفعل بعد'}
                </span>
              </div>

              <div className="rounded-xl bg-[#F4F7FB] p-3.5">
                <span className="block text-[11px] font-semibold text-slate-500">
                  هذا الجهاز الحالي
                </span>
                <span
                  className={`mt-1 block font-display text-sm font-extrabold ${
                    stats?.security?.currentDeviceTrusted
                      ? 'text-[#047857]'
                      : 'text-slate-700'
                  }`}
                >
                  {stats?.security?.currentDeviceTrusted
                    ? 'موثوق ومصرح له'
                    : 'غير موثوق بعد'}
                </span>
              </div>

              <div className="rounded-xl bg-[#F4F7FB] p-3.5">
                <span className="block text-[11px] font-semibold text-slate-500">
                  الأجهزة الموثوقة / المحظورة
                </span>
                <span className="mt-1 block font-display text-sm font-extrabold text-[#09152B] tabular-nums">
                  {stats?.security?.trustedDevicesCount ?? 0} موثوق ·{' '}
                  {stats?.security?.blockedIps.length ?? 0} محظور
                </span>
              </div>
            </div>

            {deviceLockMsg && (
              <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-[#047857]">
                {deviceLockMsg}
              </p>
            )}
          </div>

          {/* Card 2: Blocked IPs List */}
          <div className="rounded-2xl border border-[#DCE4F0] bg-white shadow-2xs">
            <div className="border-b border-[#DCE4F0] px-5 py-4 sm:px-6">
              <h2 className="font-display text-lg font-extrabold text-[#09152B]">
                الأجهزة المحظورة تلقائياً (
                {stats?.security?.blockedIps.length ?? 0})
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                يتم حظر أي جهاز يحاول تخمين الكود السري (5 محاولات)، أو فحص
                روابط الإدارة، أو استخدام الكود من جهاز غير مصرح به.
              </p>
            </div>

            {!stats?.security?.blockedIps ||
            stats.security.blockedIps.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-slate-600">
                لا توجد أجهزة محظورة حالياً — النظام آمن ولم يتم رصد أي محاولة
                اختراق.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {stats.security.blockedIps.map((entry) => (
                  <div
                    key={entry.ip}
                    className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          dir="ltr"
                          className="rounded-lg bg-red-100 px-2.5 py-0.5 font-mono text-xs font-extrabold text-red-900"
                        >
                          {entry.ip}
                        </span>
                        <span className="text-xs font-semibold text-slate-500 tabular-nums">
                          {formatArabicDate(entry.blockedAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-bold text-[#09152B]">
                        {entry.reason}
                      </p>
                      {entry.userAgent && (
                        <p
                          dir="ltr"
                          className="mt-0.5 truncate text-[11px] text-slate-500 max-w-xl"
                        >
                          {entry.userAgent}
                        </p>
                      )}
                    </div>

                    {onUnblockIp && (
                      <button
                        type="button"
                        disabled={unblockingIp === entry.ip}
                        onClick={() => {
                          setUnblockingIp(entry.ip);
                          void onUnblockIp(entry.ip).finally(() =>
                            setUnblockingIp(null)
                          );
                        }}
                        className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
                      >
                        <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {unblockingIp === entry.ip
                            ? 'جاري الفك...'
                            : 'فك الحظر'}
                        </span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Card 3: Security Events Log */}
          <div className="rounded-2xl border border-[#DCE4F0] bg-white shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE4F0] px-5 py-4 sm:px-6">
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#09152B]">
                  سجل محاولات الاختراق والاحتيال (
                  {stats?.security?.securityEvents.length ?? 0})
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  سجل فوري لكل محاولة اختراق تم إحباطها في المتجر.
                </p>
              </div>
              {onClearSecurityEvents &&
                (stats?.security?.securityEvents.length ?? 0) > 0 && (
                  <button
                    type="button"
                    disabled={clearingSecurityEvents}
                    onClick={() => {
                      setClearingSecurityEvents(true);
                      void onClearSecurityEvents().finally(() =>
                        setClearingSecurityEvents(false)
                      );
                    }}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-60"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>مسح السجل</span>
                  </button>
                )}
            </div>

            {!stats?.security?.securityEvents ||
            stats.security.securityEvents.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-slate-600">
                لا توجد تنبيهات اختراق مسجلة حتى الآن.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {stats.security.securityEvents.map((ev) => {
                  const badgeLabel =
                    ev.kind === 'code_intrusion'
                      ? 'استخدام الكود من جهاز غريب'
                      : ev.kind === 'brute_force'
                        ? 'محاولة تخمين الكود'
                        : 'فحص روابط الإدارة';
                  return (
                    <div
                      key={ev.id}
                      className="flex flex-col gap-1.5 px-5 py-3.5 sm:px-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-extrabold text-red-800">
                            {badgeLabel}
                          </span>
                          <span
                            dir="ltr"
                            className="font-mono text-xs font-bold text-slate-700"
                          >
                            {ev.ip}
                          </span>
                        </div>
                        <span className="text-xs text-slate-500 tabular-nums">
                          {formatArabicDate(ev.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-[#09152B]">
                        {ev.reason}
                      </p>
                    </div>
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
