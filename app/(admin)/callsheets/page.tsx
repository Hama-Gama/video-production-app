// app/(admin)/callsheets/page.tsx
'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { Copy, Check } from 'lucide-react'
import { toast } from 'sonner'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { LanguageBadge } from '@/components/scenes/LanguageBadge'
import { useCalendarEvents } from '@/lib/hooks/useCalendarEvents'

export default function CallSheetsPage() {
	const { data: events, isLoading } = useCalendarEvents()
	const [copiedId, setCopiedId] = useState<string | null>(null)
	const [pendingId, setPendingId] = useState<string | null>(null)

	const shootingDays = useMemo(
		() => (events ?? []).filter(e => e.event_type === 'shooting_day'),
		[events],
	)

	async function handleCopyLink(dayId: string, e: React.MouseEvent) {
		e.preventDefault()
		e.stopPropagation()
		setPendingId(dayId)
		try {
			const res = await fetch(`/api/callsheets/${dayId}/link`)
			const json = await res.json()
			if (!res.ok) {
				toast.error(json.error ?? 'Не удалось получить ссылку')
				return
			}
			await navigator.clipboard.writeText(json.url)
			setCopiedId(dayId)
			setTimeout(() => setCopiedId(null), 2000)
			toast.success(
				json.confirmed
					? `Ссылка для ${json.memberName} скопирована`
					: `Ссылка скопирована, но ${json.memberName} ещё не подтвердил(а) личность — откроется блок-экран`,
			)
		} catch {
			toast.error('Ошибка сети при получении ссылки')
		} finally {
			setPendingId(null)
		}
	}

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
							<div className='flex items-center gap-2'>
								{day.language && <LanguageBadge code={day.language} />}
								{day.partner && (
									<Button
										size='icon'
										variant='ghost'
										disabled={pendingId === day.id}
										onClick={e => handleCopyLink(day.id, e)}
										title='Копировать ссылку колл-шита для партнёра'
									>
										{copiedId === day.id ? (
											<Check className='h-4 w-4' />
										) : (
											<Copy className='h-4 w-4' />
										)}
									</Button>
								)}
							</div>
						</Link>
					))}
				</div>
			)}
		</div>
	)
}
