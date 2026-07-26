// components/budget/AddExpenseForm.tsx
'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { createExpense } from '@/app/(admin)/budget/actions';

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  kaspi: 'Kaspi Gold',
  cash: 'Наличные',
  card_foreign: 'Иностранная карта',
};

export function AddExpenseForm() {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'kaspi' | 'cash' | 'card_foreign'>('kaspi');
  const [currency, setCurrency] = useState<'KZT' | 'USD'>('KZT');
  const [plannedAmount, setPlannedAmount] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Иностранная карта почти всегда означает валютный платёж — подставляем
  // USD по умолчанию, но не запрещаем поменять обратно вручную.
  function handlePaymentMethodChange(value: string) {
    const method = value as typeof paymentMethod;
    setPaymentMethod(method);
    if (method === 'card_foreign') setCurrency('USD');
    else setCurrency('KZT');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!category.trim() || !plannedAmount) {
      toast.error('Укажите категорию и сумму');
      return;
    }
    setSubmitting(true);
    const result = await createExpense({
      category: category.trim(),
      payment_method: paymentMethod,
      currency,
      planned_amount: Number(plannedAmount),
      actual_amount: 0,
      note: note.trim() || null,
    });
    setSubmitting(false);

    if (result.error) {
      toast.error(result.error);
      return;
    }

    toast.success(`«${category}» добавлено в смету`);
    setCategory('');
    setPlannedAmount('');
    setNote('');
    queryClient.invalidateQueries({ queryKey: ['expenses'] });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Добавить статью расходов</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label>Категория</Label>
              <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Монтаж" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Способ оплаты</Label>
              <Select value={paymentMethod} onValueChange={handlePaymentMethodChange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label>Плановая сумма</Label>
              <Input
                type="number"
                value={plannedAmount}
                onChange={(e) => setPlannedAmount(e.target.value)}
                placeholder="150000"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Валюта</Label>
              <Select value={currency} onValueChange={(v) => setCurrency(v as 'KZT' | 'USD')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="KZT">KZT (₸)</SelectItem>
                  <SelectItem value="USD">USD ($)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Заметка (необязательно)</Label>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="Монтажёр Х, договорная ставка"
            />
          </div>

          <Button type="submit" disabled={submitting} className="w-fit">
            {submitting ? 'Добавляем…' : 'Добавить в смету'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
