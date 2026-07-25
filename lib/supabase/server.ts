// src/lib/supabase/server.ts
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

// ВАЖНО: это НЕ service_role клиент. Он работает от имени залогиненного
// пользователя (сессия берётся из cookies), поэтому RLS-политики (is_admin())
// применяются как обычно. Для обхода RLS (токен-верификация, погодный кэш)
// используется отдельный service_role клиент — см. app/api/weather/route.ts.
export async function createClient() {
	const cookieStore = await cookies()

	return createServerClient(
		process.env.NEXT_PUBLIC_SUPABASE_URL!,
		process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
		{
			cookies: {
				getAll() {
					return cookieStore.getAll()
				},
				setAll(cookiesToSet) {
					try {
						cookiesToSet.forEach(({ name, value, options }) =>
							cookieStore.set(name, value, options),
						)
					} catch {
						// Вызов из Server Component (не Server Action/Route Handler) —
						// set() там недоступен. Не критично: сессию продлит middleware.
					}
				},
			},
		},
	)
}
