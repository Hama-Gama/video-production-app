// lib/hooks/useExpenses.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';

export interface Expense {
  id: string;
  category: string;
  payment_method: 'kaspi' | 'cash' | 'card_foreign';
  currency: 'KZT' | 'USD';
  planned_amount: number;
  actual_amount: number;
  paid_at: string | null;
  note: string | null;
}

export function useExpenses() {
  return useQuery({
    queryKey: ['expenses'],
    queryFn: async (): Promise<Expense[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('expenses')
        .select('*')
        .order('category', { ascending: true });

      if (error) throw new Error(error.message);
      return data ?? [];
    },
    staleTime: 30 * 1000,
  });
}
