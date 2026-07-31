import { randomUUID } from 'crypto'

/**
 * Генерирует криптографически стойкий UUID v4 для secure_token.
 */
export function generateSecureToken(): string {
	return randomUUID()
}
