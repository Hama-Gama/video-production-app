// lib/telegram/sendMessage.ts
import type { TelegramSendMessageResult } from './types'

const TELEGRAM_API_BASE = 'https://api.telegram.org'

// Низкоуровневая обёртка — отправляет текст в произвольный chat_id.
// Используется и для админа (алерты), и потенциально для участника
// (member.telegram_chat_id уже есть в схеме team_members, п.11 раздела 5),
// хотя в рамках Дня 13 участнику ничего не шлём — только админу.
//
// Намеренно НЕ бросает исключение при сбое Telegram: вызывающие роуты
// (verify/kaspi-enable/profile) не должны падать 500-й из-за того, что
// уведомление не доставилось — это побочный эффект, а не основная логика.
export async function sendTelegramMessage(
	chatId: string,
	text: string,
): Promise<TelegramSendMessageResult> {
	const token = process.env.TELEGRAM_BOT_TOKEN

	if (!token) {
		console.error('[telegram] TELEGRAM_BOT_TOKEN не задан в .env.local')
		return { ok: false, description: 'missing_bot_token' }
	}

	try {
		const res = await fetch(`${TELEGRAM_API_BASE}/bot${token}/sendMessage`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				chat_id: chatId,
				text,
				parse_mode: 'HTML',
			}),
		})

		const json = await res.json()

		if (!json.ok) {
			console.error('[telegram] sendMessage failed:', json.description)
			return { ok: false, description: json.description }
		}

		return { ok: true }
	} catch (err) {
		console.error('[telegram] сетевая ошибка при отправке:', err)
		return { ok: false, description: 'network_error' }
	}
}

// Уведомление админу — резолвит chat_id из env (см. обсуждение ниже),
// оборачивает три триггера Дня 13 в готовые, единообразно оформленные
// сообщения, чтобы route.ts просто вызывали notifyAdmin(...), не собирая
// текст сообщения каждый раз заново.
export async function notifyAdmin(
	event:
		| 'identity_confirmed'
		| 'identity_denied'
		| 'kaspi_enabled'
		| 'profile_completed',
	memberName: string,
): Promise<TelegramSendMessageResult> {
	const adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID

	if (!adminChatId) {
		console.error('[telegram] TELEGRAM_ADMIN_CHAT_ID не задан в .env.local')
		return { ok: false, description: 'missing_admin_chat_id' }
	}

	const messages: Record<typeof event, string> = {
		identity_confirmed: `✅ <b>${memberName}</b> подтвердил(а): "Да, это я"`,
		identity_denied: `🔴 <b>${memberName}</b>: "Нет, не я" — доступ заблокирован, токен отозван`,
		kaspi_enabled: `💳 Участнику <b>${memberName}</b> открыт блок Kaspi`,
		profile_completed: `📋 <b>${memberName}</b> заполнил(а) и сохранил(а) профиль`,
	}

	return sendTelegramMessage(adminChatId, messages[event])
}
