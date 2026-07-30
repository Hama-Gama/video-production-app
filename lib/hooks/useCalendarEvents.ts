// lib/hooks/useCalendarEvents.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import type { CalendarEventWithPartner } from '@/types/calendar';

export function useCalendarEvents() {
  return useQuery({
    queryKey: ['calendar-events'],
    queryFn: async (): Promise<CalendarEventWithPartner[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('calendar_events')
        .select('*, partner:team_members(id, full_name)')
        .order('event_date', { ascending: true });

      if (error) throw new Error(error.message);
      return (data ?? []) as unknown as CalendarEventWithPartner[];
    },
    staleTime: 30 * 1000,
  });
}
