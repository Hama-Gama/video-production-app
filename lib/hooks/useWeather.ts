// lib/hooks/useWeather.ts
'use client'

import { useQuery } from '@tanstack/react-query'
import type { WeatherResponse } from '@/lib/weather'
import { cacheWeather, getCachedWeather } from '@/lib/offline/db'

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

			try {
				const res = await fetch(`/api/weather?${params.toString()}`)
				if (!res.ok && res.status !== 502) {
					throw new Error('Failed to load weather')
				}
				const data: WeatherResponse = await res.json()

				// Write-through в idb — только по конкретному дню съёмки (eventId).
				// Без eventId нет стабильного ключа кэша, и восстанавливать в офлайне
				// всё равно нечего (см. lib/offline/db.ts, стор weatherSnapshots).
				if (eventId) {
					void cacheWeather(eventId, data).catch((cacheErr) =>
						console.warn('[useWeather] не удалось закэшировать прогноз в idb', cacheErr)
					)
				}

				return data
			} catch (err) {
				// Сюда попадаем и при HTTP-ошибке (кроме 502, см. выше), и когда сам
				// fetch падает целиком — сети нет вообще (горы/подвал). В обоих
				// случаях пробуем последний известный прогноз из IndexedDB.
				if (eventId) {
					const cached = await getCachedWeather(eventId)
					if (cached) {
						console.warn('[useWeather] сеть недоступна, отдаю кэш из idb', eventId)
						return cached.data.forecastAvailable
							? { ...cached.data, source: 'cache' as const }
							: cached.data
					}
				}
				throw err
			}
		},
		enabled,
		staleTime: 1000 * 60 * 30, // 30 минут — прогноз не меняется поминутно
		retry: 1,
	})
}
