// components/storage/StorageCalculatorWidget.tsx
'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useCameraProfiles } from '@/lib/hooks/useCameraProfiles';
import { estimateTakesSizeGB, formatGB } from '@/lib/storage/calculateStorage';

const DEFAULT_PRESETS = [3, 5, 7];

// Это чисто интерактивный "что если" калькулятор — ничего не сохраняется
// в БД. Хочешь узнать про 12 дублей — вписал 12, увидел строку в таблице.
// Сохраняемая "плановая" конфигурация смены — отдельно, в ShootingDayStorageForm.
export function StorageCalculatorWidget() {
  const { data: profiles } = useCameraProfiles();
  const [profileId, setProfileId] = useState<string>('');
  const [durationSec, setDurationSec] = useState('30');
  const [customCount, setCustomCount] = useState('');

  const profile = profiles?.find((p) => p.id === profileId);

  const rows = useMemo(() => {
    const counts = [...DEFAULT_PRESETS];
    const custom = Number(customCount);
    if (customCount && custom > 0 && !counts.includes(custom)) counts.push(custom);
    return counts.sort((a, b) => a - b);
  }, [customCount]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Калькулятор объёма</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>Профиль камеры</Label>
            <Select value={profileId} onValueChange={setProfileId}>
              <SelectTrigger>
                <SelectValue placeholder="Выберите профиль" />
              </SelectTrigger>
              <SelectContent>
                {profiles?.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.camera_model} · {p.resolution} {p.fps}fps · {p.codec}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Средняя длина дубля, сек</Label>
            <Input type="number" value={durationSec} onChange={(e) => setDurationSec(e.target.value)} />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Своё количество дублей</Label>
          <Input
            type="number"
            value={customCount}
            onChange={(e) => setCustomCount(e.target.value)}
            placeholder="12"
            className="w-32"
          />
        </div>

        {profile ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Дублей</TableHead>
                <TableHead>Объём</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((count) => {
                const gb = estimateTakesSizeGB(profile.bitrate_mbps, Number(durationSec) || 0, count);
                return (
                  <TableRow key={count}>
                    <TableCell>{count}</TableCell>
                    <TableCell className="tabular-nums">{formatGB(gb)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : (
          <p className="text-sm text-muted-foreground">
            Выберите профиль камеры выше, чтобы увидеть расчёт.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
