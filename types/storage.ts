// types/storage.ts

export interface CameraProfile {
  id: string;
  camera_model: string;
  resolution: string;
  fps: number;
  codec: string;
  bitrate_mbps: number;
  notes: string | null;
}

export interface AudioProfile {
  id: string;
  recorder_model: string;
  mic_model: string | null;
  bitrate_mbps: number;
  notes: string | null;
}

export interface ShootingDayStorageConfig {
  id: string;
  calendar_event_id: string;
  camera_profile_id: string;
  avg_take_duration_sec: number;
  expected_take_count: number;
  audio_enabled: boolean;
  audio_profile_id: string | null;
}

export interface ShootingDayStorageConfigWithRelations extends ShootingDayStorageConfig {
  camera_profile: CameraProfile;
  audio_profile: AudioProfile | null;
  calendar_event: { id: string; title: string; event_date: string };
}
