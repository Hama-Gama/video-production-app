// app/api/tokens/generate/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { generateSecureToken } from '@/lib/tokens/generateSecureToken';

const bodySchema = z.object({ memberId: z.string().uuid() });

// "Reset & Regenerate Link" в Admin Control Panel (раздел 7): если участник
// случайно нажал "Нет, это не я" (или доступ был отозван по ошибке) —
// админ очищает статус, получает новый secure_token, статус -> 🟡 pending,
// участник может повторно пройти по (новой) ссылке. В отличие от /revoke,
// это не наказание, а явное "дать ещё одну попытку".
export async function POST(request: NextRequest) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'memberId (uuid) обязателен' }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('team_members')
    .update({ secure_token: generateSecureToken(), status: 'pending' })
    .eq('id', parsed.data.memberId)
    .select('id, status, secure_token')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}
