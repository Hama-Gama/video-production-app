// components/callsheet/CallSheetMobileView.tsx
import { WeatherWidget } from '@/components/WeatherWidget'
import { MapDeepLinks } from './MapDeepLinks'
import { LanguageBadge } from '@/components/scenes/LanguageBadge'
import { TeamRosterList } from '@/components/team/TeamRosterList'
import type { CalendarEventWithPartner } from '@/types/calendar'
import { CallSheetPdfButton } from './CallSheetPdfButton'
import { CallSheetOfflineSync } from './CallSheetOfflineSync'

interface CallSheetMobileViewProps {
	event: CalendarEventWithPartner
	// Без token (админ-превью, есть сессия) — TeamRosterList уйдёт в
	// /api/team/list без параметра, requireAdmin() внутри route.ts пройдёт.
	// С token (участник открыл колл-шит по инвайт-ссылке, сессии нет) —
	// token обязателен, иначе route.ts вернёт 403 (см. раздел "все видят всех").
	token?: string
}

export function CallSheetMobileView({
	event,
	token,
}: CallSheetMobileViewProps) {
	return (
		<div className='mx-auto flex max-w-md flex-col gap-4 p-4'>
			{/* Ничего не рендерит — только кладёт event в idb для офлайн-доступа
			    позже (День 14, lib/offline/db.ts). Сам CallSheetMobileView
			    остаётся Server Component'ом, это единственный клиентский лист. */}
			<CallSheetOfflineSync event={event} />

			<div className='flex flex-col gap-1'>
				<p className='text-sm text-muted-foreground'>Вызывной лист</p>
				<h1 className='text-xl font-semibold'>{event.title}</h1>
				<p className='text-sm text-muted-foreground'>
					{new Date(`${event.event_date}T00:00:00`).toLocaleDateString(
						'ru-RU',
						{
							day: 'numeric',
							month: 'long',
							year: 'numeric',
							weekday: 'long',
						},
					)}
				</p>
				{(event.language || event.partner) && (
					<div className='mt-1 flex items-center gap-2'>
						{event.language && <LanguageBadge code={event.language} />}
						{event.partner && (
							<span className='text-sm text-muted-foreground'>
								Партнёр: {event.partner.full_name}
							</span>
						)}
					</div>
				)}
			</div>


			<CallSheetPdfButton eventId={event.id} token={token} />

			{event.lat != null && event.lon != null && (
				<>
					<WeatherWidget
						lat={event.lat}
						lon={event.lon}
						date={event.event_date}
						locationName={event.location_name}
						eventId={event.id}
						variant='full'
						/>
					<MapDeepLinks
						lat={event.lat}
						lon={event.lon}
						locationName={event.location_name}
						/>
				</>
			)}

			<div>
				<h2 className='mb-2 text-sm font-semibold text-muted-foreground'>
					Команда
				</h2>
				<TeamRosterList token={token} isAdmin={!token} />
			</div>
		</div>
	)
}
