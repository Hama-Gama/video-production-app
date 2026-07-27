// app/(admin)/budget/actions.ts
'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

type ActionResult<T> = { data: T; error?: undefined } | { data?: undefined; error: string };

const expenseSchema = z.object({
  category: z.string().min(1, 'Укажите категорию расхода'),
  payment_method: z.enum(['kaspi', 'cash', 'card_foreign']),
  currency: z.enum(['KZT', 'USD']).default('KZT'),
  planned_amount: z.coerce.number().nonnegative().default(0),
  actual_amount: z.coerce.number().nonnegative().default(0),
  note: z.string().optional().nullable(),
  // Привязка к конкретному участнику команды — нужна для списка "кому
  // перевести через Kaspi" (см. lib/hooks/useKaspiPayouts.ts, День 8).
  related_team_member_id: z.string().uuid().nullable().optional(),
});

// Общий экшен — используется и формой добавления статьи в /budget,
// и мостиком createCloudStorageExpense() из модуля /storage. Не дублируем
// insert-логику в двух местах.
export async function createExpense(
  input: z.infer<typeof expenseSchema>
): Promise<ActionResult<{ id: string }>> {
  const parsed = expenseSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues.map((i) => i.message).join(', ') };

  const supabase = await createClient();
  const { data, error } = await supabase.from('expenses').insert(parsed.data).select('id').single();

  if (error) return { error: error.message };

  revalidatePath('/budget');
  return { data };
}

export async function deleteExpense(id: string): Promise<ActionResult<{ success: true }>> {
  const supabase = await createClient();
  const { error } = await supabase.from('expenses').delete().eq('id', id);

  if (error) return { error: error.message };

  revalidatePath('/budget');
  return { data: { success: true } };
}
