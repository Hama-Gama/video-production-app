// lib/budget/summarizeBudget.ts
import type { BudgetBucketKey, BudgetOverview, FinancialSummaryRow } from '@/types/budget';

// Группируем по (payment_method, currency) без допущения "cash/kaspi всегда
// в тенге" — теоретически возможен наличный расход в валюте (редко, но
// схема это не запрещает), и лучше не потерять такую строку молча.
export function summarizeBudget(rows: FinancialSummaryRow[]): BudgetOverview {
  const buckets: BudgetOverview['buckets'] = {};

  for (const row of rows) {
    const key: BudgetBucketKey = `${row.payment_method}_${row.currency}`;
    buckets[key] = {
      paymentMethod: row.payment_method,
      currency: row.currency,
      totalPlanned: row.total_planned,
      totalActual: row.total_actual,
    };
  }

  return {
    buckets,
    cashKZT: buckets['cash_KZT'] ?? null,
    kaspiKZT: buckets['kaspi_KZT'] ?? null,
  };
}
