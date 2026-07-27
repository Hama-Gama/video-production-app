// components/budget/PaymentMethodSplit.tsx
'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useKaspiPayouts } from '@/lib/hooks/useKaspiPayouts';

export function PaymentMethodSplit() {
  const { data: payouts, isLoading } = useKaspiPayouts();

  if (isLoading) return <p className="text-sm text-muted-foreground">Загрузка…</p>;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Кому перевести через Kaspi Gold</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {!payouts || payouts.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Пока никому не включён Kaspi, или ещё никто не заполнил реквизиты.
          </p>
        ) : (
          payouts.map((p) => (
            <div key={p.memberId} className="flex items-center justify-between rounded-md border px-3 py-2">
              <div>
                <p className="text-sm font-medium">{p.fullName}</p>
                <p className="text-xs text-muted-foreground">
                  {p.kaspiPhone}
                  {p.kaspiDisplayName && ` · ${p.kaspiDisplayName}`}
                  {!p.kaspiIsOwn && p.kaspiOwnerRelation && <span> → номер: {p.kaspiOwnerRelation}</span>}
                </p>
              </div>
              <div className="text-right">
                {p.totalPlanned > 0 ? (
                  <>
                    <p className="text-sm font-medium tabular-nums">
                      {p.totalPlanned.toLocaleString('ru-RU')} ₸
                    </p>
                    {!p.kaspiIsOwn && (
                      <Badge variant="secondary" className="mt-1 text-[10px]">
                        чужой номер
                      </Badge>
                    )}
                  </>
                ) : (
                  <Badge variant="outline" className="text-xs">
                    нет привязанных статей
                  </Badge>
                )}
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
