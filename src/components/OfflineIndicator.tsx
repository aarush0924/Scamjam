import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-lg bg-[#FFFBEB] dark:bg-[#261909] border border-[#F59E0B]/50 dark:border-[#D97706]/60 px-3 py-2 text-xs font-medium text-[#92400E] dark:text-[#FBBF24] shadow-md"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Offline — Cached checks and local tools remain available.</span>
    </div>
  );
}
