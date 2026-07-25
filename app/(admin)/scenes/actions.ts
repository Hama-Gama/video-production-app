// src/app/(admin)/scenes/actions.ts
'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { LANGUAGES } from '@/types/scene'

// -----------------------------------------------------------------------
// Общий тип ответа: либо data, либо error — удобно разбирать на клиенте
// без try/catch вокруг каждого вызова экшена.
// -----------------------------------------------------------------------
type ActionResult<T> =
	| { data: T; error?: undefined }
	| { data?: undefined; error: string }

// -----------------------------------------------------------------------
// СЦЕНЫ
// -----------------------------------------------------------------------
const sceneSchema = z.object({
	code: z.string().min(1, 'Укажите номер/код сцены'),
	location_note: z.string().optional().nullable(),
	order_index: z.coerce.number().int().default(0),
})

export async function createScene(
	input: z.infer<typeof sceneSchema>,
): Promise<ActionResult<{ id: string }>> {
	const parsed = sceneSchema.safeParse(input)
	if (!parsed.success) {
		return { error: parsed.error.issues.map(i => i.message).join(', ') }
	}

	const supabase = await createClient()
	const { data, error } = await supabase
		.from('scenes')
		.insert(parsed.data)
		.select('id')
		.single()

	if (error) return { error: error.message }

	revalidatePath('/scenes')
	return { data }
}

export async function updateSceneOrder(
	sceneId: string,
	orderIndex: number,
): Promise<ActionResult<{ id: string }>> {
	const supabase = await createClient()
	const { data, error } = await supabase
		.from('scenes')
		.update({ order_index: orderIndex })
		.eq('id', sceneId)
		.select('id')
		.single()

	if (error) return { error: error.message }

	revalidatePath('/scenes')
	return { data }
}

export async function deleteScene(
	sceneId: string,
): Promise<ActionResult<{ success: true }>> {
	const supabase = await createClient()
	const { error } = await supabase.from('scenes').delete().eq('id', sceneId)

	if (error) return { error: error.message }

	revalidatePath('/scenes')
	return { data: { success: true } }
}

// -----------------------------------------------------------------------
// ЯЗЫКОВЫЕ ВЕРСИИ СЦЕНЫ
// -----------------------------------------------------------------------
const versionSchema = z.object({
	scene_id: z.string().uuid(),
	language: z.enum(LANGUAGES as [string, ...string[]]),
	text_content: z.string().optional().nullable(),
	partner_id: z.string().uuid().nullable().optional(),
})

// Upsert — потому что для пары (scene_id, language) на неё стоит
// unique-constraint в БД: одна и та же комбинация либо создаётся,
// либо обновляется, никогда не дублируется.
export async function upsertSceneVersion(
	input: z.infer<typeof versionSchema>,
): Promise<ActionResult<{ id: string }>> {
	const parsed = versionSchema.safeParse(input)
	if (!parsed.success) {
		return { error: parsed.error.issues.map(i => i.message).join(', ') }
	}

	const supabase = await createClient()
	const { data, error } = await supabase
		.from('scene_language_versions')
		.upsert(parsed.data, { onConflict: 'scene_id,language' })
		.select('id')
		.single()

	if (error) return { error: error.message }

	revalidatePath('/scenes')
	return { data }
}

// Отдельный узкий экшен под самый частый сценарий UI — просто "перетащить"
// партнёра на языковую версию, без переписывания текста сцены.
export async function assignPartner(
	sceneVersionId: string,
	partnerId: string | null,
): Promise<ActionResult<{ id: string }>> {
	const supabase = await createClient()
	const { data, error } = await supabase
		.from('scene_language_versions')
		.update({ partner_id: partnerId })
		.eq('id', sceneVersionId)
		.select('id')
		.single()

	if (error) return { error: error.message }

	revalidatePath('/scenes')
	return { data }
}
