// app/api/callsheets/[eventId]/link/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { getSupabaseAdmin } from '@/lib/supabase/admin'

// Отдаёт готовую ссылку /callsheet/[eventId]?token=... только по явному
// запросу админа (клик "Копировать ссылку") — НЕ в общем списке событий,
// чтобы secure_token участника не сидел постоянно в клиентском состоянии
// (useCalendarEvents идёт через анон-клиент + RLS, виден в Network/DevTools).
export async function GET(
	request: NextRequest,
	{ params }: { params: Promise<{ eventId: string }> },
) {
	const admin = await requireAdmin()
	if (admin.error) {
		return NextResponse.json({ error: admin.error }, { status: admin.status })
	}

	const { eventId } = await params
	const supabase = getSupabaseAdmin()

	const { data: event, error } = await supabase
		.from('calendar_events')
		.select('id, partner:team_members(id, full_name, secure_token, status)')
		.eq('id', eventId)
		.single()

	if (error || !event) {
		return NextResponse.json({ error: 'Событие не найдено' }, { status: 404 })
	}

	const partner = Array.isArray(event.partner)
		? event.partner[0]
		: event.partner

	if (!partner) {
		return NextResponse.json(
			{
				error:
					'На этот день не назначен партнёр — ссылку сформировать не для кого',
			},
			{ status: 400 },
		)
	}

	const origin = request.nextUrl.origin
	const url = `${origin}/callsheet/${event.id}?token=${partner.secure_token}`

	return NextResponse.json({
		url,
		memberName: partner.full_name,
		// confirmed=false — ссылка технически рабочая, но CallSheetPublicPage
		// покажет AccessBlocked, пока участник не пройдёт identity-flow.
		// Отдаём флаг, чтобы UI мог предупредить админа при копировании.
		confirmed: partner.status === 'confirmed',
	})
}
