// app/api/tokens/verify/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { generateSecureToken } from '@/lib/tokens/generateSecureToken'
import { getMemberByToken } from '@/lib/tokens/getMemberByToken'
import { notifyAdmin } from '@/lib/telegram/sendMessage'

// GET — без изменений, оставляю как есть.
export async function GET(request: NextRequest) {
	const token = request.nextUrl.searchParams.get('token')
	if (!token) {
		return NextResponse.json({ error: 'token обязателен' }, { status: 400 })
	}

	const member = await getMemberByToken(token)
	if (!member) {
		return NextResponse.json({ error: 'invalid_token' }, { status: 404 })
	}
	if (member.status === 'blocked') {
		return NextResponse.json({ blocked: true }, { status: 403 })
	}

	return NextResponse.json({
		id: member.id,
		fullName: member.full_name,
		avatarUrl: member.avatar_url,
		role: member.role,
	})
}

const verifyBodySchema = z.object({
	token: z.string().uuid(),
	result: z.enum(['confirmed', 'denied']),
})

export async function POST(request: NextRequest) {
	const parsed = verifyBodySchema.safeParse(await request.json())
	if (!parsed.success) {
		return NextResponse.json({ error: 'Invalid body' }, { status: 400 })
	}
	const { token, result } = parsed.data

	const supabase = getSupabaseAdmin()

	const member = await getMemberByToken(token)
	if (!member) {
		return NextResponse.json({ error: 'invalid_token' }, { status: 404 })
	}
	if (member.status === 'blocked') {
		return NextResponse.json({ blocked: true }, { status: 403 })
	}

	await supabase
		.from('access_logs')
		.insert({ member_id: member.id, action: result })

	if (result === 'denied') {
		const { error: revokeError } = await supabase
			.from('team_members')
			.update({ secure_token: generateSecureToken(), status: 'blocked' })
			.eq('id', member.id)

		if (revokeError) {
			return NextResponse.json({ error: 'internal_error' }, { status: 500 })
		}

		// День 13: красный алерт админу — не блокируем ответ участнику ошибкой
		// Telegram, поэтому не await-им критично и не проверяем результат здесь.
		void notifyAdmin('identity_denied', member.full_name)

		return NextResponse.json({ blocked: true })
	}

	// День 13: обычное уведомление "Да, это я".
	void notifyAdmin('identity_confirmed', member.full_name)

	return NextResponse.json({ confirmed: true, memberId: member.id })
}
