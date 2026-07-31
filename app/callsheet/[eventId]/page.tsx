// app/callsheet/[eventId]/page.tsx
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { getMemberByToken } from '@/lib/tokens/getMemberByToken'
import { CallSheetMobileView } from '@/components/callsheet/CallSheetMobileView'
import type { CalendarEventWithPartner } from '@/types/calendar'

interface CallSheetPublicPageProps {
	params: Promise<{ eventId: string }>
	searchParams: Promise<{ token?: string }>
}

function AccessBlocked({ message }: { message: string }) {
	// Лёгкий инлайн-фоллбек, не тянет /invite/[token]/blocked (тот завязан на
	// identity-flow конкретного участника, здесь смысл другой — нет/просрочен
	// токен доступа к колл-шиту). Если нужен визуально единый стиль с
	// blocked/page.tsx — пришлите его, вынесу в общий компонент.
	return (
		<div className='mx-auto flex max-w-md flex-col items-center gap-2 p-8 text-center'>
			<h1 className='text-lg font-semibold'>Доступ недоступен</h1>
			<p className='text-sm text-muted-foreground'>{message}</p>
		</div>
	)
}

export default async function CallSheetPublicPage({
	params,
	searchParams,
}: CallSheetPublicPageProps) {
	const { eventId } = await params
	const { token } = await searchParams

	if (!token) {
		return (
			<AccessBlocked message='Ссылка неполная — отсутствует токен доступа.' />
		)
	}

	const member = await getMemberByToken(token)
	if (!member || member.status !== 'confirmed') {
		return (
			<AccessBlocked message='Ссылка недействительна или доступ заблокирован. Обратитесь к админу.' />
		)
	}

	const supabase = getSupabaseAdmin()
	const { data: event, error } = await supabase
		.from('calendar_events')
		.select('*, partner:team_members(id, full_name)')
		.eq('id', eventId)
		.single()

	if (error || !event) {
		return <AccessBlocked message='Съёмочный день не найден.' />
	}

	return (
		<CallSheetMobileView
			event={event as unknown as CalendarEventWithPartner}
			token={token}
		/>
	)
}
