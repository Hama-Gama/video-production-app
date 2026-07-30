// app/api/team/[id]/kaspi-enable/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { requireAdmin } from '@/lib/auth/requireAdmin'

// Единственное действие в Team Hub, требующее отдельных прав (раздел 7 спеки).
// enabled=true открывает Kaspi-блок в ProfileCompletionForm участника.
// TODO (День 13): если enabled=true и участник уже confirmed — отправить
// Telegram-уведомление "Продюсер добавил реквизиты для перевода гонорара"
// (раздел 6 спеки, последний абзац) — сам Telegram-бот ещё не подключён.
export async function POST(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const adminGuard = await requireAdmin()
	if (adminGuard.error) {
		return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
	}

	const { id } = await params
	const body = await request.json().catch(() => null)
	if (!body || typeof body.enabled !== 'boolean') {
		return NextResponse.json(
			{ error: 'enabled (boolean) обязателен' },
			{ status: 400 },
		)
	}

	const supabase = getSupabaseAdmin()
	const { data, error } = await supabase
		.from('team_members')
		.update({ kaspi_enabled: body.enabled })
		.eq('id', id)
		.select('id, full_name, kaspi_enabled, status, profile_completed_at')
		.single()

	if (error) {
		return NextResponse.json({ error: error.message }, { status: 500 })
	}

	return NextResponse.json(data)
}
