// app/api/callsheets/[eventId]/pdf/route.ts
import React from 'react'
import { NextRequest, NextResponse } from 'next/server'
import { renderToBuffer } from '@react-pdf/renderer'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { getMemberByToken } from '@/lib/tokens/getMemberByToken'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { CallSheetDocument } from '@/lib/pdf/CallSheetDocument'
import type { CallSheetPdfData } from '@/lib/pdf/CallSheetDocument'
import type { WeatherResponse } from '@/lib/weather'

// react-pdf читает шрифты из public/fonts/ через node:fs/path — нужен Node-рантайм,
// не Edge.
export const runtime = 'nodejs'

// Авторизация — тот же паттерн, что в /api/callsheets/[eventId]/route.ts
// (см. раздел 5, п.29): либо сессия админа, либо ?token= подтверждённого участника.
async function checkAccess(request: NextRequest) {
	const adminGuard = await requireAdmin()
	if (!adminGuard.error) return true

	const token = request.nextUrl.searchParams.get('token')
	if (!token) return false

	const requester = await getMemberByToken(token)
	return !!requester && requester.status === 'confirmed'
}

export async function GET(
	request: NextRequest,
	{ params }: { params: Promise<{ eventId: string }> },
) {
	const { eventId } = await params

	if (!(await checkAccess(request))) {
		return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
	}

	const supabase = getSupabaseAdmin()

	const { data: event, error: eventError } = await supabase
		.from('calendar_events')
		.select('*, partner:team_members(id, full_name)')
		.eq('id', eventId)
		.single()

	if (eventError || !event) {
		return NextResponse.json({ error: 'Событие не найдено' }, { status: 404 })
	}

	// Языки — данные (п.23), резолвим label здесь, документ получает готовую строку.
	let languageLabel: string | null = null
	if (event.language) {
		const { data: lang } = await supabase
			.from('languages')
			.select('label')
			.eq('code', event.language)
			.single()
		languageLabel = lang?.label ?? event.language
	}

	// Погода — строго из кэша, без live-запроса к Open-Meteo (п.14).
	const { data: snapshot } = await supabase
		.from('weather_snapshots')
		.select('payload')
		.eq('event_id', eventId)
		.maybeSingle()
	const weather = (snapshot?.payload as WeatherResponse | undefined) ?? null

	// Команда на площадке — активный подтверждённый состав, через service_role
	// (та же модель, что /api/team/list, п.17).
	const { data: team } = await supabase
		.from('team_members')
		.select('id, full_name, role, phone, whatsapp_link')
		.eq('membership_type', 'crew')
		.eq('status', 'confirmed')
		.order('full_name', { ascending: true })

	const pdfData: CallSheetPdfData = {
		event: {
			id: event.id,
			title: event.title,
			event_date: event.event_date,
			event_type: event.event_type,
			language_label: languageLabel,
			partner_full_name: event.partner?.full_name ?? null,
			lat: event.lat,
			lon: event.lon,
			location_name: event.location_name,
		},
		weather,
		team: team ?? [],
		generatedAt: new Date().toISOString(),
	}

	// Заменили JSX <CallSheetDocument data={pdfData} /> на React.createElement:
	const buffer = await renderToBuffer(
		React.createElement(CallSheetDocument, { data: pdfData }),
	)

	return new NextResponse(buffer, {
		headers: {
			'Content-Type': 'application/pdf',
			'Content-Disposition': `inline; filename="callsheet-${eventId}.pdf"`,
		},
	})
}
