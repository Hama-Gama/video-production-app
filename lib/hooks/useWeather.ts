// lib/hooks/useWeather.ts
'use client'

import { useQuery } from '@tanstack/react-query'
import type { WeatherResponse } from '@/lib/weather'

interface UseWeatherParams {
	lat: number | null | undefined
	lon: number | null | undefined
	date: string | null | undefined // YYYY-MM-DD
	locationName?: string | null
	eventId?: string | null
}

export function useWeather({
	lat,
	lon,
	date,
	locationName,
	eventId,
}: UseWeatherParams) {
	const enabled = lat != null && lon != null && !!date

	return useQuery<WeatherResponse>({
		// Ключ включает координаты и дату: смена локации/переносы съёмки
		// автоматически триггерят новый запрос без ручной инвалидации.
		queryKey: ['weather', lat, lon, date, eventId],
		queryFn: async () => {
			const params = new URLSearchParams({
				lat: String(lat),
				lon: String(lon),
				date: date as string,
			})
			if (locationName) params.set('locationName', locationName)
			if (eventId) params.set('eventId', eventId)

			const res = await fetch(`/api/weather?${params.toString()}`)
			if (!res.ok && res.status !== 502) {
				throw new Error('Failed to load weather')
			}
			return res.json()
		},
		enabled,
		staleTime: 1000 * 60 * 30, // 30 минут — прогноз не меняется поминутно
		retry: 1,
	})
}
