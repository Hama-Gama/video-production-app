// app/(member)/invite/[token]/blocked/page.tsx
import { ShieldAlert } from 'lucide-react';

export default function InviteBlockedPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
      <ShieldAlert className="h-12 w-12 text-muted-foreground" />
      <h1 className="text-lg font-semibold">Доступ по этой ссылке закрыт</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        Если это ошибка — свяжитесь с продюсером проекта, чтобы получить новую ссылку.
      </p>
    </div>
  );
}
