// components/shared/OfflineIndicator.tsx
'use client';

import { WifiOff } from 'lucide-react';
import { useOfflineSync } from '@/lib/hooks/useOfflineSync';
import { cn } from '@/lib/utils';

interface OfflineIndicatorProps {
  className?: string;
}

// Показывается ТОЛЬКО когда сети нет — намеренно не рендерим "зелёный"
// индикатор онлайна, чтобы не засорять интерфейс на площадке (ночная смена,
// тёмная тема, раздел 1 спеки). Данные в этот момент — из idb-кэша
// (lib/offline/db.ts), см. фоллбэк в useWeather.ts / useCalendarEvents.ts.
export function OfflineIndicator({ className }: OfflineIndicatorProps) {
  const { isOnline } = useOfflineSync();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className={cn(
        'flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive',
        className
      )}
    >
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>
        Нет соединения — показаны последние сохранённые данные
      </span>
    </div>
  );
}
