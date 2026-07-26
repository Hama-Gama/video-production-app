// components/storage/ShootingDayStorageForm.tsx
'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useShootingDaysLite } from '@/lib/hooks/useShootingDaysLite';
import { useCameraProfiles } from '@/lib/hooks/useCameraProfiles';
import { useAudioProfiles } from '@/lib/hooks/useAudioProfiles';
import { useShootingDayStorageConfigs } from '@/lib/hooks/useShootingDayStorageConfigs';
import { upsertShootingDayStorageConfig } from '@/app/(admin)/storage/actions';

const NO_AUDIO_PROFILE = '__none__';

export function ShootingDayStorageForm() {
  const { data: days } = useShootingDaysLite();
  const { data: cameraProfiles } = useCameraProfiles();
  const { data: audioProfiles } = useAudioProfiles();
  const { data: configs } = useShootingDayStorageConfigs();
  const queryClient = useQueryClient();

  const [eventId, setEventId] = useState('');
  const [cameraProfileId, setCameraProfileId] = useState('');
  const [durationSec, setDurationSec] = useState('30');
  const [takeCount, setTakeCount] = useState('5');
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [audioProfileId, setAudioProfileId] = useState(NO_AUDIO_PROFILE);
  const [submitting, setSubmitting] = useState(false);

  // При выборе смены — подтягиваем уже сохранённую конфигурацию, если есть,
  // чтобы форма работала и как "создать", и как "отредактировать" одним UI.
  function loadExisting(id: string) {
    setEventId(id);
    const existing = configs?.find((c) => c.calendar_event_id === id);
    if (existing) {
      setCameraProfileId(existing.camera_profile_id);
      setDurationSec(String(existing.avg_take_duration_sec));
      setTakeCount(String(existing.expected_take_count));
      setAudioEnabled(existing.audio_enabled);
      setAudioProfileId(existing.audio_profile_id ?? NO_AUDIO_PROFILE);
    } else {
      setCameraProfileId('');
      setDurationSec('30');
      setTakeCount('5');
      setAudioEnabled(false);
      setAudioProfileId(NO_AUDIO_PROFILE);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!eventId || !cameraProfileId) {
      toast.error('Выберите смену и профиль камеры');
      return;
    }
    setSubmitting(true);
    const result = await upsertShootingDayStorageConfig({
      calendar_event_id: eventId,
      camera_profile_id: cameraProfileId,
      avg_take_duration_sec: Number(durationSec),
      expected_take_count: Number(takeCount),
      audio_enabled: audioEnabled,
      audio_profile_id: audioEnabled && audioProfileId !== NO_AUDIO_PROFILE ? audioProfileId : null,
    });
    setSubmitting(false);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success('Конфигурация сохранена');
    queryClient.invalidateQueries({ queryKey: ['shooting-day-storage-configs'] });
  }

  if (!days || days.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Ожидаемый объём смены</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Пока нет ни одной съёмочной смены (`calendar_events` с типом `shooting_day`) — сначала
            добавьте смены в календарь (День 10).
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Ожидаемый объём смены (для сводки по проекту)</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>Съёмочная смена</Label>
            <Select value={eventId} onValueChange={loadExisting}>
              <SelectTrigger>
                <SelectValue placeholder="Выберите смену" />
              </SelectTrigger>
              <SelectContent>
                {days.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.event_date} · {d.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label>Профиль камеры</Label>
              <Select value={cameraProfileId} onValueChange={setCameraProfileId}>
                <SelectTrigger>
                  <SelectValue placeholder="Выберите профиль" />
                </SelectTrigger>
                <SelectContent>
                  {cameraProfiles?.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.camera_model} · {p.resolution} {p.fps}fps
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Ожидаемое кол-во дублей</Label>
              <Input type="number" value={takeCount} onChange={(e) => setTakeCount(e.target.value)} />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Средняя длина дубля, сек</Label>
            <Input
              type="number"
              value={durationSec}
              onChange={(e) => setDurationSec(e.target.value)}
              className="w-32"
            />
          </div>

          <div className="flex items-center justify-between rounded-md border px-3 py-2">
            <Label htmlFor="audio-toggle" className="cursor-pointer">
              Учитывать отдельный звук (нужно редко)
            </Label>
            <Switch id="audio-toggle" checked={audioEnabled} onCheckedChange={setAudioEnabled} />
          </div>

          {audioEnabled && (
            <div className="flex flex-col gap-1.5">
              <Label>Профиль аудио</Label>
              <Select value={audioProfileId} onValueChange={setAudioProfileId}>
                <SelectTrigger>
                  <SelectValue placeholder="Без отдельного аудио" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_AUDIO_PROFILE}>Без отдельного аудио</SelectItem>
                  {audioProfiles?.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.recorder_model}
                      {p.mic_model ? ` · ${p.mic_model}` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <Button type="submit" disabled={submitting}>
            {submitting ? 'Сохраняем…' : 'Сохранить'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
