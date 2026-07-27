// components/storage/ProjectStorageSummary.tsx
'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useShootingDayStorageConfigs } from '@/lib/hooks/useShootingDayStorageConfigs';
import {
  calculateDayStorage,
  estimateProvisioningGB,
  REDUNDANCY_COPIES,
  formatGB,
} from '@/lib/storage/calculateStorage';
import { createCloudStorageExpense } from '@/app/(admin)/storage/actions';

export function ProjectStorageSummary() {
  const { data: configs, isLoading } = useShootingDayStorageConfigs();
  const queryClient = useQueryClient();
  const [costPerTbPerMonth, setCostPerTbPerMonth] = useState('6');
  const [months, setMonths] = useState('3');
  const [addingExpense, setAddingExpense] = useState(false);

  const rows = useMemo(() => {
    return (configs ?? []).map((c) => {
      const breakdown = calculateDayStorage({
        cameraBitrateMbps: c.camera_profile.bitrate_mbps,
        avgTakeDurationSec: c.avg_take_duration_sec,
        takeCount: c.expected_take_count,
        audioEnabled: c.audio_enabled,
        audioBitrateMbps: c.audio_profile?.bitrate_mbps ?? null,
      });
      return { config: c, ...breakdown };
    });
  }, [configs]);

  const totalGB = rows.reduce((sum, r) => sum + r.totalGB, 0);
  const provisioningGB = estimateProvisioningGB(totalGB);
  const provisioningTB = provisioningGB / 1000;
  // Облако — это 1 копия из 3 (см. REDUNDANCY_COPIES = 2 диска + 1 облако),
  // поэтому стоимость считаем от трети провижининга, а не от всей суммы.
  const cloudCopyTB = provisioningTB / REDUNDANCY_COPIES;
  const estimatedCloudCost = cloudCopyTB * Number(costPerTbPerMonth) * Number(months);

  async function handleAddToBudget() {
    setAddingExpense(true);
    const result = await createCloudStorageExpense({
      category: 'Облачное хранение (бэкап проекта)',
      planned_amount: Math.round(estimatedCloudCost),
      note: `≈${cloudCopyTB.toFixed(2)} ТБ облачной копии × $${costPerTbPerMonth}/ТБ/мес × ${months} мес.`,
    });
    setAddingExpense(false);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success('Добавлено в Финансовый Хаб (категория расходов)');
    queryClient.invalidateQueries({ queryKey: ['expenses'] });
    queryClient.invalidateQueries({ queryKey: ['financial-summary'] });
  }

  if (isLoading) return <p className="text-sm text-muted-foreground">Загрузка…</p>;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Сводка по проекту</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Пока нет ни одной смены с настроенным расчётом — заполните форму выше.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Смена</TableHead>
                <TableHead>Дублей</TableHead>
                <TableHead>Видео</TableHead>
                <TableHead>Аудио</TableHead>
                <TableHead>Итого</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.config.id}>
                  <TableCell>
                    {r.config.calendar_event.event_date} · {r.config.calendar_event.title}
                  </TableCell>
                  <TableCell>{r.config.expected_take_count}</TableCell>
                  <TableCell className="tabular-nums">{formatGB(r.videoGB)}</TableCell>
                  <TableCell className="tabular-nums">{r.audioGB > 0 ? formatGB(r.audioGB) : '—'}</TableCell>
                  <TableCell className="tabular-nums font-medium">{formatGB(r.totalGB)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        <div className="rounded-lg border bg-muted/40 p-4">
          <p className="text-sm">
            Уникальный объём по проекту: <span className="font-semibold">{formatGB(totalGB)}</span>
          </p>
          <p className="text-sm text-muted-foreground">
            С учётом 3 копий (2 внешних диска + 1 облако): нужно закупить/оплатить в сумме{' '}
            <span className="font-semibold text-foreground">{formatGB(provisioningGB)}</span> ёмкости.
          </p>
        </div>

        <div className="rounded-lg border p-4">
          <p className="mb-3 text-sm font-medium">Оценка стоимости облачной копии</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label>$ за ТБ в месяц</Label>
              <Input
                type="number"
                value={costPerTbPerMonth}
                onChange={(e) => setCostPerTbPerMonth(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Месяцев хранения</Label>
              <Input type="number" value={months} onChange={(e) => setMonths(e.target.value)} />
            </div>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            ≈ ${estimatedCloudCost.toFixed(0)} за {cloudCopyTB.toFixed(2)} ТБ облачной копии на {months} мес.
          </p>
          <Button
            className="mt-3"
            size="sm"
            onClick={handleAddToBudget}
            disabled={addingExpense || totalGB === 0}
          >
            {addingExpense ? 'Добавляем…' : 'Добавить в Финансовый Хаб'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
