// lib/hooks/useCameraProfiles.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import type { CameraProfile } from '@/types/storage';

export function useCameraProfiles() {
  return useQuery({
    queryKey: ['camera-profiles'],
    queryFn: async (): Promise<CameraProfile[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('camera_recording_profiles')
        .select('*')
        .order('camera_model', { ascending: true });

      if (error) throw new Error(error.message);
      return data ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });
}
