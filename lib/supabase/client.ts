// src/lib/supabase/client.ts
import { createBrowserClient } from '@supabase/ssr'

// Используется в 'use client' компонентах и хуках (useSceneMatrix и т.п.).
// Работает под сессией залогиненного через Supabase Auth админа —
// RLS-политика is_admin() проверяет именно эту сессию.
export function createClient() {
	return createBrowserClient(
		process.env.NEXT_PUBLIC_SUPABASE_URL!,
		process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
	)
}
