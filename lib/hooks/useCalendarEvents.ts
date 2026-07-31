// lib/hooks/useCalendarEvents.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import type { CalendarEventWithPartner } from '@/types/calendar';
import { cacheCalendarEvents, getCachedCalendarEvents } from '@/lib/offline/db';

export function useCalendarEvents() {
  return useQuery({
    queryKey: ['calendar-events'],
    queryFn: async (): Promise<CalendarEventWithPartner[]> => {
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from('calendar_events')
          .select('*, partner:team_members(id, full_name)')
          .order('event_date', { ascending: true });

        if (error) throw new Error(error.message);

        const events = (data ?? []) as unknown as CalendarEventWithPartner[];
        // Write-through: кэшируем весь список одним блоком (см. lib/offline/db.ts,
        // стор calendarEvents — ключ 'all', не по одной записи).
        void cacheCalendarEvents(events).catch((cacheErr) =>
          console.warn('[useCalendarEvents] не удалось закэшировать список в idb', cacheErr)
        );
        return events;
      } catch (err) {
        // supabase-js кидает ошибку и при обрыве сети, и при реальной ошибке
        // RLS/SQL — отличить их надёжно нельзя, поэтому в обоих случаях пробуем
        // фоллбэк на кэш, но громко предупреждаем в консоли (чтобы не маскировать
        // настоящий баг тихим "успехом" из старых данных).
        console.warn('[useCalendarEvents] запрос не удался, пробую кэш из idb', err);
        const cached = await getCachedCalendarEvents();
        if (cached) return cached.data;
        throw err;
      }
    },
    staleTime: 30 * 1000,
  });
}
