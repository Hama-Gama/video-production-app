// lib/telegram/types.ts

// Единый список триггеров Дня 13 (раздел 8 спеки) — держим как union,
// а не разбрасываем строки по каждому route.ts, чтобы при добавлении
// нового триггера в будущем компилятор подсветил все места использования.
export type TelegramTriggerType =
	| 'identity_confirmed' // "Да, это я"
	| 'identity_denied' // "Нет, не я" — красный алерт
	| 'kaspi_enabled' // админ включил Kaspi участнику
	| 'profile_completed' // участник заполнил и сохранил профиль

export interface TelegramNotifyPayload {
	type: TelegramTriggerType
	memberId: string
	memberName: string
}

// Минимальный срез ответа Telegram Bot API, который нам реально нужен —
// не тянем весь официальный тип, чтобы не тащить лишнюю зависимость.
export interface TelegramSendMessageResult {
	ok: boolean
	description?: string // причина отказа, если ok === false
}
