// components/callsheet/CallSheetOfflineSync.tsx
'use client';

import { useEffect } from 'react';
import type { CalendarEventWithPartner } from '@/types/calendar';
import { cacheCallSheet } from '@/lib/offline/db';

interface CallSheetOfflineSyncProps {
  event: CalendarEventWithPartner;
}

// Ничего не рендерит — единственная задача: как только страница колл-шита
// (Server Component) отдала данные клиенту, положить их в idb "на будущее".
// Это позволяет актёру/крю открыть колл-шит на wifi заранее и рассчитывать
// на офлайн-доступ позже, а не только на то, что HTML уже закэширован
// service worker'ом с прошлого визита (см. lib/offline/db.ts, стор callSheets).
export function CallSheetOfflineSync({ event }: CallSheetOfflineSyncProps) {
  useEffect(() => {
    void cacheCallSheet(event.id, event).catch((cacheErr) =>
      console.warn('[CallSheetOfflineSync] не удалось закэшировать колл-шит в idb', cacheErr)
    );
  }, [event]);

  return null;
}
