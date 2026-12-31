import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWA';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-amber-100 text-amber-950 dark:bg-amber-500/20 dark:text-amber-200 border-b border-amber-200 dark:border-amber-500/30 px-4 py-2 text-xs font-medium flex items-center justify-center gap-2"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Modo sin conexión · Los horarios guardados siguen funcionando en tu dispositivo.</span>
    </div>
  );
}
