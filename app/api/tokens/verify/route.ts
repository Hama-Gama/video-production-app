// app/api/tokens/verify/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { generateSecureToken } from '@/lib/tokens/generateSecureToken';
import { getMemberByToken } from '@/lib/tokens/getMemberByToken';

// GET — отдаёт данные для модалки "Это вы?" (Avatar, ФИО, роль).
// Публичный роут: участник не имеет Supabase Auth аккаунта, доступ только по токену.
// Намеренно НЕ отдаём телефон/email/Kaspi здесь — это самая ранняя, ещё не
// подтверждённая точка входа, PII показываем только после ответа "Да".
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token');
  if (!token) {
    return NextResponse.json({ error: 'token обязателен' }, { status: 400 });
  }

  const member = await getMemberByToken(token);
  if (!member) {
    return NextResponse.json({ error: 'invalid_token' }, { status: 404 });
  }
  if (member.status === 'blocked') {
    return NextResponse.json({ blocked: true }, { status: 403 });
  }

  return NextResponse.json({
    id: member.id,
    fullName: member.full_name,
    avatarUrl: member.avatar_url,
    role: member.role,
  });
}

// POST — фиксирует ответ на "Это вы?" ('confirmed' | 'denied').
const verifyBodySchema = z.object({
  token: z.string().uuid(),
  result: z.enum(['confirmed', 'denied']),
});

export async function POST(request: NextRequest) {
  const parsed = verifyBodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  }
  const { token, result } = parsed.data;

  const supabase = getSupabaseAdmin();

  const member = await getMemberByToken(token);
  if (!member) {
    return NextResponse.json({ error: 'invalid_token' }, { status: 404 });
  }
  if (member.status === 'blocked') {
    return NextResponse.json({ blocked: true }, { status: 403 });
  }

  // Логируем попытку в любом случае — история нужна даже для повторных "Нет"
  // (см. PROJECT SPEC, раздел 5, п.3).
  await supabase.from('access_logs').insert({ member_id: member.id, action: result });

  if (result === 'denied') {
    // Token сразу отзывается: перегенерация uuid делает старую ссылку
    // нерабочей мгновенно, без отдельного "флага блокировки токена".
    const { error: revokeError } = await supabase
      .from('team_members')
      .update({ secure_token: generateSecureToken(), status: 'blocked' })
      .eq('id', member.id);

    if (revokeError) {
      return NextResponse.json({ error: 'internal_error' }, { status: 500 });
    }

    // TODO (День 13): красный алерт админу в Telegram —
    // sendMessage(adminChatId, `⚠️ ${member.id} нажал "Нет, это не я"`)
    // Пока Telegram-инфраструктуры нет, событие видно в access_logs / admin panel.

    return NextResponse.json({ blocked: true });
  }

  // confirmed — статус остаётся 'pending' до заполнения профиля (см. /api/tokens/profile),
  // здесь только фиксируем факт подтверждения личности.
  return NextResponse.json({ confirmed: true, memberId: member.id });
}
