// components/scenes/LanguageBadge.tsx
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

// Фиксированная палитра, по которой коды языков распределяются циклически
// по стабильному хэшу — а не хардкод "RU = синий". Так любой новый язык
// (добавленный просто строкой в таблицу languages) сразу получает свой,
// стабильный между рендерами цвет, без правки кода.
const PALETTE = [
  'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-900',
  'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-900',
  'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-900',
  'bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-950 dark:text-violet-300 dark:border-violet-900',
  'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-900',
  'bg-cyan-100 text-cyan-700 border-cyan-200 dark:bg-cyan-950 dark:text-cyan-300 dark:border-cyan-900',
];

function colorForCode(code: string): string {
  let hash = 0;
  for (let i = 0; i < code.length; i++) {
    hash = (hash * 31 + code.charCodeAt(i)) >>> 0;
  }
  return PALETTE[hash % PALETTE.length];
}

interface LanguageBadgeProps {
  code: string;
  className?: string;
}

export function LanguageBadge({ code, className }: LanguageBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn('shrink-0 font-mono text-xs font-semibold', colorForCode(code), className)}
    >
      {code}
    </Badge>
  );
}
