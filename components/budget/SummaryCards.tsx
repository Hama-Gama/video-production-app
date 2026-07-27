// components/budget/SummaryCards.tsx
'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useBudget } from '@/lib/hooks/useBudget';
import type { BudgetBucket } from '@/types/budget';

function formatMoney(amount: number, currency: string): string {
  const symbol = currency === 'USD' ? '$' : '₸';
  return `${amount.toLocaleString('ru-RU')} ${symbol}`;
}

function BudgetCard({ title, bucket, hint }: { title: string; bucket: BudgetBucket | null; hint?: string }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {bucket ? (
          <>
            <p className="text-2xl font-semibold tabular-nums">{formatMoney(bucket.totalPlanned, bucket.currency)}</p>
            <p className="text-xs text-muted-foreground">
              Факт: {formatMoney(bucket.totalActual, bucket.currency)}
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Пока нет статей</p>
        )}
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

export function SummaryCards() {
  const { data, isLoading } = useBudget();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
    );
  }

  const buckets = data?.buckets ?? {};
  // "Иностранная карта" всегда отдельными карточками по валютам — никогда
  // не складываем с KZT-суммами Kaspi/наличных (см. раздел 5, п.25 спеки).
  const foreignBuckets = Object.values(buckets).filter((b) => b.paymentMethod === 'card_foreign');

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <BudgetCard title="Снять наличными" bucket={data?.cashKZT ?? null} hint="До первого дня съёмки" />
      <BudgetCard title="Нужно на Kaspi Gold" bucket={data?.kaspiKZT ?? null} hint="До первого дня съёмки" />
      {foreignBuckets.length > 0 ? (
        foreignBuckets.map((b) => (
          <BudgetCard
            key={`${b.paymentMethod}_${b.currency}`}
            title={`Иностранная карта (${b.currency})`}
            bucket={b}
          />
        ))
      ) : (
        <BudgetCard title="Иностранная карта" bucket={null} />
      )}
    </div>
  );
}
