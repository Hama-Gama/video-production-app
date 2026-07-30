// app/(member)/invite/[token]/team/page.tsx
import { notFound, redirect } from 'next/navigation';
import { getMemberByToken } from '@/lib/tokens/getMemberByToken';
import { TeamRosterList } from '@/components/team/TeamRosterList';

export default async function InviteTeamPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const member = await getMemberByToken(token);

  if (!member) notFound();
  if (member.status === 'blocked') redirect(`/invite/${token}/blocked`);
  // /api/team/list в token-режиме требует status === 'confirmed' (см. route.ts).
  // Без этой проверки здесь 'pending'-участник видел бы сломанную пустую
  // загрузку вместо понятного возврата к началу флоу.
  if (member.status !== 'confirmed') redirect(`/invite/${token}`);

  return (
    <div className="mx-auto max-w-3xl p-6">
      <h1 className="mb-4 text-xl font-semibold">Команда проекта</h1>
      {/* token прокидывается в /api/team/list — без него запрос был бы
          отклонён (см. route.ts: 401 без token и без admin-сессии). */}
      <TeamRosterList token={token} />
    </div>
  );
}
