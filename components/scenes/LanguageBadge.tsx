// components/scenes/LanguageBadge.tsx
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { Language } from '@/types/scene';

// Цвет — не декоративный выбор, а быстрый визуальный якорь: в матрице
// с 4 языковыми колонками важно опознавать язык боковым зрением,
// не читая текст бейджа каждый раз.
const LANGUAGE_STYLES: Record<Language, string> = {
  RU: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-900',
  KZ: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-900',
  EN: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-900',
  KR: 'bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-950 dark:text-violet-300 dark:border-violet-900',
};

interface LanguageBadgeProps {
  language: Language;
  className?: string;
}

export function LanguageBadge({ language, className }: LanguageBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn('shrink-0 font-mono text-xs font-semibold', LANGUAGE_STYLES[language], className)}
    >
      {language}
    </Badge>
  );
}
