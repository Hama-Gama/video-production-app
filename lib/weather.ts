// lib/weather.ts
// Общие типы и чистая логика, используется и в Route Handler, и в UI-компоненте.

export type WeatherCondition =
  | 'clear'
  | 'cloudy'
  | 'fog'
  | 'rain'
  | 'snow'
  | 'storm';

export interface WeatherWarning {
  level: 'info' | 'warning' | 'danger';
  message: string;
}

export interface NormalizedWeather {
  date: string; // YYYY-MM-DD
  locationName: string | null;
  latitude: number;
  longitude: number;
  condition: WeatherCondition;
  weatherCode: number;
  tempMaxC: number;
  tempMinC: number;
  precipitationSumMm: number;
  windSpeedMaxKmh: number;
  windGustsMaxKmh: number | null;
  // Восход/закат — критичны для DP/гаффера при планировании "режимного" света,
  // важнее самой температуры (см. ревью погодного модуля).
  sunrise: string | null; // ISO datetime, локальная TZ локации (timezone=auto)
  sunset: string | null;  // ISO datetime
  warnings: WeatherWarning[];
  forecastAvailable: true;
  source: 'live' | 'cache';
  fetchedAt: string;
}

export interface WeatherUnavailable {
  forecastAvailable: false;
  reason: 'too_far_ahead' | 'fetch_failed' | 'no_cache';
  message: string;
  date: string;
}

export type WeatherResponse = NormalizedWeather | WeatherUnavailable;

// Open-Meteo отдаёт прогноз WMO Weather interpretation codes.
// https://open-meteo.com/en/docs — таблица "WMO Weather interpretation codes (WW)"
export function mapWeatherCodeToCondition(code: number): WeatherCondition {
  if (code === 0) return 'clear';
  if ([1, 2, 3].includes(code)) return 'cloudy';
  if ([45, 48].includes(code)) return 'fog';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'rain';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  if ([95, 96, 99].includes(code)) return 'storm';
  return 'cloudy';
}

// Пороговые значения — под реалии съёмки: ветер валит штативы и звук,
// осадки требуют укрытий и защиты техники.
export function buildWarnings(params: {
  condition: WeatherCondition;
  windSpeedMaxKmh: number;
  windGustsMaxKmh: number | null;
  precipitationSumMm: number;
  tempMinC: number;
}): WeatherWarning[] {
  const { condition, windSpeedMaxKmh, windGustsMaxKmh, precipitationSumMm, tempMinC } = params;
  const warnings: WeatherWarning[] = [];

  if (windSpeedMaxKmh >= 50 || (windGustsMaxKmh ?? 0) >= 65) {
    warnings.push({ level: 'danger', message: 'Очень сильный ветер — риск для света и штативов, продумайте укрытие техники.' });
  } else if (windSpeedMaxKmh >= 30) {
    warnings.push({ level: 'warning', message: 'Заметный ветер — может повлиять на звук и лёгкие конструкции.' });
  }

  if (precipitationSumMm >= 10) {
    warnings.push({ level: 'danger', message: 'Ожидаются существенные осадки — нужен план Б или укрытие.' });
  } else if (precipitationSumMm > 0) {
    warnings.push({ level: 'warning', message: 'Возможны осадки — возьмите дождевики для техники.' });
  }

  if (condition === 'snow') {
    warnings.push({ level: 'warning', message: 'Снег — заложите время на дорогу и проверьте доступность локации.' });
  }

  if (condition === 'storm') {
    warnings.push({ level: 'danger', message: 'Гроза — съёмка на открытой площадке может быть небезопасна.' });
  }

  if (tempMinC <= 0) {
    warnings.push({ level: 'info', message: 'Возможны заморозки утром — предупредите команду про тёплую одежду.' });
  }

  return warnings;
}
