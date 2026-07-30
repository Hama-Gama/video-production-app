// lib/hooks/useTeamRoster.ts
'use client';

import { useQuery } from '@tanstack/react-query';

export interface TeamRosterMember {
  id: string;
  full_name: string;
  full_name_confirmed: string | null;
  role: string;
  avatar_url: string | null;
  status: 'confirmed' | 'pending' | 'blocked';
  membership_type: 'crew' | 'candidate';
  phone: string | null;
  whatsapp_link: string | null;
  telegram_username: string | null;
  kaspi_enabled: boolean;
  kaspi_phone: string | null;
  kaspi_display_name: string | null;
  kaspi_is_own: boolean;
  kaspi_owner_relation: string | null;
}

// Без token — расчёт на то, что запрос идёт с сессионным cookie админа
// (страница уже защищена proxy.ts + requireAdmin() внутри route.ts).
// С token — режим подтверждённого участника ("все видят всех", раздел 4.8).
export function useTeamRoster(token?: string) {
  return useQuery({
    queryKey: ['team-roster', token ?? 'admin'],
    queryFn: async (): Promise<TeamRosterMember[]> => {
      const url = token ? `/api/team/list?token=${encodeURIComponent(token)}` : '/api/team/list';
      const res = await fetch(url);
      if (!res.ok) throw new Error('Не удалось загрузить команду');
      return res.json();
    },
    staleTime: 30 * 1000,
  });
}
