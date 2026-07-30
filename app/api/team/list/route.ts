// app/api/team/list/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { getMemberByToken } from '@/lib/tokens/getMemberByToken';
import { requireAdmin } from '@/lib/auth/requireAdmin';

const SELECT_FIELDS = `id, full_name, full_name_confirmed, role, avatar_url, status, membership_type,
   phone, whatsapp_link, telegram_username,
   kaspi_enabled, kaspi_phone, kaspi_display_name, kaspi_is_own, kaspi_owner_relation`;

// ИСПРАВЛЕНО: раньше этот роут отдавал ВСЮ команду (включая Kaspi-реквизиты,
// телефоны, WhatsApp) вообще без какой-либо проверки — любой, кто узнал бы
// URL /api/team/list, получил бы полный список без единого токена или
// сессии. "Все видят всех" в разделе 4.8 спеки означает "все ПОДТВЕРЖДЁННЫЕ
// УЧАСТНИКИ", а не "весь интернет".
//
// Два легитимных режима доступа:
// 1) Админ — сессия Supabase Auth + admin_users (requireAdmin()) — видит
//    ВСЮ команду, включая candidate и blocked (нужно для Admin Control Panel).
// 2) Подтверждённый участник — свой постоянный ?token=, видит только
//    crew + не заблокированных (публичный ростер "все видят всех").
export async function GET(request: NextRequest) {
  const supabase = getSupabaseAdmin();

  const adminGuard = await requireAdmin();
  if (!adminGuard.error) {
    const { data, error } = await supabase.from('team_members').select(SELECT_FIELDS).order('full_name');
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data ?? []);
  }

  const token = request.nextUrl.searchParams.get('token');
  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const requester = await getMemberByToken(token);
  if (!requester || requester.status !== 'confirmed') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { data, error } = await supabase
    .from('team_members')
    .select(SELECT_FIELDS)
    .eq('membership_type', 'crew')
    .neq('status', 'blocked')
    .order('full_name', { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data ?? []);
}
