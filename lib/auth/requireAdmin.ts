// lib/auth/requireAdmin.ts
import { createClient } from '@/lib/supabase/server'
import { getSupabaseAdmin } from '@/lib/supabase/admin'

export interface AdminUser {
	id: string
	email: string | null
	error?: undefined
}

export interface AdminAuthError {
	error: string
	status: number
}

// Обязательный guard для admin-only Route Handlers — proxy.ts не матчит /api/*
// (раздел 5, п.22). Контракт — объект с полем `error`, а НЕ NextResponse:
// зафиксировано по уже существующему app/api/callsheets/[eventId]/route.ts
// (`if (adminGuard.error) {...}`), а не придумано заново.
export async function requireAdmin(): Promise<AdminUser | AdminAuthError> {
	const supabase = await createClient()
	const {
		data: { user },
	} = await supabase.auth.getUser()

	if (!user) {
		return { error: 'unauthorized', status: 401 }
	}

	// admin_users проверяем через service_role: RLS на этой таблице завязана
	// на is_admin(), которая читает её же — сессионным клиентом до подтверждения
	// админства это иначе не проверить.
	const adminClient = getSupabaseAdmin()
	const { data: adminRecord } = await adminClient
		.from('admin_users')
		.select('user_id')
		.eq('user_id', user.id)
		.maybeSingle()

	if (!adminRecord) {
		return { error: 'forbidden', status: 403 }
	}

	return { id: user.id, email: user.email ?? null }
}
