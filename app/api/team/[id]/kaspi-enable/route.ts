// app/api/team/[id]/kaspi-enable/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { notifyAdmin } from '@/lib/telegram/sendMessage'

const bodySchema = z.object({
	enabled: z.boolean(),
})

export async function PATCH(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const admin = await requireAdmin()
	if (admin.error) {
		return NextResponse.json({ error: admin.error }, { status: admin.status })
	}

	const { id } = await params
	const parsed = bodySchema.safeParse(await request.json())
	if (!parsed.success) {
		return NextResponse.json({ error: 'Invalid body' }, { status: 400 })
	}

	const supabase = getSupabaseAdmin()
	const { data: member, error } = await supabase
		.from('team_members')
		.update({ kaspi_enabled: parsed.data.enabled })
		.eq('id', id)
		.select('id, kaspi_enabled, full_name, telegram_chat_id')
		.maybeSingle()

	if (error || !member) {
		return NextResponse.json({ error: 'internal_error' }, { status: 500 })
	}

	// День 13: уведомляем админа, что участнику открыт блок Kaspi — это
	// подтверждение для самого админа, что тумблер сработал, плюс сигнал
	// "можно сказать человеку зайти по ссылке ещё раз и заполнить реквизиты".
	// Уведомление участнику (через member.telegram_chat_id) сознательно НЕ
	// делаем в рамках Дня 13 — участник узнаёт об этом сам, зайдя по ссылке.
	if (parsed.data.enabled) {
		void notifyAdmin('kaspi_enabled', member.full_name)
	}

	return NextResponse.json({
		success: true,
		kaspiEnabled: member.kaspi_enabled,
	})
}
