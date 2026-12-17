import {Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  HelpCircle,
  Home,
  LayoutGrid,
  PackageCheck,
  PenTool,
  Search,
  Sparkles,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import {AppDetailView} from './components/AppDetailView';
import {AppLogo} from './components/AppLogo';
import {CompanyLogo} from './components/CompanyLogo';
import {CustomerAccountPanel} from './components/CustomerAccountPanel';
import {CustomerAuthModal} from './components/CustomerAuthModal';
import {CustomIdeaPanel} from './components/CustomIdeaPanel';
import {OfflineIndicator} from './components/OfflineIndicator';
import {OrderSheetModal} from './components/OrderSheetModal';
import {PWAInstallButton} from './components/PWAInstallButton';
import {TrackOrderPanel} from './components/TrackOrderPanel';
import {UnifiedLoginPanel} from './components/UnifiedLoginPanel';
import {reportRealInstall, usePWAInstall} from './hooks/usePWAInstall';

const ManagerDashboard = lazy(() =>
  import('./components/ManagerDashboard').then((m) => ({
    default: m.ManagerDashboard,
  }))
);

const FootballPromoPage = lazy(() =>
  import('./components/FootballPromoPage').then((m) => ({
    default: m.FootballPromoPage,
  }))
);

const TikTokCapCutAdPage = lazy(() =>
  import('./components/TikTokCapCutAdPage').then((m) => ({
    default: m.TikTokCapCutAdPage,
  }))
);

const MauritaniaMotionAdPage = lazy(() =>
  import('./components/MauritaniaMotionAdPage').then((m) => ({
    default: m.MauritaniaMotionAdPage,
  }))
);

const CustomerJourneyAdPage = lazy(() =>
  import('./components/CustomerJourneyAdPage').then((m) => ({
    default: m.CustomerJourneyAdPage,
  }))
);

const EpicLuxuryAdPage = lazy(() =>
  import('./components/EpicLuxuryAdPage').then((m) => ({
    default: m.EpicLuxuryAdPage,
  }))
);

const VectorPromo40Page = lazy(() =>
  import('./components/VectorPromo40Page').then((m) => ({
    default: m.VectorPromo40Page,
  }))
);

const SignaturePromoPage = lazy(() =>
  import('./components/SignaturePromoPage').then((m) => ({
    default: m.SignaturePromoPage,
  }))
);

import {WhatsAppWidget} from './components/WhatsAppWidget';
import {
  APP_CATEGORY_TABS,
  type AdminSecurityStatus,
  type AdminStatsResponse,
  type AppCategoryKey,
  type AppOverride,
  CUSTOMER_APPS,
  type CustomQuoteResult,
  type CustomerStoreApp,
  type CustomerUser,
  DEFAULT_INDEPENDENCE_PROMO,
  type OrderDraft,
  type OrderRecord,
  type OrderStatus,
  PUBLIC_STORE_URL,
  type PaymentMethod,
  type PromoCampaign,
  type RecentInstallRecord,
  type SavedAdRecord,
  type SecurityEventItem,
  STORE_FAQS,
  type StoreConfigResponse,
  type UnifiedAuthResponse,
  applyAppOverrides,
  formatRemainingPromoTime,
  getAppCategory,
  isPromoActive,
} from './data/storeData';
import {
  playStrongAlertSound,
  showBrowserOrderNotification,
  unlockAlertAudio,
} from './utils/alertSound';

type CustomerPage =
  | 'home'
  | 'catalog'
  | 'detail'
  | 'custom'
  | 'track'
  | 'account'
  | 'login'
  | 'promo'
  | 'tiktok'
  | 'motion'
  | 'journey'
  | 'epic'
  | 'ad'
  | 'signature';

function getInitialCustomerPage(): CustomerPage {
  if (typeof window === 'undefined') return 'home';
  const params = new URLSearchParams(window.location.search);
  const isStandalonePwa =
    params.get('source') === 'pwa' ||
    (window.navigator as unknown as {standalone?: boolean}).standalone === true ||
    window.matchMedia('(display-mode: standalone)').matches;
  if (isStandalonePwa) {
    return 'home';
  }
  const cleanPath = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  if (cleanPath === '/signature') return 'signature';
  if (cleanPath === '/ad' || cleanPath === '/promo40') return 'ad';
  if (cleanPath === '/epic') return 'epic';
  if (cleanPath === '/journey') return 'journey';
  if (cleanPath === '/motion') return 'motion';
  if (cleanPath === '/tiktok') return 'tiktok';
  if (cleanPath === '/promo') return 'promo';
  if (cleanPath === '/login') return 'login';
  if (cleanPath === '/dashboard') {
    window.history.replaceState(null, '', '/login');
    return 'login';
  }
  if (cleanPath === '/admin') {
    window.history.replaceState(null, '', '/');
    return 'home';
  }
  return 'home';
}

export default function App() {
  const [customerPage, setCustomerPage] = useState<CustomerPage>(() =>
    getInitialCustomerPage()
  );
  const [loginMode, setLoginMode] = useState<'login' | 'register'>('login');
  const [selectedApp, setSelectedApp] = useState<CustomerStoreApp | null>(null);
  const [orderDraft, setOrderDraft] = useState<OrderDraft | null>(null);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState<AppCategoryKey>('all');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [trackOrderId, setTrackOrderId] = useState('');
  const [promo, setPromo] = useState<PromoCampaign>(() => {
    try {
      const cached = window.localStorage.getItem('nkc_store_config_v1');
      if (cached) {
        const parsed = JSON.parse(cached) as StoreConfigResponse;
        if (parsed.promo?.expiresAt && parsed.promo?.startedAt) {
          return parsed.promo;
        }
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_INDEPENDENCE_PROMO;
  });
  const [appOverrides, setAppOverrides] = useState<Record<string, AppOverride>>(() => {
    try {
      const cached = window.localStorage.getItem('nkc_store_config_v1');
      if (cached) {
        const parsed = JSON.parse(cached) as StoreConfigResponse;
        if (parsed.appOverrides) return parsed.appOverrides;
      }
    } catch {
      // Ignore storage errors
    }
    return {};
  });
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [copiedLink, setCopiedLink] = useState(false);

  // Customer account state (Bearer token kept strictly in React memory)
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [customerUser, setCustomerUser] = useState<CustomerUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'register' | 'login'>('login');

  const storeApps = useMemo(
    () => applyAppOverrides(CUSTOMER_APPS, appOverrides),
    [appOverrides]
  );

  // Admin session state (unlocked strictly via verified /login)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminStats, setAdminStats] = useState<AdminStatsResponse | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [liveAlerts, setLiveAlerts] = useState<OrderRecord[]>([]);
  const [liveInstallAlerts, setLiveInstallAlerts] = useState<RecentInstallRecord[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [notificationsGranted, setNotificationsGranted] = useState(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission === 'granted'
      : false
  );

  // Run global PWA install & standalone launch detection across every route
  const {isInstalled: isStandaloneInstalled} = usePWAInstall();

  const visitLoggedRef = useRef(false);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const loadStoreConfig = useCallback(() => {
    void fetch('/api/store-config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: StoreConfigResponse | null) => {
        if (!data) return;
        if (data.promo && data.promo.expiresAt && data.promo.startedAt) {
          setPromo(data.promo);
        }
        if (data.appOverrides) {
          setAppOverrides(data.appOverrides);
        }
        try {
          window.localStorage.setItem('nkc_store_config_v1', JSON.stringify(data));
        } catch {
          // Ignore storage quota errors
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (visitLoggedRef.current) return;
    visitLoggedRef.current = true;
    void fetch('/api/visits', {method: 'POST'}).catch(() => {});
    loadStoreConfig();
  }, [loadStoreConfig]);

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  const promoActive = isPromoActive(promo, nowMs);
  const remainingPromoLabel = formatRemainingPromoTime(promo.expiresAt, nowMs);

  const handleCopyStoreLink = async () => {
    const currentOrigin =
      typeof window !== 'undefined' ? window.location.origin : '';
    const link =
      currentOrigin && !currentOrigin.includes('ais-dev-')
        ? currentOrigin
        : PUBLIC_STORE_URL;
    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(link);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied && typeof document !== 'undefined') {
      try {
        const ta = document.createElement('textarea');
        ta.value = link;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const knownOrderIdsRef = useRef<Set<string> | null>(null);
  const knownInstallIdsRef = useRef<Set<string> | null>(null);

  const triggerOrderAlert = useCallback((order: OrderRecord) => {
    setLiveAlerts((prev) => {
      if (prev.some((o) => o.id === order.id)) return prev;
      return [order, ...prev];
    });
    if (soundEnabledRef.current) {
      playStrongAlertSound();
    }
    showBrowserOrderNotification(
      `طلب جديد: ${order.appTitle}`,
      `${order.customerName} (${order.customerPhone}) — ${order.price} أوقية`
    );
  }, []);

  const triggerInstallAlert = useCallback((inst: RecentInstallRecord) => {
    setLiveInstallAlerts((prev) => {
      if (prev.some((i) => i.id === inst.id)) return prev;
      return [inst, ...prev].slice(0, 10);
    });
    if (soundEnabledRef.current) {
      playStrongAlertSound();
    }
    showBrowserOrderNotification(
      'تثبيت جديد للتطبيق!',
      `${inst.deviceLabel || inst.platform}${inst.customerName ? ` — ${inst.customerName}` : ''}`
    );
  }, []);

  useEffect(() => {
    if (liveAlerts.length > 0 && adminToken) {
      document.title = `(${liveAlerts.length}) طلب جديد! — شركة موريتانيا للتطبيقات`;
    } else {
      document.title = 'شركة موريتانيا للتطبيقات';
    }
  }, [liveAlerts.length, adminToken]);

  const fetchAdminStats = useCallback(
    async (token: string, notifyOnNew: boolean = true) => {
      setLoadingStats(true);
      try {
        const res = await fetch('/api/admin/stats', {
          headers: {Authorization: `Bearer ${token}`},
        });
        if (res.status === 401) {
          setAdminToken(null);
          return false;
        }
        if (!res.ok) {
          return false;
        }
        const data = (await res.json()) as AdminStatsResponse;

        if (knownOrderIdsRef.current === null) {
          knownOrderIdsRef.current = new Set(data.orders.map((o) => o.id));
        } else {
          const unseenOrders = data.orders.filter(
            (o) => !knownOrderIdsRef.current!.has(o.id)
          );
          for (const ord of data.orders) {
            knownOrderIdsRef.current.add(ord.id);
          }
          if (notifyOnNew && unseenOrders.length > 0) {
            triggerOrderAlert(unseenOrders[0]);
          }
        }

        const installsList = data.recentInstalls || [];
        if (knownInstallIdsRef.current === null) {
          knownInstallIdsRef.current = new Set(installsList.map((i) => i.id));
        } else {
          const unseenInstalls = installsList.filter(
            (i) => !knownInstallIdsRef.current!.has(i.id)
          );
          for (const inst of installsList) {
            knownInstallIdsRef.current.add(inst.id);
          }
          if (notifyOnNew && unseenInstalls.length > 0) {
            triggerInstallAlert(unseenInstalls[0]);
          }
        }

        setAdminStats(data);
        return true;
      } catch {
        return false;
      } finally {
        setLoadingStats(false);
      }
    },
    [triggerOrderAlert, triggerInstallAlert]
  );

  useEffect(() => {
    if (!adminToken) {
      knownOrderIdsRef.current = null;
      knownInstallIdsRef.current = null;
      return;
    }

    let cancelled = false;
    let eventSource: EventSource | null = null;

    const handleNewOrder = (event: MessageEvent<string>) => {
      try {
        const incoming = JSON.parse(event.data) as OrderRecord;
        if (knownOrderIdsRef.current) {
          knownOrderIdsRef.current.add(incoming.id);
        } else {
          knownOrderIdsRef.current = new Set([incoming.id]);
        }
        setAdminStats((prev) => {
          if (!prev) return prev;
          if (prev.orders.some((o) => o.id === incoming.id)) return prev;
          const todayKey = new Date().toISOString().slice(0, 10);
          const updatedDailyStats = prev.dailyStats?.map((pt) =>
            pt.dateKey === todayKey
              ? {
                  ...pt,
                  orders: pt.orders + 1,
                  revenue: pt.revenue + (Number(incoming.price) || 0),
                }
              : pt
          );
          return {
            ...prev,
            ordersToday: prev.ordersToday + 1,
            ordersThisMonth: prev.ordersThisMonth + 1,
            dailyStats: updatedDailyStats,
            orders: [incoming, ...prev.orders],
          };
        });
        triggerOrderAlert(incoming);
      } catch {
        // Ignore malformed event data
      }
    };

    const handleSecurityAlert = (event: MessageEvent<string>) => {
      try {
        const incoming = JSON.parse(event.data) as SecurityEventItem;
        setAdminStats((prev) => {
          if (!prev) return prev;
          const currSec = prev.security || {
            deviceLockEnabled: false,
            trustedDevicesCount: 0,
            currentDeviceTrusted: false,
            blockedIps: [],
            securityEvents: [],
          };
          const hasEvent = currSec.securityEvents.some(
            (e) => e.id === incoming.id
          );
          const hasIp = currSec.blockedIps.some((b) => b.ip === incoming.ip);
          return {
            ...prev,
            security: {
              ...currSec,
              securityEvents: hasEvent
                ? currSec.securityEvents
                : [incoming, ...currSec.securityEvents].slice(0, 100),
              blockedIps: hasIp
                ? currSec.blockedIps
                : [
                    {
                      ip: incoming.ip,
                      reason: incoming.reason,
                      blockedAt: incoming.createdAt,
                      userAgent: incoming.userAgent,
                    },
                    ...currSec.blockedIps,
                  ],
            },
          };
        });
        if (soundEnabledRef.current) {
          playStrongAlertSound();
        }
        showBrowserOrderNotification(
          'تنبيه أمني عاجل — تم حظر محتال',
          incoming.reason
        );
      } catch {
        // Ignore malformed event data
      }
    };

    const handleNewInstall = (event: MessageEvent<string>) => {
      try {
        const incoming = JSON.parse(event.data) as RecentInstallRecord;
        if (knownInstallIdsRef.current) {
          knownInstallIdsRef.current.add(incoming.id);
        } else {
          knownInstallIdsRef.current = new Set([incoming.id]);
        }
        setAdminStats((prev) => {
          if (!prev) return prev;
          const existingList = prev.recentInstalls || [];
          if (existingList.some((i) => i.id === incoming.id)) return prev;
          const todayKey = new Date().toISOString().slice(0, 10);
          const updatedDailyStats = prev.dailyStats?.map((pt) =>
            pt.dateKey === todayKey
              ? {...pt, installs: (pt.installs ?? 0) + 1}
              : pt
          );
          const br = prev.installBreakdown || {
            android: 0,
            ios: 0,
            desktop: 0,
            other: 0,
          };
          const p = (incoming.platform || '').toLowerCase();
          const nextBr = {...br};
          if (p.includes('android')) nextBr.android += 1;
          else if (p.includes('ios') || p.includes('iphone') || p.includes('ipad'))
            nextBr.ios += 1;
          else if (p.includes('windows') || p.includes('mac') || p.includes('linux'))
            nextBr.desktop += 1;
          else nextBr.other += 1;

          return {
            ...prev,
            installsToday: (prev.installsToday ?? 0) + 1,
            totalInstalls: (prev.totalInstalls ?? 0) + 1,
            installBreakdown: nextBr,
            dailyStats: updatedDailyStats,
            recentInstalls: [incoming, ...existingList].slice(0, 100),
          };
        });
        triggerInstallAlert(incoming);
      } catch {
        // Ignore malformed event data
      }
    };

    const handleUpdateInstall = (event: MessageEvent<string>) => {
      try {
        const updated = JSON.parse(event.data) as RecentInstallRecord;
        setAdminStats((prev) => {
          if (!prev || !prev.recentInstalls) return prev;
          return {
            ...prev,
            recentInstalls: prev.recentInstalls.map((item) =>
              item.id === updated.id ? updated : item
            ),
          };
        });
      } catch {
        // Ignore malformed event data
      }
    };

    void fetch('/api/admin/sse-ticket', {
      method: 'POST',
      headers: {Authorization: `Bearer ${adminToken}`},
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: {ticket?: string} | null) => {
        if (cancelled || !data?.ticket) return;
        const sseUrl = `/api/admin/events?ticket=${encodeURIComponent(data.ticket)}`;
        const es = new EventSource(sseUrl);
        eventSource = es;
        es.addEventListener('new_order', handleNewOrder as EventListener);
        es.addEventListener(
          'security_alert',
          handleSecurityAlert as EventListener
        );
        es.addEventListener('new_install', handleNewInstall as EventListener);
        es.addEventListener(
          'update_install',
          handleUpdateInstall as EventListener
        );
      })
      .catch(() => {});

    const pollTimer = setInterval(() => {
      void fetchAdminStats(adminToken, true);
    }, 10000);

    return () => {
      cancelled = true;
      if (eventSource) {
        eventSource.removeEventListener(
          'new_order',
          handleNewOrder as EventListener
        );
        eventSource.removeEventListener(
          'security_alert',
          handleSecurityAlert as EventListener
        );
        eventSource.removeEventListener(
          'new_install',
          handleNewInstall as EventListener
        );
        eventSource.removeEventListener(
          'update_install',
          handleUpdateInstall as EventListener
        );
        eventSource.close();
      }
      clearInterval(pollTimer);
    };
  }, [adminToken, fetchAdminStats, triggerOrderAlert, triggerInstallAlert]);

  const requestNotificationPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const permission = await Notification.requestPermission();
      setNotificationsGranted(permission === 'granted');
    } catch {
      // Ignore permission errors
    }
  };

  const handleTrackAdminUnlocked = async (token: string): Promise<void> => {
    unlockAlertAudio();
    void requestNotificationPermission();
    setAdminToken(token);
    setCustomerToken(null);
    setCustomerUser(null);
    window.history.replaceState(null, '', '/');
    await fetchAdminStats(token);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleUnifiedAuthenticated = async (
    auth: UnifiedAuthResponse
  ): Promise<void> => {
    setAdminToken(null);
    setCustomerToken(auth.token);
    setCustomerUser(auth.user);
    if (isStandaloneInstalled) {
      reportRealInstall('standalone_launch', undefined, true, auth.token);
    }
    setCustomerPage('account');
    window.history.replaceState(null, '', '/dashboard');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleIdeaCalculated = async (
    quote: CustomQuoteResult
  ): Promise<string | undefined> => {
    try {
      const res = await fetch('/api/ideas', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          idea: quote.idea,
          matchedCategory: quote.matchedCategory,
          price: quote.price,
          days: quote.days,
        }),
      });
      if (!res.ok) return undefined;
      const saved = (await res.json()) as {id?: string};
      return saved.id;
    } catch {
      return undefined;
    }
  };

  const handleSubmitOrder = async ({
    draft,
    customerName,
    customerPhone,
    paymentMethod,
  }: {
    draft: OrderDraft;
    customerName: string;
    customerPhone: string;
    paymentMethod: PaymentMethod;
  }): Promise<string> => {
    const headers: Record<string, string> = {'Content-Type': 'application/json'};
    if (customerToken) {
      headers.Authorization = `Bearer ${customerToken}`;
    }

    const res = await fetch('/api/orders', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        appId: draft.appId,
        appTitle: draft.title,
        type: draft.type,
        price: draft.price,
        days: draft.days,
        customerName,
        customerPhone,
        paymentMethod,
        ideaId: draft.ideaId,
        ideaText: draft.ideaText,
      }),
    });

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as {error?: string};
      throw new Error(errBody.error || 'حدث خطأ أثناء إرسال الطلب. حاول مرة أخرى.');
    }

    const created = (await res.json()) as {id: string};
    return created.id;
  };

  const handleUpdateOrder = async (
    orderId: string,
    patch: {status?: OrderStatus; managerNote?: string}
  ): Promise<boolean> => {
    if (!adminToken) return false;
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(patch),
      });
      if (!res.ok) return false;
      await fetchAdminStats(adminToken);
      return true;
    } catch {
      return false;
    }
  };

  const handleDeleteOrder = async (orderId: string): Promise<boolean> => {
    if (!adminToken) return false;
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: 'DELETE',
        headers: {Authorization: `Bearer ${adminToken}`},
      });
      if (!res.ok) return false;
      await fetchAdminStats(adminToken);
      return true;
    } catch {
      return false;
    }
  };

  const handleUpdatePromo = async (payload: {
    enabled: boolean;
    title: string;
    subtitle: string;
    discountAmount: number;
    durationDays?: number;
  }): Promise<boolean> => {
    if (!adminToken) return false;
    try {
      const res = await fetch('/api/admin/promo', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return false;
      const updated = (await res.json()) as PromoCampaign;
      setPromo(updated);
      await fetchAdminStats(adminToken);
      return true;
    } catch {
      return false;
    }
  };

  const handleSaveAppOverride = async (
    appId: string,
    price: number,
    days: number
  ): Promise<boolean> => {
    if (!adminToken) return false;
    try {
      const res = await fetch(`/api/admin/apps/${encodeURIComponent(appId)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({price, days}),
      });
      if (!res.ok) return false;
      loadStoreConfig();
      await fetchAdminStats(adminToken);
      return true;
    } catch {
      return false;
    }
  };

  const handleResetAppOverride = async (appId: string): Promise<boolean> => {
    if (!adminToken) return false;
    try {
      const res = await fetch(`/api/admin/apps/${encodeURIComponent(appId)}`, {
        method: 'DELETE',
        headers: {Authorization: `Bearer ${adminToken}`},
      });
      if (!res.ok) return false;
      loadStoreConfig();
      await fetchAdminStats(adminToken);
      return true;
    } catch {
      return false;
    }
  };

  const handleDeleteUser = async (userId: string): Promise<boolean> => {
    if (!adminToken) return false;
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
        method: 'DELETE',
        headers: {Authorization: `Bearer ${adminToken}`},
      });
      if (!res.ok) return false;
      await fetchAdminStats(adminToken);
      return true;
    } catch {
      return false;
    }
  };

  const handleLoadPasscodeStatus = useCallback(async (): Promise<{
    managedByEnv: boolean;
  } | null> => {
    if (!adminToken) return null;
    try {
      const res = await fetch('/api/admin/passcode-status', {
        headers: {Authorization: `Bearer ${adminToken}`},
      });
      if (!res.ok) return null;
      return (await res.json()) as {managedByEnv: boolean};
    } catch {
      return null;
    }
  }, [adminToken]);

  const handleUpdatePasscode = async (
    newCode: string
  ): Promise<{ok: boolean; error?: string}> => {
    if (!adminToken) return {ok: false, error: 'انتهت جلسة المدير'};
    try {
      const res = await fetch('/api/admin/passcode', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({newCode}),
      });
      const body = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok) {
        return {ok: false, error: body.error || 'تعذر حفظ الرمز السري'};
      }
      return {ok: true};
    } catch {
      return {ok: false, error: 'تعذر الاتصال بالخادم'};
    }
  };

  const handleToggleDeviceLock = async (
    enabled: boolean
  ): Promise<{ok: boolean; error?: string}> => {
    if (!adminToken) return {ok: false, error: 'انتهت جلسة المدير'};
    try {
      const res = await fetch('/api/admin/security/device-lock', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({enabled}),
      });
      const body = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        security?: AdminSecurityStatus;
      };
      if (!res.ok) {
        return {ok: false, error: body.error || 'تعذر تحديث قفل الجهاز'};
      }
      if (body.security) {
        setAdminStats((prev) =>
          prev ? {...prev, security: body.security} : prev
        );
      }
      return {ok: true};
    } catch {
      return {ok: false, error: 'تعذر الاتصال بالخادم'};
    }
  };

  const handleUnblockIp = async (ip: string): Promise<boolean> => {
    if (!adminToken) return false;
    try {
      const res = await fetch(
        `/api/admin/security/blocked-ips/${encodeURIComponent(ip)}`,
        {
          method: 'DELETE',
          headers: {Authorization: `Bearer ${adminToken}`},
        }
      );
      if (!res.ok) return false;
      const body = (await res.json().catch(() => ({}))) as {
        security?: AdminSecurityStatus;
      };
      if (body.security) {
        setAdminStats((prev) =>
          prev ? {...prev, security: body.security} : prev
        );
      } else {
        await fetchAdminStats(adminToken, false);
      }
      return true;
    } catch {
      return false;
    }
  };

  const handleClearSecurityEvents = async (): Promise<boolean> => {
    if (!adminToken) return false;
    try {
      const res = await fetch('/api/admin/security/events', {
        method: 'DELETE',
        headers: {Authorization: `Bearer ${adminToken}`},
      });
      if (!res.ok) return false;
      const body = (await res.json().catch(() => ({}))) as {
        security?: AdminSecurityStatus;
      };
      if (body.security) {
        setAdminStats((prev) =>
          prev ? {...prev, security: body.security} : prev
        );
      } else {
        await fetchAdminStats(adminToken, false);
      }
      return true;
    } catch {
      return false;
    }
  };

  const handleDeleteInstall = async (installId: string): Promise<boolean> => {
    if (!adminToken) return false;
    try {
      const res = await fetch(
        `/api/admin/installs/${encodeURIComponent(installId)}`,
        {
          method: 'DELETE',
          headers: {Authorization: `Bearer ${adminToken}`},
        }
      );
      if (!res.ok) return false;
      await fetchAdminStats(adminToken, false);
      return true;
    } catch {
      return false;
    }
  };

  const handleUpdateSavedAd = async (
    adId: string,
    patch: {favorite?: boolean; archived?: boolean}
  ): Promise<boolean> => {
    if (!adminToken) return false;
    try {
      const res = await fetch(
        `/api/admin/saved-ads/${encodeURIComponent(adId)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify(patch),
        }
      );
      if (!res.ok) return false;
      const body = (await res.json().catch(() => ({}))) as {
        savedAds?: SavedAdRecord[];
      };
      if (body.savedAds) {
        setAdminStats((prev) =>
          prev ? {...prev, savedAds: body.savedAds} : prev
        );
      } else {
        await fetchAdminStats(adminToken, false);
      }
      return true;
    } catch {
      return false;
    }
  };

  const openCustomerAuth = (mode: 'register' | 'login' = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleCustomerLogout = () => {
    setCustomerToken(null);
    setCustomerUser(null);
    setCustomerPage('home');
    window.history.replaceState(null, '', '/');
  };

  const syncPublicUrl = (targetPath: string) => {
    if (typeof window !== 'undefined' && window.location.pathname !== targetPath) {
      window.history.replaceState(null, '', targetPath);
    }
  };

  const goHome = () => {
    setAdminToken(null);
    setSelectedApp(null);
    setCustomerPage('home');
    syncPublicUrl('/');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const goToLogin = (mode: 'login' | 'register' = 'login') => {
    setAdminToken(null);
    setSelectedApp(null);
    setLoginMode(mode);
    setCustomerPage('login');
    syncPublicUrl('/login');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const goToCatalog = () => {
    setAdminToken(null);
    setSelectedApp(null);
    setCustomerPage('catalog');
    syncPublicUrl('/');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const goToCustom = () => {
    setAdminToken(null);
    setSelectedApp(null);
    setCustomerPage('custom');
    syncPublicUrl('/');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const goToTrack = (initialId: string = '') => {
    setAdminToken(null);
    setSelectedApp(null);
    if (initialId) setTrackOrderId(initialId);
    setCustomerPage('track');
    syncPublicUrl('/');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const goToAccount = () => {
    if (!customerUser || !customerToken) {
      goToLogin('login');
      return;
    }
    setAdminToken(null);
    setSelectedApp(null);
    setCustomerPage('account');
    syncPublicUrl('/dashboard');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const openAppDetail = (app: CustomerStoreApp) => {
    setSelectedApp(app);
    setCustomerPage('detail');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const goToPromo = () => {
    setAdminToken(null);
    setSelectedApp(null);
    setCustomerPage('promo');
    syncPublicUrl('/promo');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const goToTiktok = () => {
    setAdminToken(null);
    setSelectedApp(null);
    setCustomerPage('tiktok');
    syncPublicUrl('/tiktok');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  if (!adminToken && customerPage === 'promo') {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#050E09] text-sm font-bold text-[#FFC400]">
            جاري تجهيز الإعلان الرياضي...
          </div>
        }
      >
        <FootballPromoPage
          onBackToStore={goHome}
          onGoToOrder={goToCustom}
        />
      </Suspense>
    );
  }

  if (!adminToken && customerPage === 'tiktok') {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#0B0D1C] text-sm font-bold text-[#A78BFA]">
            جاري تجهيز إعلان تيك توك...
          </div>
        }
      >
        <TikTokCapCutAdPage
          onBackToStore={goHome}
          onGoToOrder={goToCustom}
          onSwitchToFootballAd={goToPromo}
        />
      </Suspense>
    );
  }

  if (!adminToken && customerPage === 'motion') {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#06180E] text-sm font-bold text-[#FFC400]">
            جاري تجهيز إعلان الموشن جرافيك...
          </div>
        }
      >
        <MauritaniaMotionAdPage
          onBackToStore={goHome}
          onGoToOrder={goToCustom}
          onSwitchToTikTok={goToTiktok}
          onSwitchToFootball={goToPromo}
        />
      </Suspense>
    );
  }

  if (!adminToken && customerPage === 'journey') {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#06120D] text-sm font-bold text-[#FFC400]">
            جاري تجهيز فيديو رحلة العميل (45 ثانية)...
          </div>
        }
      >
        <CustomerJourneyAdPage
          onGoHome={goHome}
          onGoCustom={goToCustom}
        />
      </Suspense>
    );
  }

  if (!adminToken && customerPage === 'epic') {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#04120B] text-sm font-bold text-[#FFC400]">
            جاري تجهيز الإعلان السينمائي الفاخر (60 ثانية)...
          </div>
        }
      >
        <EpicLuxuryAdPage
          onGoHome={goHome}
          onGoCustom={goToCustom}
        />
      </Suspense>
    );
  }

  if (!adminToken && customerPage === 'ad') {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#06130D] text-sm font-bold text-[#FFC400]">
            جاري تجهيز إعلان الموشن جرافيك (40 ثانية)...
          </div>
        }
      >
        <VectorPromo40Page
          onGoHome={goHome}
          onGoCustom={goToCustom}
        />
      </Suspense>
    );
  }

  if (!adminToken && customerPage === 'signature') {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#04170E] text-sm font-bold text-[#FFC400]">
            جاري تجهيز إعلان النبض الموريتاني (30 ثانية)...
          </div>
        }
      >
        <SignaturePromoPage
          onGoHome={goHome}
          onGoCustom={goToCustom}
        />
      </Suspense>
    );
  }

  return (
    <div
      className={`flex min-h-screen flex-col bg-[#F2F4F7] text-[#0A1D13] ${
        !adminToken ? 'pb-20 md:pb-0' : ''
      }`}
    >
      {/* Clean Solid Top Bar with Mauritanian Flag Tricolor Hairline */}
      <header className="sticky top-0 z-40 border-b border-black/[0.08] bg-[#FFFFFF]">
        <div
          aria-hidden="true"
          className="flex h-[3px] w-full overflow-hidden"
        >
          <span className="w-[15%] bg-[#D01C1F]" />
          <span className="w-[30%] bg-[#006233]" />
          <span className="w-[10%] bg-[#FFC400]" />
          <span className="w-[30%] bg-[#006233]" />
          <span className="w-[15%] bg-[#D01C1F]" />
        </div>
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:h-15 sm:gap-6 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={goHome}
            className="flex cursor-pointer items-center gap-2 font-display text-[13px] font-extrabold text-[#004A26] transition-transform active:scale-[0.98] hover:text-[#006233] whitespace-nowrap shrink-0 sm:gap-2.5 sm:text-lg"
          >
            <CompanyLogo size="sm" />
            <span>شركة موريتانيا للتطبيقات</span>
          </button>

          <nav
            aria-label="التنقل الرئيسي"
            className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex"
          >
            <button
              type="button"
              onClick={goHome}
              className={`cursor-pointer py-1 transition-colors whitespace-nowrap shrink-0 hover:text-[#006233] ${
                !adminToken && customerPage === 'home'
                  ? 'font-bold text-[#006233]'
                  : ''
              }`}
            >
              الرئيسية
            </button>
            <button
              type="button"
              onClick={goToCatalog}
              className={`cursor-pointer py-1 transition-colors whitespace-nowrap shrink-0 hover:text-[#006233] ${
                !adminToken &&
                (customerPage === 'catalog' || customerPage === 'detail')
                  ? 'font-bold text-[#006233]'
                  : ''
              }`}
            >
              تطبيقات جاهزة
            </button>
            <button
              type="button"
              onClick={goToCustom}
              className={`cursor-pointer py-1 transition-colors whitespace-nowrap shrink-0 hover:text-[#006233] ${
                !adminToken && customerPage === 'custom'
                  ? 'font-bold text-[#006233]'
                  : ''
              }`}
            >
              اطلب تطبيقك
            </button>
            <button
              type="button"
              onClick={() => goToTrack()}
              className={`cursor-pointer py-1 transition-colors whitespace-nowrap shrink-0 hover:text-[#006233] ${
                !adminToken && customerPage === 'track'
                  ? 'font-bold text-[#006233]'
                  : ''
              }`}
            >
              تتبع طلبك
            </button>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {customerUser ? (
              <button
                type="button"
                onClick={goToAccount}
                className="inline-flex min-h-[36px] cursor-pointer items-center justify-center gap-1 rounded-full bg-[#1D4ED8] px-3 py-1.5 font-display text-[11px] font-bold text-white shadow-[0_2px_8px_rgba(29,78,216,0.25)] transition-all hover:bg-[#1E40AF] active:scale-95 whitespace-nowrap shrink-0 sm:min-h-[38px] sm:gap-1.5 sm:px-3.5 sm:text-sm"
              >
                <User className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                <span>حسابي ({customerUser.name.split(' ')[0]})</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => goToLogin('login')}
                className="inline-flex min-h-[36px] cursor-pointer items-center justify-center gap-1 rounded-full bg-[#1D4ED8] px-3 py-1.5 font-display text-[11px] font-bold text-white shadow-[0_2px_8px_rgba(29,78,216,0.25)] transition-all hover:bg-[#1E40AF] active:scale-95 whitespace-nowrap shrink-0 sm:min-h-[38px] sm:gap-1.5 sm:px-3.5 sm:text-sm"
              >
                <UserPlus className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                <span>دخول</span>
              </button>
            )}

            <button
              type="button"
              onClick={goToCustom}
              className="inline-flex min-h-[36px] cursor-pointer items-center justify-center rounded-full bg-[#FFC400] px-3 py-1.5 font-display text-[11px] font-extrabold text-[#0A1D13] shadow-[0_2px_8px_rgba(234,179,8,0.28)] transition-all hover:bg-[#FACC15] active:scale-95 whitespace-nowrap shrink-0 sm:min-h-[38px] sm:px-4 sm:text-sm"
            >
              اطلب تطبيقك
            </button>
          </div>
        </div>
      </header>

      <main className="flex flex-1 flex-col">
        {!adminToken && <PWAInstallButton variant="banner" />}
        {adminToken ? (
          <Suspense
            fallback={
              <div className="flex flex-1 items-center justify-center px-4 py-16 text-center text-sm font-bold text-slate-600">
                جاري فتح لوحة المدير...
              </div>
            }
          >
            <ManagerDashboard
              stats={adminStats}
              loading={loadingStats}
              liveAlerts={liveAlerts}
              liveInstallAlerts={liveInstallAlerts}
              soundEnabled={soundEnabled}
              notificationsGranted={notificationsGranted}
              onToggleSound={() => {
                unlockAlertAudio();
                setSoundEnabled((prev) => !prev);
              }}
              onRequestNotifications={() => void requestNotificationPermission()}
              onTestAlert={() => {
                unlockAlertAudio();
                playStrongAlertSound();
                showBrowserOrderNotification(
                  'اختبار التنبيه — شركة موريتانيا للتطبيقات',
                  'صوت وإشعارات الطلبات والتثبيتات الجديدة تعمل بنجاح.'
                );
              }}
              onDismissAlerts={() => setLiveAlerts([])}
              onDismissInstallAlerts={() => setLiveInstallAlerts([])}
              onRefresh={() => void fetchAdminStats(adminToken)}
              onExit={goHome}
              onUpdateOrder={handleUpdateOrder}
              onDeleteOrder={handleDeleteOrder}
              onUpdatePromo={handleUpdatePromo}
              onSaveAppOverride={handleSaveAppOverride}
              onResetAppOverride={handleResetAppOverride}
              onDeleteUser={handleDeleteUser}
              onDeleteInstall={handleDeleteInstall}
              onUpdateSavedAd={handleUpdateSavedAd}
              onLoadPasscodeStatus={handleLoadPasscodeStatus}
              onUpdatePasscode={handleUpdatePasscode}
              onToggleDeviceLock={handleToggleDeviceLock}
              onUnblockIp={handleUnblockIp}
              onClearSecurityEvents={handleClearSecurityEvents}
            />
          </Suspense>
        ) : customerPage === 'home' ? (
          /* Customer Entry Page: Airy iPhone-Style Squircle Cards */
          <section className="ios-view-enter store-hero-atmosphere flex flex-1 items-center">
            <div className="mx-auto w-full max-w-4xl px-4 py-8 text-center sm:px-6 sm:py-14 lg:px-8">
              <div className="mb-5 flex items-center justify-center gap-3.5">
                <CompanyLogo size="lg" />
                <svg
                  viewBox="0 0 90 60"
                  role="img"
                  aria-label="علم موريتانيا"
                  className="h-14 w-21 rounded-2xl border border-black/[0.08] shadow-sm sm:h-16 sm:w-24"
                >
                  <rect width="90" height="60" fill="#D01C1F" />
                  <rect y="10" width="90" height="40" fill="#006233" />
                  <path
                    d="M45 14 L46.8 19.4 L52.5 19.4 L47.9 22.7 L49.6 28.1 L45 24.8 L40.4 28.1 L42.1 22.7 L37.5 19.4 L43.2 19.4 Z"
                    fill="#FFC400"
                  />
                  <path
                    d="M27.5 29 A17.5 17.5 0 0 0 62.5 29 A19 12.5 0 0 1 27.5 29 Z"
                    fill="#FFC400"
                  />
                </svg>
              </div>
              <h1 className="mx-auto max-w-2xl font-display text-2xl font-extrabold leading-[1.35] text-[#0A1D13] sm:text-5xl sm:leading-[1.28]">
                أهلا بك في شركة موريتانيا للتطبيقات
              </h1>
              <p className="mx-auto mt-3 max-w-lg text-sm leading-[1.75] text-slate-600 sm:text-lg">
                اختر تطبيقا جاهزا من بين 30 تطبيقا، أو اطلب تصميم تطبيقك الخاص.
              </p>

              <div className="mx-auto mt-7 grid max-w-3xl grid-cols-1 gap-3.5 sm:mt-9 sm:grid-cols-2 sm:gap-4">
                {/* 1. iOS Squircle Emerald Card: تطبيقات جاهزة */}
                <button
                  type="button"
                  onClick={goToCatalog}
                  className="flex min-h-[112px] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-[24px] border border-[#FFC400]/35 bg-gradient-to-br from-[#00552C] via-[#006233] to-[#058259] px-6 py-6 text-white shadow-[0_10px_26px_-10px_rgba(0,98,51,0.42)] transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#006233]"
                >
                  <LayoutGrid className="h-7 w-7 text-[#FFC400]" aria-hidden="true" />
                  <span className="font-display text-2xl font-extrabold sm:text-[26px]">
                    تطبيقات جاهزة
                  </span>
                </button>

                {/* 2. iOS Squircle Yellow Card: اطلب تطبيقك */}
                <button
                  type="button"
                  onClick={goToCustom}
                  className="flex min-h-[112px] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-[24px] border border-[#EAB308]/70 bg-gradient-to-br from-[#FEF08A] via-[#FFC400] to-[#FACC15] px-6 py-6 text-[#0A1D13] shadow-[0_10px_26px_-10px_rgba(234,179,8,0.36)] transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CA8A04]"
                >
                  <PenTool className="h-7 w-7 text-[#713F12]" aria-hidden="true" />
                  <span className="font-display text-2xl font-extrabold sm:text-[26px]">
                    اطلب تطبيقك
                  </span>
                </button>

                {/* 3. iOS Squircle Crimson Card: تتبع حالة طلبك */}
                <button
                  type="button"
                  onClick={() => goToTrack()}
                  className="flex min-h-[112px] w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[24px] border border-[#FFC400]/35 bg-gradient-to-br from-[#991B1B] via-[#B91C1C] to-[#D01C1F] px-6 py-6 text-white shadow-[0_10px_26px_-10px_rgba(208,28,31,0.4)] transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D01C1F]"
                >
                  <PackageCheck className="h-7 w-7 text-[#FFC400]" aria-hidden="true" />
                  <span className="font-display text-2xl font-extrabold sm:text-[26px]">
                    تتبع حالة طلبك
                  </span>
                  <span className="text-xs font-medium text-[#FEF08A] sm:text-sm">
                    هل لديك طلب سابق؟ تابع تنفيذه الآن
                  </span>
                </button>

                {/* 4. iOS Squircle Strong Blue Card: تسجيل حساب / دخول أو حسابي */}
                {customerUser ? (
                  <button
                    type="button"
                    onClick={goToAccount}
                    className="flex min-h-[112px] w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[24px] border border-[#60A5FA]/40 bg-gradient-to-br from-[#1E3A8A] via-[#1D4ED8] to-[#2563EB] px-6 py-6 text-white shadow-[0_10px_26px_-10px_rgba(29,78,216,0.42)] transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
                  >
                    <User className="h-7 w-7 text-[#BFDBFE]" aria-hidden="true" />
                    <span className="font-display text-2xl font-extrabold sm:text-[26px]">
                      حسابي وطلباتي
                    </span>
                    <span className="text-xs font-semibold text-blue-100 sm:text-sm">
                      مرحباً {customerUser.name} · عرض طلباتك المسجلة
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => goToLogin('login')}
                    className="flex min-h-[112px] w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[24px] border border-[#60A5FA]/40 bg-gradient-to-br from-[#1E3A8A] via-[#1D4ED8] to-[#2563EB] px-6 py-6 text-white shadow-[0_10px_26px_-10px_rgba(29,78,216,0.42)] transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
                  >
                    <UserPlus className="h-7 w-7 text-[#BFDBFE]" aria-hidden="true" />
                    <span className="font-display text-2xl font-extrabold sm:text-[26px]">
                      تسجيل حساب / دخول
                    </span>
                    <span className="text-xs font-semibold text-blue-100 sm:text-sm">
                      سجل بالاسم والرقم لحفظ طلباتك دائماً
                    </span>
                  </button>
                )}
              </div>
            </div>
          </section>
        ) : customerPage === 'catalog' ? (
          /* 30 Apps Grid: Category Filters + Search Bar + Cards + FAQ */
          (() => {
            const normalizeAr = (str: string) =>
              str
                .trim()
                .replace(/[أإآ]/g, 'ا')
                .replace(/ة/g, 'ه')
                .replace(/ى/g, 'ي');
            const normalizedQuery = normalizeAr(catalogSearch);
            const filteredApps = storeApps.filter((app) => {
              const matchesCategory =
                catalogCategory === 'all' ||
                getAppCategory(app.id) === catalogCategory;
              const matchesSearch =
                !normalizedQuery ||
                normalizeAr(app.name).includes(normalizedQuery);
              return matchesCategory && matchesSearch;
            });

            return (
              <section
                aria-labelledby="apps-catalog-heading"
                className="ios-view-enter mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8"
              >
                <div className="mb-4 flex flex-col gap-3.5 rounded-[22px] border border-black/[0.06] bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.03)] sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={goHome}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border border-black/[0.07] bg-[#F2F4F7] px-3.5 py-2 text-sm font-bold text-[#004A26] transition-all hover:bg-[#ECFDF5] active:scale-95"
                    >
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      <span>رجوع</span>
                    </button>
                    <h1
                      id="apps-catalog-heading"
                      className="font-display text-xl font-extrabold text-[#0A1D13] sm:text-3xl"
                    >
                      تطبيقات جاهزة
                    </h1>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="relative flex-1 sm:w-72 sm:flex-none">
                      <Search
                        className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={catalogSearch}
                        onChange={(e) => setCatalogSearch(e.target.value)}
                        placeholder="ابحث عن اسم التطبيق..."
                        aria-label="ابحث عن اسم التطبيق"
                        className="min-h-[42px] w-full rounded-2xl border border-transparent bg-[#F2F4F7] pr-10 pl-9 text-sm text-[#0A1D13] placeholder:text-slate-400 transition-colors focus:border-[#006233]/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#006233]/15"
                      />
                      {catalogSearch && (
                        <button
                          type="button"
                          onClick={() => setCatalogSearch('')}
                          aria-label="مسح البحث"
                          className="absolute left-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-black/5 hover:text-slate-700"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    <span className="font-display text-sm font-bold text-[#006233] tabular-nums whitespace-nowrap shrink-0">
                      {filteredApps.length} تطبيق
                    </span>
                  </div>
                </div>

                {/* iPhone-Style Swipeable Category Segmented Strip */}
                <div
                  role="tablist"
                  aria-label="تصنيفات التطبيقات"
                  className="no-scrollbar mb-5 flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap"
                >
                  {APP_CATEGORY_TABS.map((tab) => {
                    const active = catalogCategory === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setCatalogCategory(tab.key)}
                        className={`min-h-[38px] cursor-pointer rounded-full border px-4 py-1.5 font-display text-xs font-bold whitespace-nowrap shrink-0 transition-all active:scale-95 sm:text-sm ${
                          active
                            ? 'border-[#006233] bg-[#006233] text-white shadow-[0_2px_8px_rgba(0,98,51,0.22)]'
                            : 'border-black/[0.06] bg-white text-[#334155] hover:border-[#006233]/40 hover:bg-[#ECFDF5]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {filteredApps.length === 0 ? (
                  <div className="rounded-[22px] border border-black/[0.06] bg-white px-6 py-12 text-center shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
                    <p className="font-display text-base font-bold text-[#0A1D13]">
                      لا يوجد تطبيق مطابق للبحث الحالي
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      جرب البحث بكلمة أخرى أو اختر «الكل» لعرض جميع التطبيقات.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setCatalogSearch('');
                        setCatalogCategory('all');
                      }}
                      className="mt-4 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full bg-[#006233] px-6 py-2 text-sm font-bold text-white transition-all hover:bg-[#004A26] active:scale-95"
                    >
                      عرض كل التطبيقات
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                    {filteredApps.map((app) => (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => openAppDetail(app)}
                        style={{
                          backgroundColor: app.theme.cardBg,
                          borderColor: app.theme.cardBorder,
                        }}
                        className="group flex cursor-pointer flex-col items-center justify-center gap-3.5 rounded-[22px] border px-3.5 py-5 text-center shadow-[0_2px_12px_rgba(0,0,0,0.04)] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-8px_rgba(10,29,19,0.14)] active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#006233]"
                      >
                        <AppLogo
                          logoKey={app.logoKey}
                          theme={app.theme}
                          size="lg"
                        />
                        <span className="font-display text-base font-extrabold text-[#0A1D13] sm:text-lg">
                          {app.name}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Concise Store FAQ */}
                <div className="mt-12 rounded-2xl border border-[#D4E2DA] bg-white p-5 shadow-[0_8px_24px_-14px_rgba(0,98,51,0.1)] sm:p-7">
                  <div className="mb-4 flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#006233]">
                      <HelpCircle className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h2 className="font-display text-lg font-extrabold text-[#0A1D13] sm:text-xl">
                      أسئلة شائعة قبل الطلب
                    </h2>
                  </div>

                  <div className="divide-y divide-[#D4E2DA]">
                    {STORE_FAQS.map((item, idx) => {
                      const isOpen = openFaqIdx === idx;
                      return (
                        <div key={item.question} className="py-3">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenFaqIdx(isOpen ? null : idx)
                            }
                            aria-expanded={isOpen}
                            className="flex w-full cursor-pointer items-center justify-between gap-4 py-1 text-right font-display text-sm font-bold text-[#0A1D13] hover:text-[#006233] sm:text-base"
                          >
                            <span>{item.question}</span>
                            <ChevronDown
                              className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                                isOpen ? 'rotate-180 text-[#006233]' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                          {isOpen && (
                            <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
                              {item.answer}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          })()
        ) : customerPage === 'detail' && selectedApp ? (
          <AppDetailView
            app={
              storeApps.find((a) => a.id === selectedApp.id) || selectedApp
            }
            promo={promo}
            nowMs={nowMs}
            onBack={goToCatalog}
            onOrderApp={(draft) => setOrderDraft(draft)}
          />
        ) : customerPage === 'track' ? (
          <TrackOrderPanel
            initialOrderId={trackOrderId}
            onBack={goHome}
            onAdminUnlocked={handleTrackAdminUnlocked}
          />
        ) : customerPage === 'login' ? (
          <UnifiedLoginPanel
            initialMode={loginMode}
            onBack={goHome}
            onAuthenticated={handleUnifiedAuthenticated}
          />
        ) : customerPage === 'account' ? (
          <CustomerAccountPanel
            user={customerUser}
            token={customerToken}
            onBack={goHome}
            onOpenAuth={(mode) => goToLogin(mode)}
            onLogout={handleCustomerLogout}
            onTrackOrder={(orderId) => goToTrack(orderId)}
            onBrowseApps={goToCatalog}
          />
        ) : (
          <CustomIdeaPanel
            promo={promo}
            nowMs={nowMs}
            onBack={goHome}
            onIdeaCalculated={handleIdeaCalculated}
            onOrderIdea={(draft) => setOrderDraft(draft)}
          />
        )}
      </main>

      {/* Footer with Share Link */}
      <footer className="border-t border-[#D4E2DA] bg-[#FFFFFF]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 text-sm text-slate-600 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <div className="flex items-center gap-2">
              <CompanyLogo size="sm" />
              <span className="font-semibold text-[#004A26]">
                شركة موريتانيا للتطبيقات · موريتانيا 2026
              </span>
            </div>

            <button
              type="button"
              onClick={() => void handleCopyStoreLink()}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-[#006233]/20 bg-[#ECFDF5] px-3.5 py-1.5 text-xs font-bold text-[#006233] transition-all hover:bg-[#D1FAE5] active:scale-95"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#006233]" aria-hidden="true" />
                  <span className="text-[#006233]">تم نسخ رابط المتجر</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>نسخ رابط المتجر</span>
                </>
              )}
            </button>

            <PWAInstallButton variant="compact" />
          </div>
        </div>
      </footer>

      <OrderSheetModal
        order={orderDraft}
        currentUser={customerUser}
        onOpenAuth={() => openCustomerAuth('login')}
        onClose={() => setOrderDraft(null)}
        onTrackOrder={(orderId) => {
          setOrderDraft(null);
          goToTrack(orderId);
        }}
        onSubmitOrder={handleSubmitOrder}
      />

      <CustomerAuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleUnifiedAuthenticated}
      />

      {!adminToken && <WhatsAppWidget />}

      {/* Bottom Tab Bar with solid opaque surface so dark mode never flips it */}
      {!adminToken && (
        <nav
          aria-label="شريط تنقل التطبيق"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-black/[0.08] bg-[#FFFFFF] pb-[env(safe-area-inset-bottom)] md:hidden"
        >
          <div className="grid h-[58px] grid-cols-5 items-center px-1">
            <button
              type="button"
              onClick={goHome}
              className={`flex h-full cursor-pointer flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-transform active:scale-95 ${
                customerPage === 'home' ? 'text-[#006233]' : 'text-slate-500'
              }`}
            >
              <span
                className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                  customerPage === 'home' ? 'bg-[#006233]/12' : ''
                }`}
              >
                <Home className="h-[19px] w-[19px]" aria-hidden="true" />
              </span>
              <span className="whitespace-nowrap">الرئيسية</span>
            </button>

            <button
              type="button"
              onClick={goToCatalog}
              className={`flex h-full cursor-pointer flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-transform active:scale-95 ${
                customerPage === 'catalog' || customerPage === 'detail'
                  ? 'text-[#006233]'
                  : 'text-slate-500'
              }`}
            >
              <span
                className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                  customerPage === 'catalog' || customerPage === 'detail'
                    ? 'bg-[#006233]/12'
                    : ''
                }`}
              >
                <LayoutGrid className="h-[19px] w-[19px]" aria-hidden="true" />
              </span>
              <span className="whitespace-nowrap">التطبيقات</span>
            </button>

            <button
              type="button"
              onClick={goToCustom}
              className={`flex h-full cursor-pointer flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-transform active:scale-95 ${
                customerPage === 'custom' ? 'text-[#B45309]' : 'text-slate-600'
              }`}
            >
              <span
                className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                  customerPage === 'custom' ? 'bg-[#FFC400]/28' : ''
                }`}
              >
                <PenTool className="h-[19px] w-[19px]" aria-hidden="true" />
              </span>
              <span className="whitespace-nowrap">اطلب</span>
            </button>

            <button
              type="button"
              onClick={() => goToTrack()}
              className={`flex h-full cursor-pointer flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-transform active:scale-95 ${
                customerPage === 'track' ? 'text-[#D01C1F]' : 'text-slate-500'
              }`}
            >
              <span
                className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                  customerPage === 'track' ? 'bg-[#D01C1F]/12' : ''
                }`}
              >
                <PackageCheck className="h-[19px] w-[19px]" aria-hidden="true" />
              </span>
              <span className="whitespace-nowrap">تتبع</span>
            </button>

            <button
              type="button"
              onClick={() =>
                customerUser ? goToAccount() : goToLogin('login')
              }
              className={`flex h-full cursor-pointer flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-transform active:scale-95 ${
                customerPage === 'account' || customerPage === 'login'
                  ? 'text-[#1D4ED8]'
                  : 'text-slate-500'
              }`}
            >
              <span
                className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                  customerPage === 'account' || customerPage === 'login'
                    ? 'bg-[#1D4ED8]/12'
                    : ''
                }`}
              >
                <User className="h-[19px] w-[19px]" aria-hidden="true" />
              </span>
              <span className="whitespace-nowrap">
                {customerUser ? 'حسابي' : 'دخول'}
              </span>
            </button>
          </div>
        </nav>
      )}

      <OfflineIndicator />
    </div>
  );
}
