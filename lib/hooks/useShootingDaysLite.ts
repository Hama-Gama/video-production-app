// lib/hooks/useShootingDaysLite.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';

export interface ShootingDayLite {
  id: string;
  title: string;
  event_date: string;
}

// Узкий хук по аналогии с useTeamMembersLite — полноценный календарь
// (День 10) ещё не построен, а форма конфигурации хранения уже сейчас
// должна знать список съёмочных смен, чтобы привязать к ним расчёт.
export function useShootingDaysLite() {
  return useQuery({
    queryKey: ['shooting-days-lite'],
    queryFn: async (): Promise<ShootingDayLite[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('calendar_events')
        .select('id, title, event_date')
        .eq('event_type', 'shooting_day')
        .order('event_date', { ascending: true });

      if (error) throw new Error(error.message);
      return data ?? [];
    },
    staleTime: 60 * 1000,
  });
}
