// app/api/callsheets/[eventId]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { getMemberByToken } from '@/lib/tokens/getMemberByToken';
import { requireAdmin } from '@/lib/auth/requireAdmin';

// Два легитимных режима доступа — по аналогии с /api/team/list:
// 1) Админ (сессия + admin_users) — видит любой колл-шит без токена.
// 2) Подтверждённый участник (?token=) — видит любой колл-шит по модели
//    "все видят всех" (раздел 4.8 спеки), не только свои дни съёмок.
//    Маршрут/URL, по которому участник получит этот eventId, ещё не решён
//    (TODO) — сам роут от этого не зависит.
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await params;
  const supabase = getSupabaseAdmin();

  const adminGuard = await requireAdmin();
  if (adminGuard.error) {
    const token = request.nextUrl.searchParams.get('token');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const requester = await getMemberByToken(token);
    if (!requester || requester.status !== 'confirmed') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
  }

  const { data: event, error } = await supabase
    .from('calendar_events')
    .select('*, partner:team_members(id, full_name)')
    .eq('id', eventId)
    .single();

  if (error || !event) {
    return NextResponse.json({ error: 'Событие не найдено' }, { status: 404 });
  }

  return NextResponse.json(event);
}
