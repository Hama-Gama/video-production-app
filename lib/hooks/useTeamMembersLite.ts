// lib/hooks/useTeamMembersLite.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';

export interface TeamMemberLite {
  id: string;
  full_name: string;
  membership_type: string;
}

// Намеренно узкий хук (id + full_name + membership_type), а не полноценный
// useTeamMembers.ts — тот появится в День 11 с аватарами, Kaspi, статусами
// и т.д. Здесь нужен только список для выбора партнёра в SceneMatrixTable,
// тащить туда весь Team Hub было бы преждевременно.
export function useTeamMembersLite() {
  return useQuery({
    queryKey: ['team-members-lite'],
    queryFn: async (): Promise<TeamMemberLite[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('team_members')
        .select('id, full_name, membership_type')
        .order('full_name', { ascending: true });

      if (error) throw new Error(error.message);
      return data ?? [];
    },
    staleTime: 60 * 1000,
  });
}
