// app/(admin)/team/page.tsx
'use client';

import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { TeamRosterList } from '@/components/team/TeamRosterList';

export default function TeamPage() {
  const queryClient = useQueryClient();

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ['team-roster'] });
  }

  async function handleRevoke(id: string) {
    const res = await fetch('/api/tokens/revoke', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ memberId: id }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? 'Не удалось отозвать доступ');
      return;
    }
    toast.success('Доступ отозван');
    invalidate();
  }

  async function handleReset(id: string) {
    const res = await fetch('/api/tokens/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ memberId: id }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? 'Не удалось сбросить ссылку');
      return;
    }
    toast.success('Ссылка сброшена, статус — pending');
    invalidate();
  }

  async function handleToggleKaspi(id: string, enabled: boolean) {
    const res = await fetch(`/api/team/${id}/kaspi-enable`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? 'Не удалось изменить Kaspi');
      return;
    }
    toast.success(enabled ? 'Kaspi включён для участника' : 'Kaspi выключен');
    invalidate();
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8 p-6">
      <h1 className="text-xl font-semibold">Команда</h1>

      {/* Раздел 7 спеки: Active Crew vs Casting Pipeline — раньше это был
          один плоский список без сплита по membership_type. */}
      <div>
        <h2 className="mb-2 text-sm font-semibold text-muted-foreground">Активная команда</h2>
        <TeamRosterList
          isAdmin
          filterMembership="crew"
          onRevoke={handleRevoke}
          onReset={handleReset}
          onToggleKaspi={handleToggleKaspi}
        />
      </div>

      <div>
        <h2 className="mb-2 text-sm font-semibold text-muted-foreground">Воронка кастинга</h2>
        <TeamRosterList
          isAdmin
          filterMembership="candidate"
          onRevoke={handleRevoke}
          onReset={handleReset}
          onToggleKaspi={handleToggleKaspi}
        />
      </div>
    </div>
  );
}
