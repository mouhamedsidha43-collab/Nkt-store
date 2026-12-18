import {useCallback, useEffect, useState} from 'react';
import {registerSW} from 'virtual:pwa-register';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'; platform: string}>;
}

declare global {
  interface Window {
    __nkcDeferredInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

export type InstallMethod =
  | 'native_prompt'
  | 'browser_menu'
  | 'standalone_launch';

export type NativeInstallOutcome = 'accepted' | 'dismissed' | 'unavailable';

const DEVICE_ID_KEY = 'nkc_device_id_v1';
const INSTALL_SYNCED_SESSION_KEY = 'nkc_pwa_install_synced_v2';
const CUSTOMER_TOKEN_KEY = 'nkc_customer_token_v1';

const APP_WARM_ASSETS = [
  '/',
  '/manifest.json',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-192x192.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/icon.svg',
];

// Module-level singleton state so deferredPrompt and install listeners work
// consistently across App root and any PWAInstallButton instance.
let sharedDeferredPrompt: BeforeInstallPromptEvent | null = null;
let sharedIsInstalled = false;
let initializedGlobalListeners = false;
let promptTriggeredByButton = false;
let lastSyncKey = '';
const subscribers = new Set<() => void>();

function notifySubscribers() {
  for (const fn of subscribers) {
    fn();
  }
}

function getOrCreateDeviceId(): string {
  if (typeof window === 'undefined') return 'srv';
  try {
    const existing = window.localStorage.getItem(DEVICE_ID_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `dev_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`
        : `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(DEVICE_ID_KEY, generated);
    return generated;
  } catch {
    return `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }
}

function detectDeviceDetails(): {
  platform: string;
  deviceLabel: string;
  browser: string;
  screen: string;
} {
  if (typeof navigator === 'undefined') {
    return {
      platform: 'Mobile',
      deviceLabel: 'هاتف ذكي',
      browser: 'Browser',
      screen: '',
    };
  }
  const ua = navigator.userAgent || '';
  const lower = ua.toLowerCase();

  let platform = 'Mobile';
  let deviceLabel = 'هاتف محمول';
  if (/ipad/.test(lower)) {
    platform = 'iOS';
    deviceLabel = 'آيباد (iPad)';
  } else if (/iphone|ipod/.test(lower)) {
    platform = 'iOS';
    deviceLabel = 'آيفون (iPhone)';
  } else if (/android/.test(lower)) {
    platform = 'Android';
    deviceLabel = 'هاتف أندرويد';
  } else if (/windows/.test(lower)) {
    platform = 'Windows';
    deviceLabel = 'كمبيوتر ويندوز';
  } else if (/macintosh|mac os x/.test(lower)) {
    platform = 'Mac';
    deviceLabel = 'كمبيوتر ماك';
  } else if (/linux/.test(lower)) {
    platform = 'Linux';
    deviceLabel = 'جهاز لينكس';
  }

  let browser = 'Browser';
  if (/samsungbrowser/.test(lower)) browser = 'Samsung Internet';
  else if (/edg\//.test(lower) || /edga\//.test(lower) || /edgios\//.test(lower))
    browser = 'Edge';
  else if (/opr\//.test(lower) || /opera/.test(lower)) browser = 'Opera';
  else if (/crios\//.test(lower) || (/chrome\//.test(lower) && !/edg/.test(lower)))
    browser = 'Chrome';
  else if (/fxios\//.test(lower) || /firefox\//.test(lower)) browser = 'Firefox';
  else if (/safari\//.test(lower) && !/chrome/.test(lower)) browser = 'Safari';

  const screen =
    typeof window !== 'undefined' && window.screen
      ? `${window.screen.width}×${window.screen.height}`
      : '';

  return {platform, deviceLabel, browser, screen};
}

function detectInAppBrowser(ua: string): boolean {
  const lower = ua.toLowerCase();
  return (
    /whatsapp|fban|fbav|fb_iab|instagram|tiktok|bytedancewebview|musical_ly|snapchat|telegram|line\/|micromessenger|; wv\)/i.test(
      lower
    ) ||
    (/android/.test(lower) &&
      /version\/\d+\.\d+/.test(lower) &&
      /chrome\//.test(lower) &&
      !/samsungbrowser/.test(lower))
  );
}

function checkStandaloneContext(): {standalone: boolean; viaPwaQuery: boolean} {
  if (typeof window === 'undefined') {
    return {standalone: false, viaPwaQuery: false};
  }
  const params = new URLSearchParams(window.location.search);
  const viaPwaQuery = params.get('source') === 'pwa';
  const navStandalone =
    (window.navigator as unknown as {standalone?: boolean}).standalone === true;
  const mediaStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches;

  return {
    standalone: viaPwaQuery || navStandalone || mediaStandalone,
    viaPwaQuery,
  };
}

export function reportRealInstall(
  method: InstallMethod,
  platformOverride?: string,
  force: boolean = false,
  authToken?: string | null
): void {
  if (typeof window === 'undefined') return;
  const deviceId = getOrCreateDeviceId();
  let token = authToken || '';
  if (!token) {
    try {
      token = window.localStorage.getItem(CUSTOMER_TOKEN_KEY) || '';
    } catch {
      token = '';
    }
  }

  const syncKey = `${deviceId}:${method}:${token ? 'auth' : 'anon'}`;
  if (!force) {
    if (lastSyncKey === syncKey) return;
    try {
      if (
        method === 'standalone_launch' &&
        window.sessionStorage.getItem(INSTALL_SYNCED_SESSION_KEY) === syncKey
      ) {
        return;
      }
      window.sessionStorage.setItem(INSTALL_SYNCED_SESSION_KEY, syncKey);
    } catch {
      // Ignore storage failures
    }
  }
  lastSyncKey = syncKey;

  const info = detectDeviceDetails();
  const headers: Record<string, string> = {'Content-Type': 'application/json'};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  void fetch('/api/installs', {
    method: 'POST',
    headers,
    keepalive: true,
    body: JSON.stringify({
      deviceId,
      platform: platformOverride || info.platform,
      deviceLabel: info.deviceLabel,
      browser: info.browser,
      screen: info.screen,
      method,
    }),
  }).catch(() => {});
}

function initGlobalListeners() {
  if (initializedGlobalListeners || typeof window === 'undefined') return;
  initializedGlobalListeners = true;

  // Pick up any beforeinstallprompt captured by index.html before React loaded
  if (window.__nkcDeferredInstallPrompt) {
    sharedDeferredPrompt = window.__nkcDeferredInstallPrompt;
  }

  const {standalone, viaPwaQuery} = checkStandaloneContext();
  sharedIsInstalled = standalone;

  if (viaPwaQuery) {
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('source');
      const cleaned =
        url.pathname + (url.searchParams.toString() ? `?${url.searchParams}` : '') + url.hash;
      window.history.replaceState(null, '', cleaned || '/');
    } catch {
      // Ignore URL cleanup error
    }
  }

  if (standalone) {
    reportRealInstall('standalone_launch');
  }

  if ('serviceWorker' in navigator) {
    try {
      registerSW({
        immediate: true,
        onRegisteredSW(_swUrl, registration) {
          if (registration) {
            void registration.update().catch(() => {});
          }
        },
      });
    } catch {
      void navigator.serviceWorker
        .register('/sw.js', {scope: '/'})
        .then((reg) => reg.update().catch(() => {}))
        .catch(() => {});
    }
  }

  const handleBeforeInstallPrompt = (e: Event) => {
    e.preventDefault();
    const promptEvt = e as BeforeInstallPromptEvent;
    sharedDeferredPrompt = promptEvt;
    window.__nkcDeferredInstallPrompt = promptEvt;
    notifySubscribers();
  };

  const handleAppInstalled = () => {
    sharedIsInstalled = true;
    sharedDeferredPrompt = null;
    window.__nkcDeferredInstallPrompt = null;
    const method: InstallMethod = promptTriggeredByButton
      ? 'native_prompt'
      : 'browser_menu';
    promptTriggeredByButton = false;
    reportRealInstall(method, undefined, true);
    notifySubscribers();
  };

  window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  window.addEventListener('appinstalled', handleAppInstalled);

  // Detect live transition to standalone display mode right after browser install
  const standaloneMql = window.matchMedia('(display-mode: standalone)');
  const handleDisplayModeChange = (ev: MediaQueryListEvent) => {
    if (ev.matches) {
      sharedIsInstalled = true;
      sharedDeferredPrompt = null;
      window.__nkcDeferredInstallPrompt = null;
      reportRealInstall('standalone_launch', undefined, true);
      notifySubscribers();
    }
  };
  if (typeof standaloneMql.addEventListener === 'function') {
    standaloneMql.addEventListener('change', handleDisplayModeChange);
  }
}

if (typeof window !== 'undefined') {
  initGlobalListeners();
}

export async function prepareAppForInstall(): Promise<void> {
  if (typeof window === 'undefined') return;

  if ('serviceWorker' in navigator) {
    try {
      const existing = await navigator.serviceWorker.getRegistration('/');
      const reg =
        existing ||
        (await navigator.serviceWorker.register('/sw.js', {scope: '/'}));
      await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((resolve) => setTimeout(resolve, 1100)),
      ]);
      const worker = reg.active || navigator.serviceWorker.controller;
      if (worker) {
        worker.postMessage({type: 'WARM_CACHE'});
      }
    } catch {
      // Continue cleanly even if SW warm fails
    }
  }

  if ('caches' in window) {
    try {
      const cache = await caches.open('mauritania-apps-v10');
      await Promise.allSettled(
        APP_WARM_ASSETS.map(async (url) => {
          const matched = await cache.match(url);
          if (matched) return;
          const res = await fetch(url);
          if (res.ok) {
            await cache.put(url, res);
          }
        })
      );
    } catch {
      // Ignore cache quota or private-mode errors
    }
  }
}

export function hasNativePrompt(): boolean {
  if (typeof window === 'undefined') return false;
  if (!sharedDeferredPrompt && window.__nkcDeferredInstallPrompt) {
    sharedDeferredPrompt = window.__nkcDeferredInstallPrompt;
  }
  return !!sharedDeferredPrompt;
}

export async function waitForNativePrompt(timeoutMs = 1400): Promise<boolean> {
  if (hasNativePrompt()) return true;
  return new Promise((resolve) => {
    const start = Date.now();
    const timer = window.setInterval(() => {
      if (hasNativePrompt()) {
        window.clearInterval(timer);
        resolve(true);
        return;
      }
      if (Date.now() - start >= timeoutMs) {
        window.clearInterval(timer);
        resolve(false);
      }
    }, 60);
  });
}

export function usePWAInstall() {
  const [, forceUpdate] = useState(0);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);
  const [isInIframe, setIsInIframe] = useState(false);

  useEffect(() => {
    initGlobalListeners();

    try {
      setIsInIframe(window.self !== window.top);
    } catch {
      setIsInIframe(true);
    }

    const ua = window.navigator.userAgent || '';
    const lower = ua.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(lower));
    setIsAndroid(/android/.test(lower));
    setIsInAppBrowser(detectInAppBrowser(ua));

    const onChange = () => forceUpdate((n) => n + 1);
    subscribers.add(onChange);
    return () => {
      subscribers.delete(onChange);
    };
  }, []);

  const triggerNativeInstall =
    useCallback(async (): Promise<NativeInstallOutcome> => {
      if (!sharedDeferredPrompt && typeof window !== 'undefined' && window.__nkcDeferredInstallPrompt) {
        sharedDeferredPrompt = window.__nkcDeferredInstallPrompt;
      }
      if (!sharedDeferredPrompt) return 'unavailable';
      const promptEvent = sharedDeferredPrompt;
      try {
        promptTriggeredByButton = true;
        await promptEvent.prompt();
        const {outcome, platform} = await promptEvent.userChoice;
        if (outcome === 'accepted') {
          sharedIsInstalled = true;
          sharedDeferredPrompt = null;
          window.__nkcDeferredInstallPrompt = null;
          reportRealInstall('native_prompt', platform || undefined, true);
          notifySubscribers();
          return 'accepted';
        }
        promptTriggeredByButton = false;
        sharedDeferredPrompt = null;
        window.__nkcDeferredInstallPrompt = null;
        notifySubscribers();
        return 'dismissed';
      } catch {
        promptTriggeredByButton = false;
        sharedDeferredPrompt = null;
        window.__nkcDeferredInstallPrompt = null;
        notifySubscribers();
        return 'unavailable';
      }
    }, []);

  const install = useCallback(async () => {
    const result = await triggerNativeInstall();
    return result === 'accepted';
  }, [triggerNativeInstall]);

  return {
    isInstallable: !!sharedDeferredPrompt,
    isInstalled: sharedIsInstalled,
    isIOS,
    isAndroid,
    isInAppBrowser,
    isInIframe,
    install,
    triggerNativeInstall,
  };
}
