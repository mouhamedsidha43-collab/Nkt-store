import {WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[68px] left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 items-center justify-center gap-2 rounded-2xl border border-amber-300/70 bg-white/92 px-3.5 py-2 text-xs font-semibold text-amber-950 shadow-[0_8px_24px_rgba(0,0,0,0.1)] backdrop-blur-xl md:bottom-5"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
      <span className="truncate">التطبيق يعمل بالإنترنت — يرجى التأكد من اتصالك بالشبكة</span>
    </div>
  );
}
