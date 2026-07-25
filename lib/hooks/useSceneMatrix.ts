// src/hooks/useSceneMatrix.ts
'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import type {
	Scene,
	SceneLanguageVersionWithPartner,
	SceneWithVersions,
} from '@/types/scene'

const QUERY_KEY = ['scene-matrix'] as const

async function fetchSceneMatrix(): Promise<SceneWithVersions[]> {
	const supabase = createClient()

	const { data: scenes, error: scenesError } = await supabase
		.from('scenes')
		.select('*')
		.order('order_index', { ascending: true })

	if (scenesError) throw new Error(scenesError.message)

	// Embed через FK partner_id -> team_members.id: одним запросом тянем
	// все версии сразу с данными партнёра, без N+1.
	const { data: versions, error: versionsError } = await supabase
		.from('scene_language_versions')
		.select(
			'*, partner:team_members(id, full_name, full_name_confirmed, avatar_url)',
		)

	if (versionsError) throw new Error(versionsError.message)

	const versionsBySceneId = new Map<string, SceneLanguageVersionWithPartner[]>()
	for (const version of (versions ?? []) as SceneLanguageVersionWithPartner[]) {
		const list = versionsBySceneId.get(version.scene_id) ?? []
		list.push(version)
		versionsBySceneId.set(version.scene_id, list)
	}

	return ((scenes ?? []) as Scene[]).map(scene => ({
		...scene,
		versions: versionsBySceneId.get(scene.id) ?? [],
	}))
}

export function useSceneMatrix() {
	return useQuery({
		queryKey: QUERY_KEY,
		queryFn: fetchSceneMatrix,
		staleTime: 60 * 1000,
	})
}

// Дёргать после успешного Server Action (createScene/upsertSceneVersion/...),
// чтобы UI обновился сразу, не дожидаясь refetch по staleTime.
export function useInvalidateSceneMatrix() {
	const queryClient = useQueryClient()
	return () => queryClient.invalidateQueries({ queryKey: QUERY_KEY })
}
