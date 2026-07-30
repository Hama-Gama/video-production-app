// components/team/TeamRosterList.tsx
'use client';

import { useMemo, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { useTeamRoster } from '@/lib/hooks/useTeamRoster';
import { TeamSearchBar } from './TeamSearchBar';
import { MemberCard } from './MemberCard';

interface TeamRosterListProps {
  token?: string;
  isAdmin?: boolean;
  // Раздел 7 спеки: "Active Crew vs Casting Pipeline (сплит по membership_type)".
  // Без этого фильтра показываются все, кого вернул /api/team/list.
  filterMembership?: 'crew' | 'candidate';
  onRevoke?: (id: string) => void;
  onReset?: (id: string) => void;
  onToggleKaspi?: (id: string, enabled: boolean) => void;
}

export function TeamRosterList({
  token,
  isAdmin,
  filterMembership,
  onRevoke,
  onReset,
  onToggleKaspi,
}: TeamRosterListProps) {
  const { data: members, isLoading } = useTeamRoster(token);
  const [search, setSearch] = useState('');

  const base = useMemo(() => {
    if (!members) return [];
    return filterMembership ? members.filter((m) => m.membership_type === filterMembership) : members;
  }, [members, filterMembership]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (m) =>
        (m.full_name_confirmed || m.full_name).toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q)
    );
  }, [base, search]);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-2">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <TeamSearchBar value={search} onChange={setSearch} />
      {filtered.length === 0 ? (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          Никого не нашлось.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filtered.map((m) => (
            <MemberCard
              key={m.id}
              member={m}
              isAdmin={isAdmin}
              onRevoke={onRevoke}
              onReset={onReset}
              onToggleKaspi={onToggleKaspi}
            />
          ))}
        </div>
      )}
    </div>
  );
}
