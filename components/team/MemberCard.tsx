// components/team/MemberCard.tsx
'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw, Ban } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { ClickToCall } from './ClickToCall';
import { StatusIndicator } from './StatusIndicator';
import type { TeamRosterMember } from '@/lib/hooks/useTeamRoster';

function initials(name: string): string {
  return name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}

interface MemberCardProps {
  member: TeamRosterMember;
  isAdmin?: boolean;
  onRevoke?: (id: string) => void;
  onReset?: (id: string) => void;
  onToggleKaspi?: (id: string, enabled: boolean) => void;
}

export function MemberCard({ member, isAdmin, onRevoke, onReset, onToggleKaspi }: MemberCardProps) {
  const [showKaspi, setShowKaspi] = useState(false);
  const displayName = member.full_name_confirmed || member.full_name;
  // Kaspi-блок виден всем (раздел 5, п.12 — "все видят всех", осознанная
  // прозрачность), но спрятан за разворачиваемый блок, чтобы не смешивать
  // деньги с обычными контактами при быстром скролле ленты (чисто UX).
  const hasKaspiData = member.kaspi_enabled && member.kaspi_phone;

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 py-3">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10 shrink-0">
            <AvatarImage src={member.avatar_url ?? undefined} alt={displayName} />
            <AvatarFallback>{initials(displayName)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{displayName}</p>
            <p className="truncate text-xs text-muted-foreground">{member.role}</p>
          </div>
          <StatusIndicator status={member.status} />
        </div>

        <ClickToCall phone={member.phone} whatsappLink={member.whatsapp_link} />

        {hasKaspiData && (
          <div>
            <button
              type="button"
              onClick={() => setShowKaspi((v) => !v)}
              className="flex items-center gap-1 text-xs text-primary underline"
            >
              {showKaspi ? 'Скрыть реквизиты' : 'Показать реквизиты для перевода'}
              {showKaspi ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>
            {showKaspi && (
              <div className="mt-2 rounded-md border bg-muted/40 p-2 text-xs">
                <p>
                  {member.kaspi_phone}
                  {member.kaspi_display_name && ` · ${member.kaspi_display_name}`}
                </p>
                {!member.kaspi_is_own && member.kaspi_owner_relation && (
                  <p className="text-muted-foreground">→ номер: {member.kaspi_owner_relation}</p>
                )}
              </div>
            )}
          </div>
        )}

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2 border-t pt-2">
            <div className="flex items-center gap-1.5">
              <Switch
                checked={member.kaspi_enabled}
                onCheckedChange={(checked) => onToggleKaspi?.(member.id, checked)}
              />
              <span className="text-xs text-muted-foreground">Kaspi</span>
            </div>
            <Button size="sm" variant="outline" onClick={() => onReset?.(member.id)}>
              <RotateCcw className="mr-1 h-3 w-3" /> Reset ссылки
            </Button>
            <Button size="sm" variant="outline" onClick={() => onRevoke?.(member.id)}>
              <Ban className="mr-1 h-3 w-3" /> Revoke
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
