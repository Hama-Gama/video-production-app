// app/(member)/invite/[token]/profile/page.tsx
import { notFound, redirect } from 'next/navigation';
import { getMemberByToken, hasConfirmedIdentity } from '@/lib/tokens/getMemberByToken';
import { ProfileCompletionForm } from '@/components/team/ProfileCompletionForm';

export default async function InviteProfilePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const member = await getMemberByToken(token);

  if (!member) notFound();
  if (member.status === 'blocked') redirect(`/invite/${token}/blocked`);

  // Гард: нельзя попасть сюда по прямой ссылке, не пройдя "Это вы?" —
  // обладание токеном уже даёт доступ, но UX-флоу должен вести через
  // подтверждение личности, а не позволять его перепрыгнуть.
  if (!(await hasConfirmedIdentity(member.id))) {
    redirect(`/invite/${token}`);
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-4 py-10">
      <ProfileCompletionForm token={token} member={member} />
    </div>
  );
}
