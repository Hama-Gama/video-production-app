// lib/hooks/useAudioProfiles.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import type { AudioProfile } from '@/types/storage';

export function useAudioProfiles() {
  return useQuery({
    queryKey: ['audio-profiles'],
    queryFn: async (): Promise<AudioProfile[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('audio_recording_profiles')
        .select('*')
        .order('recorder_model', { ascending: true });

      if (error) throw new Error(error.message);
      return data ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });
}
