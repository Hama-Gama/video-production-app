// app/api/weather/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import {
  mapWeatherCodeToCondition,
  buildWarnings,
  type WeatherResponse,
  type NormalizedWeather,
} from '@/lib/weather';

export const runtime = 'nodejs';

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD'),
  locationName: z.string().optional(),
  // Опционально: если передан eventId, результат кэшируется в weather_snapshots
  // и используется как офлайн-фолбэк, когда Open-Meteo недоступен.
  eventId: z.string().uuid().optional(),
});

const MAX_FORECAST_DAYS_AHEAD = 16; // ограничение Open-Meteo forecast API

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    lat: searchParams.get('lat'),
    lon: searchParams.get('lon'),
    date: searchParams.get('date'),
    locationName: searchParams.get('locationName') ?? undefined,
    eventId: searchParams.get('eventId') ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid query params', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { lat, lon, date, locationName, eventId } = parsed.data;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const targetDate = new Date(`${date}T00:00:00`);
  const diffDays = Math.round((targetDate.getTime() - today.getTime()) / 86_400_000);

  // Дата уже прошла — погода на неё больше не меняется, это архив.
  // Не делаем live-запрос вообще: отдаём кэш как есть (если он есть),
  // не тратим лимиты Open-Meteo на то, что физически не может обновиться.
  if (diffDays < 0) {
    const cached = eventId ? await tryReadCache(eventId) : null;
    if (cached) return NextResponse.json(cached);

    return NextResponse.json({
      forecastAvailable: false,
      reason: 'no_cache',
      message: 'Дата в прошлом, и для неё не сохранён снапшот погоды.',
      date,
    } satisfies WeatherResponse);
  }

  // Дата дальше горизонта прогноза Open-Meteo — честно говорим об этом,
  // но пробуем отдать последний кэш (если съёмку уже когда-то смотрели).
  if (diffDays > MAX_FORECAST_DAYS_AHEAD) {
    const cached = eventId ? await tryReadCache(eventId) : null;
    if (cached) return NextResponse.json(cached);

    return NextResponse.json({
      forecastAvailable: false,
      reason: 'too_far_ahead',
      message: `Прогноз пока недоступен: дата съёмки более чем через ${MAX_FORECAST_DAYS_AHEAD} дней. Проверьте ближе к съёмочному дню.`,
      date,
    } satisfies WeatherResponse);
  }

  try {
    const forecastUrl = new URL('https://api.open-meteo.com/v1/forecast');
    forecastUrl.searchParams.set('latitude', String(lat));
    forecastUrl.searchParams.set('longitude', String(lon));
    forecastUrl.searchParams.set(
      'daily',
      'weathercode,temperature_2m_max,temperature_2m_min,precipitation_sum,windspeed_10m_max,windgusts_10m_max,sunrise,sunset'
    );
    forecastUrl.searchParams.set('timezone', 'auto');
    forecastUrl.searchParams.set('start_date', date);
    forecastUrl.searchParams.set('end_date', date);

    // revalidate снижает число обращений к Open-Meteo при частых открытиях календаря.
    // Для будущих дат прогноз реально меняется день ото дня — 30 минут разумный компромисс
    // между свежестью и лимитами API (ревью предлагало 6-12ч для дальних дат — можно
    // ужесточить позже, если упрёмся в rate limit, сейчас это не критично).
    const res = await fetch(forecastUrl.toString(), { next: { revalidate: 1800 } });
    if (!res.ok) throw new Error(`Open-Meteo responded ${res.status}`);

    const raw = await res.json();
    const daily = raw?.daily;
    if (!daily?.time?.length) throw new Error('Empty daily forecast payload');

    const weatherCode: number = daily.weathercode[0];
    const tempMaxC: number = daily.temperature_2m_max[0];
    const tempMinC: number = daily.temperature_2m_min[0];
    const precipitationSumMm: number = daily.precipitation_sum[0] ?? 0;
    const windSpeedMaxKmh: number = daily.windspeed_10m_max[0] ?? 0;
    const windGustsMaxKmh: number | null = daily.windgusts_10m_max?.[0] ?? null;
    const sunrise: string | null = daily.sunrise?.[0] ?? null;
    const sunset: string | null = daily.sunset?.[0] ?? null;

    const condition = mapWeatherCodeToCondition(weatherCode);
    const warnings = buildWarnings({
      condition,
      windSpeedMaxKmh,
      windGustsMaxKmh,
      precipitationSumMm,
      tempMinC,
    });

    const normalized: NormalizedWeather = {
      forecastAvailable: true,
      date,
      locationName: locationName ?? null,
      latitude: lat,
      longitude: lon,
      condition,
      weatherCode,
      tempMaxC,
      tempMinC,
      precipitationSumMm,
      windSpeedMaxKmh,
      windGustsMaxKmh,
      sunrise,
      sunset,
      warnings,
      source: 'live',
      fetchedAt: new Date().toISOString(),
    };

    // Сохраняем снапшот целиком (payload jsonb) для офлайн-доступа — один
    // снапшот на событие, upsert по event_id (см. 003_weather_snapshot_fix.sql).
    if (eventId) {
      const supabase = getSupabaseAdmin();
      await supabase
        .from('weather_snapshots')
        .upsert(
          { event_id: eventId, payload: normalized, fetched_at: normalized.fetchedAt },
          { onConflict: 'event_id' }
        );
    }

    return NextResponse.json(normalized);
  } catch {
    // Внешний API недоступен — пробуем отдать последний сохранённый снапшот вместо ошибки.
    const cached = eventId ? await tryReadCache(eventId) : null;
    if (cached) return NextResponse.json(cached);

    return NextResponse.json(
      {
        forecastAvailable: false,
        reason: 'fetch_failed',
        message: 'Не удалось получить прогноз погоды. Попробуйте обновить позже.',
        date,
      } satisfies WeatherResponse,
      { status: 502 }
    );
  }
}

async function tryReadCache(eventId: string): Promise<WeatherResponse | null> {
  try {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from('weather_snapshots')
      .select('payload')
      .eq('event_id', eventId)
      .maybeSingle();

    if (!data?.payload) return null;
    return { ...(data.payload as NormalizedWeather), source: 'cache' };
  } catch {
    return null;
  }
}
