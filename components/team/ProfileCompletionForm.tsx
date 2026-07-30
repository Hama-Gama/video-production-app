// components/team/ProfileCompletionForm.tsx
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { CheckCircle2 } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export interface MemberProfileData {
  id: string;
  full_name: string;
  full_name_confirmed: string | null;
  avatar_url: string | null;
  role: string;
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

function initials(name: string): string {
  return name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}

export function ProfileCompletionForm({ token, member }: { token: string; member: MemberProfileData }) {
  const [avatarUrl, setAvatarUrl] = useState(member.avatar_url);
  const [avatarUploading, setAvatarUploading] = useState(false);

  const [fullName, setFullName] = useState(member.full_name_confirmed ?? member.full_name);
  const [phone, setPhone] = useState(member.phone ?? '');
  const [email, setEmail] = useState(member.email ?? '');
  const [whatsapp, setWhatsapp] = useState(member.whatsapp_link ?? '');
  const [telegram, setTelegram] = useState(member.telegram_username ?? '');

  const [kaspiIsOwn, setKaspiIsOwn] = useState(member.kaspi_is_own ?? true);
  const [kaspiPhone, setKaspiPhone] = useState(member.kaspi_phone ?? '');
  const [kaspiDisplayName, setKaspiDisplayName] = useState(member.kaspi_display_name ?? '');
  const [kaspiOwnerRelation, setKaspiOwnerRelation] = useState(member.kaspi_owner_relation ?? '');

  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setAvatarUploading(true);
    try {
      const formData = new FormData();
      formData.append('token', token);
      formData.append('file', file);

      const res = await fetch('/api/tokens/upload-avatar', { method: 'POST', body: formData });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error ?? 'Не удалось загрузить фото');
        return;
      }
      setAvatarUrl(data.avatarUrl);
      toast.success('Фото загружено');
    } catch {
      toast.error('Не удалось загрузить фото');
    } finally {
      setAvatarUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!phone.trim() || !email.trim()) {
      toast.error('Телефон и email обязательны');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/tokens/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          full_name_confirmed: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          whatsapp_link: whatsapp.trim() || null,
          telegram_username: telegram.trim() || null,
          kaspi_phone: kaspiPhone.trim() || null,
          kaspi_display_name: kaspiDisplayName.trim() || null,
          kaspi_is_own: kaspiIsOwn,
          kaspi_owner_relation: kaspiIsOwn ? null : kaspiOwnerRelation.trim() || null,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error ?? 'Не удалось сохранить профиль');
        return;
      }

      setCompleted(true);
    } catch {
      toast.error('Не удалось сохранить профиль. Проверьте интернет-соединение.');
    } finally {
      setSubmitting(false);
    }
  }

  if (completed) {
    return (
      <Card className="w-full max-w-lg">
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <CheckCircle2 className="h-12 w-12 text-emerald-500" />
          <h2 className="text-lg font-semibold">Готово, спасибо!</h2>
          <p className="text-sm text-muted-foreground">
            Профиль сохранён. Продюсер получит уведомление, что вы подтвердили данные.
          </p>
          <Button asChild variant="outline" size="sm" className="mt-2">
            <Link href={`/invite/${token}/team`}>Посмотреть команду проекта</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-lg">
      <CardHeader className="items-center text-center">
        <CardTitle>Заполните контактные данные</CardTitle>
        <CardDescription>{member.role} · Showreel Production Hub</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col items-center gap-2">
            <Avatar className="h-20 w-20">
              <AvatarImage src={avatarUrl ?? undefined} alt={fullName} />
              <AvatarFallback className="text-lg">{initials(fullName || member.full_name)}</AvatarFallback>
            </Avatar>
            <Label htmlFor="avatar-upload" className="cursor-pointer text-sm text-primary underline">
              {avatarUploading ? 'Загружаем…' : 'Загрузить фото'}
            </Label>
            <input
              id="avatar-upload"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarChange}
              disabled={avatarUploading}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="full-name">ФИО</Label>
            <Input id="full-name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="phone">Телефон *</Label>
            <Input
              id="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+7 707 000 00 00"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="email">Email *</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="whatsapp">WhatsApp (необязательно)</Label>
            <Input
              id="whatsapp"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="https://wa.me/77070000000"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="telegram">Telegram username (необязательно)</Label>
            <Input
              id="telegram"
              value={telegram}
              onChange={(e) => setTelegram(e.target.value)}
              placeholder="@username"
            />
          </div>

          {/* Рендерится ТОЛЬКО если kaspi_enabled — физически отсутствует в DOM,
              пока админ явно не включил Kaspi для этого участника (см. раздел 5, п.7). */}
          {member.kaspi_enabled && (
            <div className="flex flex-col gap-3 rounded-lg border p-3">
              <p className="text-sm font-medium">Реквизиты для перевода гонорара (Kaspi Gold)</p>

              <div className="flex items-center justify-between">
                <Label htmlFor="kaspi-own" className="cursor-pointer text-sm">
                  Это мой номер
                </Label>
                <Switch id="kaspi-own" checked={kaspiIsOwn} onCheckedChange={setKaspiIsOwn} />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="kaspi-phone">Номер Kaspi</Label>
                <Input
                  id="kaspi-phone"
                  value={kaspiPhone}
                  onChange={(e) => setKaspiPhone(e.target.value)}
                  placeholder="87055554444"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="kaspi-display-name">Имя в приложении Kaspi</Label>
                <Input
                  id="kaspi-display-name"
                  value={kaspiDisplayName}
                  onChange={(e) => setKaspiDisplayName(e.target.value)}
                  placeholder="Мария К."
                />
                <p className="text-xs text-muted-foreground">
                  То, что показывает Kaspi при вводе номера — продюсер сверит перед переводом.
                </p>
              </div>

              {!kaspiIsOwn && (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="kaspi-relation">Чей это номер</Label>
                  <Input
                    id="kaspi-relation"
                    value={kaspiOwnerRelation}
                    onChange={(e) => setKaspiOwnerRelation(e.target.value)}
                    placeholder="жена, брат…"
                  />
                </div>
              )}
            </div>
          )}

          <Button type="submit" disabled={submitting}>
            {submitting ? 'Сохраняем…' : 'Сохранить и продолжить'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
