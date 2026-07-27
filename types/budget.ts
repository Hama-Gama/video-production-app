// types/budget.ts

export type PaymentMethod = 'kaspi' | 'cash' | 'card_foreign';
export type Currency = 'KZT' | 'USD';

// Одна строка = один агрегат из v_financial_summary (payment_method × currency).
export interface FinancialSummaryRow {
  payment_method: PaymentMethod;
  currency: Currency;
  total_planned: number;
  total_actual: number;
}

// Ключ вида "kaspi_KZT", "card_foreign_USD" и т.п. — группировка без
// допущений вида "cash всегда в тенге" (см. lib/budget/summarizeBudget.ts).
export type BudgetBucketKey = `${PaymentMethod}_${Currency}`;

export interface BudgetBucket {
  paymentMethod: PaymentMethod;
  currency: Currency;
  totalPlanned: number;
  totalActual: number;
}

export interface BudgetOverview {
  buckets: Record<BudgetBucketKey, BudgetBucket>;
  // Быстрый доступ к самому частому кейсу проекта (раздел 1 спеки:
  // "сколько снять налом" и "сколько нужно на Kaspi" — обе почти всегда в KZT).
  cashKZT: BudgetBucket | null;
  kaspiKZT: BudgetBucket | null;
}
