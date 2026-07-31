// app/api/tokens/profile/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { notifyAdmin } from '@/lib/telegram/sendMessage'

const profileSchema = z.object({
	token: z.string().uuid(),
	full_name_confirmed: z.string().min(1, 'Укажите ФИО'),
	phone: z.string().min(5, 'Укажите телефон'),
	email: z.string().email('Некорректный email'),
	whatsapp_link: z.string().optional().nullable(),
	telegram_username: z.string().optional().nullable(),
	kaspi_phone: z.string().optional().nullable(),
	kaspi_display_name: z.string().optional().nullable(),
	kaspi_is_own: z.boolean().optional(),
	kaspi_owner_relation: z.string().optional().nullable(),
})

export async function POST(request: NextRequest) {
	const parsed = profileSchema.safeParse(await request.json())
	if (!parsed.success) {
		return NextResponse.json(
			{ error: parsed.error.issues.map(i => i.message).join(', ') },
			{ status: 400 },
		)
	}

	const { token, ...fields } = parsed.data
	const supabase = getSupabaseAdmin()

	const { data: member, error: findError } = await supabase
		.from('team_members')
		.select('id, status, kaspi_enabled')
		.eq('secure_token', token)
		.maybeSingle()

	if (findError || !member) {
		return NextResponse.json({ error: 'invalid_token' }, { status: 404 })
	}
	if (member.status === 'blocked') {
		return NextResponse.json({ error: 'blocked' }, { status: 403 })
	}

	const updatePayload: Record<string, unknown> = {
		full_name_confirmed: fields.full_name_confirmed,
		phone: fields.phone,
		email: fields.email,
		whatsapp_link: fields.whatsapp_link || null,
		telegram_username: fields.telegram_username || null,
		profile_completed_at: new Date().toISOString(),
		status: 'confirmed',
	}

	if (member.kaspi_enabled) {
		const isOwn = fields.kaspi_is_own ?? true
		updatePayload.kaspi_phone = fields.kaspi_phone || null
		updatePayload.kaspi_display_name = fields.kaspi_display_name || null
		updatePayload.kaspi_is_own = isOwn
		updatePayload.kaspi_owner_relation = isOwn
			? null
			: fields.kaspi_owner_relation || null
	}

	const { error: updateError } = await supabase
		.from('team_members')
		.update(updatePayload)
		.eq('id', member.id)

	if (updateError) {
		return NextResponse.json({ error: updateError.message }, { status: 500 })
	}

	// День 13: уведомление админу — используем full_name_confirmed (то, что
	// участник сам вписал и подтвердил), а не исходное черновое full_name.
	void notifyAdmin('profile_completed', fields.full_name_confirmed)

	return NextResponse.json({ success: true })
}
