// components/budget/ExpensesList.tsx
'use client';

import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useExpenses } from '@/lib/hooks/useExpenses';
import { deleteExpense } from '@/app/(admin)/budget/actions';

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  kaspi: 'Kaspi Gold',
  cash: 'Наличные',
  card_foreign: 'Иностр. карта',
};

const CURRENCY_SYMBOL: Record<string, string> = { KZT: '₸', USD: '$' };

// Простой список без сводных карточек ("сколько снять налом" и т.п.) —
// это отдельная задача Дня 7-8 (v_financial_summary + PaymentMethodSplit
// + SummaryCards). Здесь только "увидеть и удалить".
export function ExpensesList() {
  const { data: expenses, isLoading } = useExpenses();
  const queryClient = useQueryClient();

  async function handleDelete(id: string) {
    const result = await deleteExpense(id);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success('Удалено');
    queryClient.invalidateQueries({ queryKey: ['expenses'] });
    queryClient.invalidateQueries({ queryKey: ['financial-summary'] });
  }

  if (isLoading) return <p className="text-sm text-muted-foreground">Загрузка…</p>;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Смета — все статьи</CardTitle>
      </CardHeader>
      <CardContent>
        {!expenses || expenses.length === 0 ? (
          <p className="text-sm text-muted-foreground">Пока ни одной статьи расходов не добавлено.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Категория</TableHead>
                <TableHead>Способ оплаты</TableHead>
                <TableHead>План</TableHead>
                <TableHead>Факт</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {expenses.map((e) => (
                <TableRow key={e.id}>
                  <TableCell>
                    <div className="font-medium">{e.category}</div>
                    {e.note && <div className="text-xs text-muted-foreground">{e.note}</div>}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">
                      {PAYMENT_METHOD_LABELS[e.payment_method] ?? e.payment_method}
                    </Badge>
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {e.planned_amount.toLocaleString('ru-RU')} {CURRENCY_SYMBOL[e.currency] ?? e.currency}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {e.actual_amount.toLocaleString('ru-RU')} {CURRENCY_SYMBOL[e.currency] ?? e.currency}
                  </TableCell>
                  <TableCell>
                    <Button size="icon" variant="ghost" onClick={() => handleDelete(e.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
