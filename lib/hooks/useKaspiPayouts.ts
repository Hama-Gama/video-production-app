// lib/hooks/useKaspiPayouts.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';

export interface KaspiPayout {
  memberId: string;
  fullName: string;
  kaspiPhone: string;
  kaspiDisplayName: string | null;
  kaspiIsOwn: boolean;
  kaspiOwnerRelation: string | null;
  totalPlanned: number;
  totalActual: number;
}

export function useKaspiPayouts() {
  return useQuery({
    queryKey: ['kaspi-payouts'],
    queryFn: async (): Promise<KaspiPayout[]> => {
      const supabase = createClient();

      // Фильтр строго по kaspi_enabled = true and kaspi_phone is not null —
      // иначе в список попадут те, кому админ включил флаг, но кто ещё не
      // успел заполнить свои данные (см. PROJECT SPEC, раздел 4.7).
      const { data: members, error: membersError } = await supabase
        .from('team_members')
        .select(
          'id, full_name, full_name_confirmed, kaspi_phone, kaspi_display_name, kaspi_is_own, kaspi_owner_relation'
        )
        .eq('kaspi_enabled', true)
        .not('kaspi_phone', 'is', null);

      if (membersError) throw new Error(membersError.message);
      if (!members || members.length === 0) return [];

      const memberIds = members.map((m) => m.id);

      const { data: expenses, error: expensesError } = await supabase
        .from('expenses')
        .select('related_team_member_id, planned_amount, actual_amount')
        .in('related_team_member_id', memberIds)
        .eq('payment_method', 'kaspi');

      if (expensesError) throw new Error(expensesError.message);

      return members.map((m) => {
        const memberExpenses = (expenses ?? []).filter((e) => e.related_team_member_id === m.id);
        return {
          memberId: m.id,
          fullName: m.full_name_confirmed || m.full_name,
          kaspiPhone: m.kaspi_phone as string,
          kaspiDisplayName: m.kaspi_display_name,
          kaspiIsOwn: m.kaspi_is_own,
          kaspiOwnerRelation: m.kaspi_owner_relation,
          totalPlanned: memberExpenses.reduce((sum, e) => sum + Number(e.planned_amount), 0),
          totalActual: memberExpenses.reduce((sum, e) => sum + Number(e.actual_amount), 0),
        };
      });
    },
    staleTime: 30 * 1000,
  });
}
