// lib/hooks/useOfflineSync.ts
'use client';

import { useEffect, useState } from 'react';

interface OfflineSyncState {
  isOnline: boolean;
}

// Единая точка правды про статус сети. Специально НЕ дублирует retry-логику
// самих запросов (это уже сделано внутри queryFn в useWeather.ts /
// useCalendarEvents.ts — см. write-through + fallback на lib/offline/db.ts) —
// этот хук только про UI-индикацию (OfflineIndicator.tsx) и триггер
// ре-фетча React Query при возврате сети.
export function useOfflineSync(): OfflineSyncState {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    function handleOnline() {
      setIsOnline(true);
    }
    function handleOffline() {
      setIsOnline(false);
    }

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return { isOnline };
}
