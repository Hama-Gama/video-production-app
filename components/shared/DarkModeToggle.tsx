// components/shared/DarkModeToggle.tsx
'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';

export function DarkModeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  // next-themes не знает реальную тему до монтирования на клиенте (SSR отдаёт
  // заглушку) — без этого флага возможен mismatch/мигание иконки при гидратации.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) {
    // Пустая "заглушка" того же размера, чтобы кнопка не прыгала при гидратации.
    return <Button variant="outline" size="icon" disabled aria-hidden className="opacity-0" />;
  }

  const isDark = resolvedTheme === 'dark';

  return (
    <Button
      variant="outline"
      size="icon"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
      title={isDark ? 'Светлая тема' : 'Тёмная тема (для ночных смен)'}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}
