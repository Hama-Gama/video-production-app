// lib/storage/calculateStorage.ts

// Битрейт хранится и вводится в Мбит/с (мегабит в секунду) — так камеры
// публикуют спеки в документации (не путать с МБ/с, мегабайтами!).
// Формула: ГБ (десятичный, 1 ГБ = 10^9 байт — так же считают облачные
// провайдеры вроде Backblaze/Wasabi) = битрейт(Мбит/с) × секунды / 8000.
export function estimateFileSizeGB(bitrateMbps: number, durationSeconds: number): number {
  if (bitrateMbps <= 0 || durationSeconds <= 0) return 0;
  return (bitrateMbps * durationSeconds) / 8000;
}

export function estimateTakesSizeGB(
  bitrateMbps: number,
  avgTakeDurationSec: number,
  takeCount: number
): number {
  if (takeCount <= 0) return 0;
  return estimateFileSizeGB(bitrateMbps, avgTakeDurationSec) * takeCount;
}

export interface StorageBreakdown {
  videoGB: number;
  audioGB: number;
  totalGB: number;
}

export function calculateDayStorage(params: {
  cameraBitrateMbps: number;
  avgTakeDurationSec: number;
  takeCount: number;
  audioEnabled: boolean;
  audioBitrateMbps?: number | null;
}): StorageBreakdown {
  const videoGB = estimateTakesSizeGB(
    params.cameraBitrateMbps,
    params.avgTakeDurationSec,
    params.takeCount
  );

  const audioGB =
    params.audioEnabled && params.audioBitrateMbps
      ? estimateTakesSizeGB(params.audioBitrateMbps, params.avgTakeDurationSec, params.takeCount)
      : 0;

  return { videoGB, audioGB, totalGB: videoGB + audioGB };
}

// 2 внешних HDD (полные копии) + 1 копия в облаке — суммарная ёмкость,
// которую нужно закупить/оплатить по всей инфраструктуре хранения,
// а не объём на одном диске.
export const REDUNDANCY_COPIES = 3;

export function estimateProvisioningGB(uniqueDataGB: number): number {
  return uniqueDataGB * REDUNDANCY_COPIES;
}

export function formatGB(gb: number): string {
  return gb >= 1000 ? `${(gb / 1000).toFixed(2)} ТБ` : `${gb.toFixed(1)} ГБ`;
}
