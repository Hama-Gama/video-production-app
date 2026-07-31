// app/api/telegram/webhook/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { getMemberByToken } from '@/lib/tokens/getMemberByToken'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { sendTelegramMessage } from '@/lib/telegram/sendMessage'

// Принимает апдейты от Telegram (webhook). В рамках Дня 13 обрабатывает
// только /start <token> — deep link вида https://t.me/<bot>?start=<secure_token>,
// которым админ делится с участником отдельно от ссылки на колл-шит.
// Сохраняет telegram_chat_id в team_members — готовит поле для будущей
// адресной рассылки участнику (сама рассылка НЕ входит в День 13,
// уведомления пока идут только админу через notifyAdmin()).
//
// proxy.ts уже исключает /api/telegram из матчера (см. config.matcher) —
// это единственная защита публичного URL, поэтому здесь дополнительно
// сверяем секрет из setWebhook(..., secret_token=...).
export async function POST(request: NextRequest) {
	// Telegram ретраит апдейт, если ответ не 200 — поэтому всегда возвращаем
	// ok:true, ошибки только логируем.
	try {
		const secret = request.headers.get('x-telegram-bot-api-secret-token')
		if (secret !== process.env.TELEGRAM_WEBHOOK_SECRET) {
			return NextResponse.json({ ok: true })
		}

		const update = await request.json()
		const message = update?.message
		const text: string | undefined = message?.text
		const chatId: number | undefined = message?.chat?.id

		if (!text || !chatId || !text.startsWith('/start')) {
			return NextResponse.json({ ok: true })
		}

		const payload = text.replace('/start', '').trim()
		if (!payload) {
			await sendTelegramMessage(
				String(chatId),
				'Эта ссылка должна прийти от админа проекта — без параметра не сработает.',
			)
			return NextResponse.json({ ok: true })
		}

		const member = await getMemberByToken(payload)
		if (!member) {
			await sendTelegramMessage(
				String(chatId),
				'Ссылка недействительна. Обратитесь к админу за новой.',
			)
			return NextResponse.json({ ok: true })
		}
		if (member.status === 'blocked') {
			await sendTelegramMessage(
				String(chatId),
				'Доступ заблокирован. Обратитесь к админу.',
			)
			return NextResponse.json({ ok: true })
		}

		const supabase = getSupabaseAdmin()
		const { error } = await supabase
			.from('team_members')
			.update({ telegram_chat_id: String(chatId) })
			.eq('id', member.id)

		if (error) {
			console.error('[telegram webhook] не удалось сохранить chat_id:', error)
			return NextResponse.json({ ok: true })
		}

		await sendTelegramMessage(
			String(chatId),
			`Готово! Telegram привязан к профилю «${member.full_name}».`,
		)

		return NextResponse.json({ ok: true })
	} catch (err) {
		console.error('[telegram webhook] ошибка обработки апдейта:', err)
		return NextResponse.json({ ok: true })
	}
}
