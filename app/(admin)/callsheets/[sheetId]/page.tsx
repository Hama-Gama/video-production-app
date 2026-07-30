// app/(admin)/callsheets/[sheetId]/page.tsx
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { CallSheetMobileView } from '@/components/callsheet/CallSheetMobileView'
import type { CalendarEventWithPartner } from '@/types/calendar'

interface CallSheetPageProps {
	params: Promise<{ sheetId: string }>
}

// Server Component: сессия админа + RLS через lib/supabase/server.ts,
// без похода через React Query — конкретный день открывается редко,
// не нужен клиентский кэш ради одного объекта.
export default async function CallSheetPage({ params }: CallSheetPageProps) {
	const { sheetId } = await params
	const supabase = await createClient()

	const { data: event, error } = await supabase
		.from('calendar_events')
		.select('*, partner:team_members(id, full_name)')
		.eq('id', sheetId)
		.single()

	if (error || !event) {
		notFound()
	}

	return (
		<CallSheetMobileView event={event as unknown as CalendarEventWithPartner} />
	)
}
