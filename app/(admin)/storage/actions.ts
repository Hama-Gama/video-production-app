// app/(admin)/storage/actions.ts
'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createExpense } from '@/app/(admin)/budget/actions';

type ActionResult<T> = { data: T; error?: undefined } | { data?: undefined; error: string };

// -----------------------------------------------------------------------
// ПРОФИЛИ КАМЕРЫ
// -----------------------------------------------------------------------
const cameraProfileSchema = z.object({
  camera_model: z.string().min(1, 'Укажите модель камеры'),
  resolution: z.string().min(1, 'Укажите разрешение'),
  fps: z.coerce.number().int().positive(),
  codec: z.string().min(1, 'Укажите кодек'),
  bitrate_mbps: z.coerce.number().positive(),
  notes: z.string().optional().nullable(),
});

export async function createCameraProfile(
  input: z.infer<typeof cameraProfileSchema>
): Promise<ActionResult<{ id: string }>> {
  const parsed = cameraProfileSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues.map((i) => i.message).join(', ') };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('camera_recording_profiles')
    .insert(parsed.data)
    .select('id')
    .single();

  if (error) return { error: error.message };

  revalidatePath('/storage');
  return { data };
}

export async function deleteCameraProfile(id: string): Promise<ActionResult<{ success: true }>> {
  const supabase = await createClient();
  const { error } = await supabase.from('camera_recording_profiles').delete().eq('id', id);
  if (error) return { error: error.message };

  revalidatePath('/storage');
  return { data: { success: true } };
}

// -----------------------------------------------------------------------
// ПРОФИЛИ АУДИО
// -----------------------------------------------------------------------
const audioProfileSchema = z.object({
  recorder_model: z.string().min(1, 'Укажите модель рекордера'),
  mic_model: z.string().optional().nullable(),
  bitrate_mbps: z.coerce.number().positive(),
  notes: z.string().optional().nullable(),
});

export async function createAudioProfile(
  input: z.infer<typeof audioProfileSchema>
): Promise<ActionResult<{ id: string }>> {
  const parsed = audioProfileSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues.map((i) => i.message).join(', ') };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('audio_recording_profiles')
    .insert(parsed.data)
    .select('id')
    .single();

  if (error) return { error: error.message };

  revalidatePath('/storage');
  return { data };
}

export async function deleteAudioProfile(id: string): Promise<ActionResult<{ success: true }>> {
  const supabase = await createClient();
  const { error } = await supabase.from('audio_recording_profiles').delete().eq('id', id);
  if (error) return { error: error.message };

  revalidatePath('/storage');
  return { data: { success: true } };
}

// -----------------------------------------------------------------------
// КОНФИГУРАЦИЯ ХРАНЕНИЯ ДЛЯ СМЕНЫ
// -----------------------------------------------------------------------
const shootingDayConfigSchema = z.object({
  calendar_event_id: z.string().uuid(),
  camera_profile_id: z.string().uuid(),
  avg_take_duration_sec: z.coerce.number().positive(),
  expected_take_count: z.coerce.number().int().positive(),
  audio_enabled: z.boolean().default(false),
  audio_profile_id: z.string().uuid().nullable().optional(),
});

export async function upsertShootingDayStorageConfig(
  input: z.infer<typeof shootingDayConfigSchema>
): Promise<ActionResult<{ id: string }>> {
  const parsed = shootingDayConfigSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues.map((i) => i.message).join(', ') };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('shooting_day_storage_configs')
    .upsert(parsed.data, { onConflict: 'calendar_event_id' })
    .select('id')
    .single();

  if (error) return { error: error.message };

  revalidatePath('/storage');
  return { data };
}

// -----------------------------------------------------------------------
// МОСТИК В ФИНАНСОВЫЙ ХАБ
// Переиспользует общий createExpense() из app/(admin)/budget/actions.ts —
// не дублируем insert-логику. currency: 'USD', потому что оценка идёт
// от "$/ТБ в месяц" (см. ProjectStorageSummary.tsx), а не от тенге.
// -----------------------------------------------------------------------
const cloudExpenseSchema = z.object({
  category: z.string().min(1),
  planned_amount: z.coerce.number().nonnegative(),
  note: z.string().optional().nullable(),
});

export async function createCloudStorageExpense(
  input: z.infer<typeof cloudExpenseSchema>
): Promise<ActionResult<{ id: string }>> {
  const parsed = cloudExpenseSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues.map((i) => i.message).join(', ') };

  return createExpense({
    category: parsed.data.category,
    payment_method: 'card_foreign',
    currency: 'USD',
    planned_amount: parsed.data.planned_amount,
    actual_amount: 0,
    note: parsed.data.note,
  });
}
