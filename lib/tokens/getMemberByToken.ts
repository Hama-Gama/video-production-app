// lib/tokens/getMemberByToken.ts
import { getSupabaseAdmin } from '@/lib/supabase/admin';

export interface MemberByToken {
  id: string;
  full_name: string;
  full_name_confirmed: string | null;
  avatar_url: string | null;
  role: string;
  status: 'confirmed' | 'pending' | 'blocked';
  phone: string | null;
  email: string | null;
  whatsapp_link: string | null;
  telegram_username: string | null;
  kaspi_enabled: boolean;
  kaspi_phone: string | null;
  kaspi_display_name: string | null;
  kaspi_is_own: boolean;
  kaspi_owner_relation: string | null;
}

// Общий поиск по secure_token — используется и Route Handler'ами
// (/api/tokens/verify, /profile, /upload-avatar), и Server Components
// (страницы /invite/[token]/*). Не дублируем запрос в пяти местах.
export async function getMemberByToken(token: string): Promise<MemberByToken | null> {
  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from('team_members')
    .select(
      `id, full_name, full_name_confirmed, avatar_url, role, status,
       phone, email, whatsapp_link, telegram_username,
       kaspi_enabled, kaspi_phone, kaspi_display_name, kaspi_is_own, kaspi_owner_relation`
    )
    .eq('secure_token', token)
    .maybeSingle();

  return (data as MemberByToken) ?? null;
}

// Проверка "уже прошёл шаг 'Это вы?' с ответом Да" — используется, чтобы
// страница /profile не открывалась напрямую по URL в обход identity-модалки.
// Обладание самим токеном — это уже секрет, но UX-флоу должен вести через
// подтверждение личности, а не позволять его перепрыгнуть по прямой ссылке.
export async function hasConfirmedIdentity(memberId: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from('access_logs')
    .select('id')
    .eq('member_id', memberId)
    .eq('action', 'confirmed')
    .limit(1)
    .maybeSingle();

  return !!data;
}
