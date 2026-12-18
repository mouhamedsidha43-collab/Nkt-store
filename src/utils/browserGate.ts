declare global {
  interface Window {
    __nkcIsChromeBrowser?: boolean;
  }
  interface Navigator {
    brave?: unknown;
  }
}

const NON_CHROME_UA_PATTERN =
  /SamsungBrowser|Edg\/|EdgA\/|EdgiOS\/|OPR\/|Opera|OPiOS\/|Firefox|FxiOS\/|YaBrowser|UCBrowser|DuckDuckGo|Vivaldi|MiuiBrowser|XiaoMi|HuaweiBrowser|HMSCore|QQBrowser|MicroMessenger|FBAN|FBAV|FB_IAB|Instagram|TikTok|BytedanceWebview|musical_ly|Snapchat|Telegram|WhatsApp|Line\/|PHX\/|Whale\/|; wv\)/i;

export function isChromeBrowser(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return true;
  }

  const ua = navigator.userAgent || '';

  // Never block iPhone/iPad or Desktop computers — apply gate on Android only
  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  if (!isAndroid || isIOS) {
    return true;
  }

  // On Android: explicitly block Samsung Internet and other non-Chrome browsers / in-app WebViews
  if (NON_CHROME_UA_PATTERN.test(ua)) {
    return false;
  }

  // Block Brave (which spoofs Chrome's userAgent string)
  if (typeof navigator.brave !== 'undefined') {
    return false;
  }

  // Block Android WebView disguised without "; wv)"
  if (/Version\/\d+\.\d+/i.test(ua) && /Chrome\//i.test(ua)) {
    return false;
  }

  // Allow Google Chrome on Android only
  return /Chrome\//i.test(ua);
}

export function getChromeIntentUrl(locationObj?: Location): string {
  const loc =
    locationObj || (typeof window !== 'undefined' ? window.location : null);
  if (!loc) {
    return 'intent://#Intent;scheme=https;package=com.android.chrome;end';
  }
  const hostAndPath = `${loc.host}${loc.pathname}${loc.search}`;
  return `intent://${hostAndPath}#Intent;scheme=https;package=com.android.chrome;end`;
}
