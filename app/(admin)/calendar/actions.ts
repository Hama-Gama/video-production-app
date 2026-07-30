// app/(admin)/calendar/actions.ts
'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

type ActionResult<T> = { data: T; error?: undefined } | { data?: undefined; error: string };

const eventSchema = z.object({
  title: z.string().min(1, 'Укажите название'),
  event_date: z.string().min(1, 'Укажите дату'),
  event_type: z.enum(['shooting_day', 'milestone', 'task_deadline']),
  language: z.string().nullable().optional(),
  partner_id: z.string().uuid().nullable().optional(),
  lat: z.number().nullable().optional(),
  lon: z.number().nullable().optional(),
  location_name: z.string().nullable().optional(),
});

export async function createCalendarEvent(
  input: z.infer<typeof eventSchema>
): Promise<ActionResult<{ id: string }>> {
  const parsed = eventSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues.map((i) => i.message).join(', ') };

  const supabase = await createClient();
  const { data, error } = await supabase.from('calendar_events').insert(parsed.data).select('id').single();

  if (error) return { error: error.message };

  revalidatePath('/calendar');
  revalidatePath('/storage'); // useShootingDaysLite (модуль хранения) тоже читает эту таблицу
  return { data };
}

export async function deleteCalendarEvent(id: string): Promise<ActionResult<{ success: true }>> {
  const supabase = await createClient();
  const { error } = await supabase.from('calendar_events').delete().eq('id', id);

  if (error) return { error: error.message };

  revalidatePath('/calendar');
  revalidatePath('/storage');
  return { data: { success: true } };
}

// -----------------------------------------------------------------------
// СЦЕНЫ, СНИМАЕМЫЕ В ЭТУ СМЕНУ (для Call Sheet, День 11)
// -----------------------------------------------------------------------
const assignScenesSchema = z.object({
  calendar_event_id: z.string().uuid(),
  scene_ids: z.array(z.string().uuid()),
});

export async function assignScenesToEvent(
  input: z.infer<typeof assignScenesSchema>
): Promise<ActionResult<{ success: true }>> {
  const parsed = assignScenesSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues.map((i) => i.message).join(', ') };

  const supabase = await createClient();

  // Простая стратегия "снести и записать заново" — сцен на смену обычно
  // немного, диффинг вставок/удалений был бы избыточным усложнением.
  const { error: deleteError } = await supabase
    .from('calendar_event_scenes')
    .delete()
    .eq('calendar_event_id', parsed.data.calendar_event_id);

  if (deleteError) return { error: deleteError.message };

  if (parsed.data.scene_ids.length > 0) {
    const { error: insertError } = await supabase.from('calendar_event_scenes').insert(
      parsed.data.scene_ids.map((sceneId) => ({
        calendar_event_id: parsed.data.calendar_event_id,
        scene_id: sceneId,
      }))
    );
    if (insertError) return { error: insertError.message };
  }

  revalidatePath('/calendar');
  revalidatePath('/callsheets');
  return { data: { success: true } };
}
