// lib/hooks/useSmartSortTasks.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';

export interface SmartSortTask {
  id: string;
  title: string;
  impact: number;
  effort_hours: number;
  deadline: string | null;
  status: 'open' | 'in_progress' | 'done';
  priority_score: number;
  is_critical_bottleneck: boolean;
}

export function useSmartSortTasks() {
  return useQuery({
    queryKey: ['smart-sort-tasks'],
    queryFn: async (): Promise<SmartSortTask[]> => {
      const supabase = createClient();
      // ORDER BY внутри самого view не гарантированно сохраняется при
      // последующем select() без явной сортировки — дублируем её здесь.
      const { data, error } = await supabase
        .from('v_tasks_smart_sort')
        .select('*')
        .order('priority_score', { ascending: false });

      if (error) throw new Error(error.message);
      return data ?? [];
    },
    staleTime: 30 * 1000,
  });
}
