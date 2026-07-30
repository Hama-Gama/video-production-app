// app/(admin)/callsheets/page.tsx
'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { LanguageBadge } from '@/components/scenes/LanguageBadge'
import { useCalendarEvents } from '@/lib/hooks/useCalendarEvents'

export default function CallSheetsPage() {
	const { data: events, isLoading } = useCalendarEvents()

	// Колл-шиты имеют смысл только для съёмочных дней, не для milestone/дедлайнов задач.
	const shootingDays = useMemo(
		() => (events ?? []).filter(e => e.event_type === 'shooting_day'),
		[events],
	)

	if (isLoading) {
		return (
			<div className='mx-auto max-w-2xl p-6'>
				<Skeleton className='h-10 w-full' />
			</div>
		)
	}

	return (
		<div className='mx-auto flex max-w-2xl flex-col gap-4 p-6'>
			<h1 className='text-xl font-semibold'>Вызывные листы</h1>
			{shootingDays.length === 0 ? (
				<p className='text-sm text-muted-foreground'>
					Пока нет ни одного съёмочного дня в календаре.
				</p>
			) : (
				<div className='flex flex-col gap-2'>
					{shootingDays.map(day => (
						<Link
							key={day.id}
							href={`/callsheets/${day.id}`}
							className='flex items-center justify-between rounded-lg border p-3 hover:bg-accent'
						>
							<div className='flex flex-col'>
								<span className='font-medium'>{day.title}</span>
								<span className='text-sm text-muted-foreground'>
									{new Date(`${day.event_date}T00:00:00`).toLocaleDateString(
										'ru-RU',
										{
											day: 'numeric',
											month: 'long',
											year: 'numeric',
										},
									)}
								</span>
							</div>
							{day.language && <LanguageBadge code={day.language} />}
						</Link>
					))}
				</div>
			)}
		</div>
	)
}
