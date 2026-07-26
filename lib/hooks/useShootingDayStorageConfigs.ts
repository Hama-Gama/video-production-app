// lib/hooks/useShootingDayStorageConfigs.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import type { ShootingDayStorageConfigWithRelations } from '@/types/storage';

export function useShootingDayStorageConfigs() {
  return useQuery({
    queryKey: ['shooting-day-storage-configs'],
    queryFn: async (): Promise<ShootingDayStorageConfigWithRelations[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('shooting_day_storage_configs')
        .select(
          `*,
          camera_profile:camera_recording_profiles(*),
          audio_profile:audio_recording_profiles(*),
          calendar_event:calendar_events(id, title, event_date)`
        );

      if (error) throw new Error(error.message);
      return (data ?? []) as unknown as ShootingDayStorageConfigWithRelations[];
    },
    staleTime: 60 * 1000,
  });
}
