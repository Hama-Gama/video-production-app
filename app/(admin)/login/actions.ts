// src/app/(admin)/login/actions.ts
'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

const loginSchema = z.object({
	email: z.string().email('Некорректный email'),
	password: z.string().min(6, 'Минимум 6 символов'),
	redirectTo: z.string().optional(),
})

export async function signIn(
	_prevState: { error?: string } | undefined,
	formData: FormData,
): Promise<{ error?: string } | never> {
	const parsed = loginSchema.safeParse({
		email: formData.get('email'),
		password: formData.get('password'),
		redirectTo: formData.get('redirectTo') ?? undefined,
	})

	if (!parsed.success) {
		return { error: parsed.error.issues[0]?.message ?? 'Ошибка валидации' }
	}

	const supabase = await createClient()
	const { data, error } = await supabase.auth.signInWithPassword({
		email: parsed.data.email,
		password: parsed.data.password,
	})

	if (error) {
		return { error: 'Неверный email или пароль' }
	}

	// Логин прошёл, но человек может не быть в admin_users — тогда доступа
	// к самим данным всё равно не будет (RLS is_admin() отсечёт), но пускать
	// его дальше без явной проверки не стоит: сразу разлогиниваем и говорим честно.
	const { data: adminRow } = await supabase
		.from('admin_users')
		.select('user_id')
		.eq('user_id', data.user.id)
		.maybeSingle()

	if (!adminRow) {
		await supabase.auth.signOut()
		return { error: 'Этот аккаунт не привязан как администратор проекта' }
	}

	redirect(parsed.data.redirectTo || '/scenes')
}

export async function signOut() {
	const supabase = await createClient()
	await supabase.auth.signOut()
	redirect('/login')
}
