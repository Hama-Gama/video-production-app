// lib/hooks/useLanguages.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';

export interface LanguageConfig {
  code: string;
  label: string;
  sort_order: number;
}

// Единственное место, откуда UI узнаёт, какие языки вообще существуют
// в проекте. Ни один компонент не хардкодит RU/KZ/EN/KR — все берут
// список отсюда, поэтому смена набора языков = правка таблицы languages,
// без единой правки кода.
export function useLanguages() {
  return useQuery({
    queryKey: ['languages'],
    queryFn: async (): Promise<LanguageConfig[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('languages')
        .select('code, label, sort_order')
        .order('sort_order', { ascending: true });

      if (error) throw new Error(error.message);
      return data ?? [];
    },
    // Список языков меняется практически никогда в рамках одного проекта —
    // держим дольше в кэше, чем обычные данные.
    staleTime: 10 * 60 * 1000,
  });
}
