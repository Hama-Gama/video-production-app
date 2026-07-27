// lib/hooks/useBudget.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import { summarizeBudget } from '@/lib/budget/summarizeBudget';
import type { FinancialSummaryRow, BudgetOverview } from '@/types/budget';

// В отличие от useExpenses() (сырой список статей для /budget), этот хук
// читает уже агрегированный v_financial_summary — суммы по (payment_method,
// currency), без построчной детализации. Именно на нём будут строиться
// SummaryCards/PaymentMethodSplit в Дне 8 ("сколько снять налом" и т.п.).
export function useBudget() {
  return useQuery({
    queryKey: ['financial-summary'],
    queryFn: async (): Promise<BudgetOverview> => {
      const supabase = createClient();
      const { data, error } = await supabase.from('v_financial_summary').select('*');

      if (error) throw new Error(error.message);
      return summarizeBudget((data ?? []) as FinancialSummaryRow[]);
    },
    staleTime: 30 * 1000,
  });
}
