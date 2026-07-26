// components/team/IdentityModal.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

interface IdentityModalProps {
  token: string;
  member: {
    full_name: string;
    avatar_url: string | null;
    role: string;
  };
}

function initials(name: string): string {
  return name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function IdentityModal({ token, member }: IdentityModalProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState<'confirmed' | 'denied' | null>(null);

  async function handleAnswer(result: 'confirmed' | 'denied') {
    setSubmitting(result);
    try {
      const res = await fetch('/api/tokens/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, result }),
      });
      const data = await res.json();

      if (data.blocked) {
        router.push(`/invite/${token}/blocked`);
        return;
      }
      if (data.confirmed) {
        router.push(`/invite/${token}/profile`);
        return;
      }
      toast.error('Что-то пошло не так, попробуйте ещё раз.');
    } catch {
      toast.error('Не удалось отправить ответ. Проверьте интернет-соединение.');
    } finally {
      setSubmitting(null);
    }
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader className="items-center text-center">
        <Avatar className="h-20 w-20">
          <AvatarImage src={member.avatar_url ?? undefined} alt={member.full_name} />
          <AvatarFallback className="text-lg">{initials(member.full_name)}</AvatarFallback>
        </Avatar>
        <CardTitle className="mt-3">{member.full_name}</CardTitle>
        <CardDescription>
          {member.role} · Showreel Production Hub
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-center text-sm text-muted-foreground">Это вы?</p>
        <div className="flex gap-3">
          <Button className="flex-1" onClick={() => handleAnswer('confirmed')} disabled={submitting !== null}>
            {submitting === 'confirmed' ? 'Подтверждаем…' : 'Да, это я'}
          </Button>
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => handleAnswer('denied')}
            disabled={submitting !== null}
          >
            {submitting === 'denied' ? 'Отправляем…' : 'Нет, не я'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
