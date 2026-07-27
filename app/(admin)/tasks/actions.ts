// app/(admin)/tasks/actions.ts
'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

type ActionResult<T> = { data: T; error?: undefined } | { data?: undefined; error: string };

const taskSchema = z.object({
  title: z.string().min(1, 'Укажите название задачи'),
  impact: z.coerce.number().int().min(1).max(5),
  effort_hours: z.coerce.number().positive(),
  deadline: z.string().optional().nullable(),
});

export async function createTask(input: z.infer<typeof taskSchema>): Promise<ActionResult<{ id: string }>> {
  const parsed = taskSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues.map((i) => i.message).join(', ') };

  const supabase = await createClient();
  const { data, error } = await supabase.from('tasks').insert(parsed.data).select('id').single();

  if (error) return { error: error.message };

  revalidatePath('/tasks');
  return { data };
}

export async function updateTaskStatus(
  id: string,
  status: 'open' | 'in_progress' | 'done'
): Promise<ActionResult<{ id: string }>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('tasks')
    .update({ status })
    .eq('id', id)
    .select('id')
    .single();

  if (error) return { error: error.message };

  revalidatePath('/tasks');
  return { data };
}

export async function deleteTask(id: string): Promise<ActionResult<{ success: true }>> {
  const supabase = await createClient();
  const { error } = await supabase.from('tasks').delete().eq('id', id);

  if (error) return { error: error.message };

  revalidatePath('/tasks');
  return { data: { success: true } };
}
