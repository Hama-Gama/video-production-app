// app/api/tokens/upload-avatar/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase/admin';

export const runtime = 'nodejs';

// Участник загружает аватар без Supabase Auth сессии — только по токену
// в теле формы. service_role обходит RLS на storage.objects, поэтому
// проверка валидности токена и статуса делается вручную здесь же.
export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const token = formData.get('token');
  const file = formData.get('file');

  if (typeof token !== 'string' || !(file instanceof File)) {
    return NextResponse.json({ error: 'token и file обязательны' }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();

  const { data: member, error: findError } = await supabase
    .from('team_members')
    .select('id, status')
    .eq('secure_token', token)
    .maybeSingle();

  if (findError || !member) {
    return NextResponse.json({ error: 'invalid_token' }, { status: 404 });
  }
  if (member.status === 'blocked') {
    return NextResponse.json({ error: 'blocked' }, { status: 403 });
  }

  const ext = file.name.split('.').pop() || 'jpg';
  const path = `${member.id}/avatar.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(path, file, { upsert: true, contentType: file.type });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  const { data: publicUrlData } = supabase.storage.from('avatars').getPublicUrl(path);
  const avatarUrl = publicUrlData.publicUrl;

  await supabase.from('team_members').update({ avatar_url: avatarUrl }).eq('id', member.id);

  return NextResponse.json({ avatarUrl });
}
