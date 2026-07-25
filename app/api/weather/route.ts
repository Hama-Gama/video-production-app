// app/api/weather/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@supabase/supabase-js'
import {
	mapWeatherCodeToCondition,
	buildWarnings,
	type WeatherResponse,
} from '@/lib/weather'

export const runtime = 'nodejs'

const querySchema = z.object({
	lat: z.coerce.number().min(-90).max(90),
	lon: z.coerce.number().min(-180).max(180),
	date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD'),
	locationName: z.string().optional(),
	// Опционально: если передан eventId, результат кэшируется в weather_snapshots
	// и используется как офлайн-фолбэк, когда Open-Meteo недоступен.
	eventId: z.string().uuid().optional(),
})

// service_role клиент — используется только на сервере, ключ никогда не уходит на фронт
function getSupabaseAdmin() {
	return createClient(
		process.env.NEXT_PUBLIC_SUPABASE_URL!,
		process.env.SUPABASE_SERVICE_ROLE_KEY!,
		{ auth: { persistSession: false } },
	)
}

const MAX_FORECAST_DAYS_AHEAD = 16 // ограничение Open-Meteo forecast API

export async function GET(request: NextRequest) {
	const { searchParams } = new URL(request.url)
	const parsed = querySchema.safeParse({
		lat: searchParams.get('lat'),
		lon: searchParams.get('lon'),
		date: searchParams.get('date'),
		locationName: searchParams.get('locationName') ?? undefined,
		eventId: searchParams.get('eventId') ?? undefined,
	})

	if (!parsed.success) {
		return NextResponse.json(
			{ error: 'Invalid query params', details: parsed.error.flatten() },
			{ status: 400 },
		)
	}

	const { lat, lon, date, locationName, eventId } = parsed.data

	const today = new Date()
	today.setHours(0, 0, 0, 0)
	const targetDate = new Date(`${date}T00:00:00`)
	const diffDays = Math.round(
		(targetDate.getTime() - today.getTime()) / 86_400_000,
	)

	// Дата съёмки дальше горизонта прогноза Open-Meteo — честно говорим об этом,
	// но пробуем отдать последний кэш (если съёмку уже когда-то смотрели на эту дату/точку).
	if (diffDays > MAX_FORECAST_DAYS_AHEAD || diffDays < 0) {
		const cached = eventId ? await tryReadCache(eventId, date) : null
		if (cached) return NextResponse.json(cached)

		const unavailable: WeatherResponse = {
			forecastAvailable: false,
			reason: 'too_far_ahead',
			message:
				diffDays > MAX_FORECAST_DAYS_AHEAD
					? `Прогноз пока недоступен: дата съёмки более чем через ${MAX_FORECAST_DAYS_AHEAD} дней. Проверьте ближе к съёмочному дню.`
					: 'Дата в прошлом — исторические данные пока не подключены.',
			date,
		}
		return NextResponse.json(unavailable)
	}

	try {
		const forecastUrl = new URL('https://api.open-meteo.com/v1/forecast')
		forecastUrl.searchParams.set('latitude', String(lat))
		forecastUrl.searchParams.set('longitude', String(lon))
		forecastUrl.searchParams.set(
			'daily',
			'weathercode,temperature_2m_max,temperature_2m_min,precipitation_sum,windspeed_10m_max,windgusts_10m_max',
		)
		forecastUrl.searchParams.set('timezone', 'auto')
		forecastUrl.searchParams.set('start_date', date)
		forecastUrl.searchParams.set('end_date', date)

		// revalidate снижает число обращений к Open-Meteo при частых открытиях календаря
		const res = await fetch(forecastUrl.toString(), {
			next: { revalidate: 1800 },
		})
		if (!res.ok) throw new Error(`Open-Meteo responded ${res.status}`)

		const raw = await res.json()
		const daily = raw?.daily
		if (!daily?.time?.length) throw new Error('Empty daily forecast payload')

		const weatherCode: number = daily.weathercode[0]
		const tempMaxC: number = daily.temperature_2m_max[0]
		const tempMinC: number = daily.temperature_2m_min[0]
		const precipitationSumMm: number = daily.precipitation_sum[0] ?? 0
		const windSpeedMaxKmh: number = daily.windspeed_10m_max[0] ?? 0
		const windGustsMaxKmh: number | null = daily.windgusts_10m_max?.[0] ?? null

		const condition = mapWeatherCodeToCondition(weatherCode)
		const warnings = buildWarnings({
			condition,
			windSpeedMaxKmh,
			windGustsMaxKmh,
			precipitationSumMm,
			tempMinC,
		})

		const normalized: WeatherResponse = {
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
			warnings,
			source: 'live',
			fetchedAt: new Date().toISOString(),
		}

		// Сохраняем снапшот для офлайн-доступа (крю в горах/без интернета увидит последний известный прогноз)
		if (eventId) {
			const supabase = getSupabaseAdmin()
			await supabase.from('weather_snapshots').upsert(
				{
					calendar_event_id: eventId,
					target_date: date,
					payload: normalized,
					fetched_at: normalized.fetchedAt,
				},
				{ onConflict: 'calendar_event_id,target_date' },
			)
		}

		return NextResponse.json(normalized)
	} catch (err) {
		// Внешний API недоступен — пробуем отдать последний сохранённый снапшот вместо ошибки
		const cached = eventId ? await tryReadCache(eventId, date) : null
		if (cached) return NextResponse.json(cached)

		const unavailable: WeatherResponse = {
			forecastAvailable: false,
			reason: 'fetch_failed',
			message: 'Не удалось получить прогноз погоды. Попробуйте обновить позже.',
			date,
		}
		return NextResponse.json(unavailable, { status: 502 })
	}
}

async function tryReadCache(
	eventId: string,
	date: string,
): Promise<WeatherResponse | null> {
	try {
		const supabase = getSupabaseAdmin()
		const { data } = await supabase
			.from('weather_snapshots')
			.select('payload')
			.eq('calendar_event_id', eventId)
			.eq('target_date', date)
			.maybeSingle()

		if (!data?.payload) return null
		return { ...(data.payload as WeatherResponse) } as WeatherResponse
	} catch {
		return null
	}
}
