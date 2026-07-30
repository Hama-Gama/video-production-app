// components/calendar/ShootingCalendar.tsx
'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { Plus, MapPin, Trash2 } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { WeatherWidget } from '@/components/WeatherWidget';
import { LanguageBadge } from '@/components/scenes/LanguageBadge';
import { useCalendarEvents } from '@/lib/hooks/useCalendarEvents';
import { useLanguages } from '@/lib/hooks/useLanguages';
import { useTeamMembersLite } from '@/lib/hooks/useTeamMembersLite';
import { useSceneMatrix } from '@/lib/hooks/useSceneMatrix';
import { createCalendarEvent, deleteCalendarEvent, assignScenesToEvent } from '@/app/(admin)/calendar/actions';
import type { CalendarEventType, CalendarEventWithPartner } from '@/types/calendar';

const EVENT_TYPE_LABELS: Record<CalendarEventType, string> = {
  shooting_day: 'Съёмочный день',
  milestone: 'Веха',
  task_deadline: 'Дедлайн задачи',
};

const EVENT_TYPE_DOT: Record<CalendarEventType, string> = {
  shooting_day: 'bg-emerald-500',
  milestone: 'bg-blue-500',
  task_deadline: 'bg-amber-500',
};

const NO_VALUE = '__none__';

function toDateOnly(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function ShootingCalendar() {
  const { data: events, isLoading } = useCalendarEvents();
  const queryClient = useQueryClient();

  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [dialogOpen, setDialogOpen] = useState(false);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEventWithPartner[]>();
    for (const e of events ?? []) {
      const list = map.get(e.event_date) ?? [];
      list.push(e);
      map.set(e.event_date, list);
    }
    return map;
  }, [events]);

  const selectedKey = toDateOnly(selectedDate);
  const selectedEvents = eventsByDate.get(selectedKey) ?? [];

  const modifiers = useMemo(() => {
    const shootingDays: Date[] = [];
    const milestones: Date[] = [];
    const deadlines: Date[] = [];
    for (const e of events ?? []) {
      const d = new Date(`${e.event_date}T00:00:00`);
      if (e.event_type === 'shooting_day') shootingDays.push(d);
      else if (e.event_type === 'milestone') milestones.push(d);
      else deadlines.push(d);
    }
    return { shootingDays, milestones, deadlines };
  }, [events]);

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ['calendar-events'] });
    // Модуль хранения (/storage) держит свой узкий кэш смен — правим и его,
    // иначе форма конфигурации там не увидит новый съёмочный день сразу.
    queryClient.invalidateQueries({ queryKey: ['shooting-days-lite'] });
  }

  async function handleDelete(id: string) {
    const result = await deleteCalendarEvent(id);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success('Событие удалено');
    invalidate();
  }

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <Card className="lg:w-fit">
        <CardContent className="p-3">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={(d) => d && setSelectedDate(d)}
            modifiers={modifiers}
            modifiersClassNames={{
              shootingDays: 'font-bold text-emerald-600 dark:text-emerald-400',
              milestones: 'font-bold text-blue-600 dark:text-blue-400',
              deadlines: 'font-bold text-amber-600 dark:text-amber-400',
            }}
          />
          <div className="mt-3 flex flex-wrap gap-3 border-t pt-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Съёмка
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-blue-500" /> Веха
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-amber-500" /> Дедлайн
            </span>
          </div>
        </CardContent>
      </Card>

      <div className="flex-1">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {selectedDate.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}
          </h2>
          <Button size="sm" onClick={() => setDialogOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> Добавить событие
          </Button>
        </div>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Загрузка…</p>
        ) : selectedEvents.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            На этот день ничего не запланировано.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {selectedEvents.map((event) => (
              <Card key={event.id}>
                <CardContent className="flex flex-col gap-2 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 shrink-0 rounded-full ${EVENT_TYPE_DOT[event.event_type]}`} />
                        <p className="font-medium">{event.title}</p>
                        {event.language && <LanguageBadge code={event.language} />}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {EVENT_TYPE_LABELS[event.event_type]}
                        {event.partner && ` · Партнёр: ${event.partner.full_name}`}
                        {event.location_name && (
                          <span className="inline-flex items-center gap-1">
                            {' · '}
                            <MapPin className="h-3 w-3" />
                            {event.location_name}
                          </span>
                        )}
                      </p>
                    </div>
                    <Button size="icon" variant="ghost" onClick={() => handleDelete(event.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>

                  {/* Погода — только для съёмочных дней с заданными координатами.
                      eventId прокидывается в WeatherWidget → useWeather → /api/weather,
                      чтобы прогноз кэшировался в weather_snapshots под этот конкретный день. */}
                  {event.event_type === 'shooting_day' && event.lat != null && event.lon != null && (
                    <WeatherWidget
                      lat={event.lat}
                      lon={event.lon}
                      date={event.event_date}
                      locationName={event.location_name}
                      eventId={event.id}
                      variant="compact"
                    />
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Новое событие</DialogTitle>
          </DialogHeader>
          <NewEventForm
            defaultDate={selectedKey}
            onDone={() => {
              setDialogOpen(false);
              invalidate();
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function NewEventForm({ defaultDate, onDone }: { defaultDate: string; onDone: () => void }) {
  const { data: languages } = useLanguages();
  const { data: teamMembers } = useTeamMembersLite();
  const { data: scenes } = useSceneMatrix();

  const [title, setTitle] = useState('');
  const [eventDate, setEventDate] = useState(defaultDate);
  const [eventType, setEventType] = useState<CalendarEventType>('shooting_day');
  const [language, setLanguage] = useState(NO_VALUE);
  const [partnerId, setPartnerId] = useState(NO_VALUE);
  const [locationName, setLocationName] = useState('');
  const [lat, setLat] = useState('');
  const [lon, setLon] = useState('');
  const [selectedSceneIds, setSelectedSceneIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  function toggleScene(sceneId: string) {
    setSelectedSceneIds((prev) =>
      prev.includes(sceneId) ? prev.filter((id) => id !== sceneId) : [...prev, sceneId]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !eventDate) {
      toast.error('Укажите название и дату');
      return;
    }

    setSubmitting(true);
    const result = await createCalendarEvent({
      title: title.trim(),
      event_date: eventDate,
      event_type: eventType,
      language: eventType === 'shooting_day' && language !== NO_VALUE ? language : null,
      partner_id: eventType === 'shooting_day' && partnerId !== NO_VALUE ? partnerId : null,
      location_name: locationName.trim() || null,
      lat: lat ? Number(lat) : null,
      lon: lon ? Number(lon) : null,
    });

    if (result.error) {
      setSubmitting(false);
      toast.error(result.error);
      return;
    }

    // Привязка сцен — отдельным вызовом после создания события, только
    // для съёмочного дня и только если что-то выбрано.
    if (eventType === 'shooting_day' && selectedSceneIds.length > 0) {
      const scenesResult = await assignScenesToEvent({
        calendar_event_id: result.data.id,
        scene_ids: selectedSceneIds,
      });
      if (scenesResult.error) {
        toast.error(`Событие создано, но сцены не привязались: ${scenesResult.error}`);
        setSubmitting(false);
        onDone();
        return;
      }
    }

    setSubmitting(false);
    toast.success('Событие добавлено');
    onDone();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label>Тип события</Label>
        <Select value={eventType} onValueChange={(v) => setEventType(v as CalendarEventType)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="shooting_day">Съёмочный день</SelectItem>
            <SelectItem value="milestone">Веха</SelectItem>
            <SelectItem value="task_deadline">Дедлайн задачи</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label>Название</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Сцена 12А, EN версия" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Дата</Label>
          <Input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
        </div>
      </div>

      {eventType === 'shooting_day' && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label>Язык версии</Label>
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger>
                  <SelectValue placeholder="Не указан" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_VALUE}>Не указан</SelectItem>
                  {languages?.map((l) => (
                    <SelectItem key={l.code} value={l.code}>
                      {l.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Партнёр по сцене</Label>
              <Select value={partnerId} onValueChange={setPartnerId}>
                <SelectTrigger>
                  <SelectValue placeholder="Не указан" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_VALUE}>Не указан</SelectItem>
                  {teamMembers?.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Локация</Label>
            <Input value={locationName} onChange={(e) => setLocationName(e.target.value)} placeholder="Кок-Жайлау" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label>Широта (для погоды)</Label>
              <Input type="number" step="any" value={lat} onChange={(e) => setLat(e.target.value)} placeholder="43.2" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Долгота (для погоды)</Label>
              <Input type="number" step="any" value={lon} onChange={(e) => setLon(e.target.value)} placeholder="77.0" />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Сцены, снимаемые в эту смену</Label>
            {!scenes || scenes.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Сцен пока нет в матрице (/scenes) — можно добавить событие без привязки.
              </p>
            ) : (
              <div className="flex max-h-40 flex-col gap-1.5 overflow-y-auto rounded-md border p-2">
                {scenes.map((s) => (
                  <label key={s.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={selectedSceneIds.includes(s.id)}
                      onChange={() => toggleScene(s.id)}
                      className="h-4 w-4"
                    />
                    {s.code}
                    {s.location_note && (
                      <span className="text-xs text-muted-foreground">· {s.location_note}</span>
                    )}
                  </label>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      <DialogFooter>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Сохраняем…' : 'Добавить'}
        </Button>
      </DialogFooter>
    </form>
  );
}
