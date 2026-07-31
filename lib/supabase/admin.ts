// lib/supabase/admin.ts
import { createClient } from '@supabase/supabase-js'

// Единый service_role-клиент — обходит RLS. Используется в процедурной
// логике: revoke/reset/verify/team-list/callsheets (см. PROJECT_SPEC,
// раздел 5, п.17 и п.21). НЕ импортировать в клиентские компоненты —
// service_role ключ никогда не должен попасть в браузер.
let cachedClient: ReturnType<typeof createClient> | null = null

export function getSupabaseAdmin() {
	if (cachedClient) return cachedClient

	const url = process.env.NEXT_PUBLIC_SUPABASE_URL
	const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

	if (!url || !serviceKey) {
		throw new Error(
			'Отсутствуют NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY в .env.local',
		)
	}

	cachedClient = createClient(url, serviceKey, {
		auth: { autoRefreshToken: false, persistSession: false },
	})

	return cachedClient
}
