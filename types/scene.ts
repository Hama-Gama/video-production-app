// src/types/scene.ts

export type Language = 'RU' | 'KZ' | 'EN' | 'KR'

export interface Scene {
	id: string
	code: string
	location_note: string | null
	order_index: number
}

export interface SceneLanguageVersion {
	id: string
	scene_id: string
	language: Language
	text_content: string | null
	partner_id: string | null
}

// Минимальный набор полей партнёра для отображения в матрице —
// не тянем весь team_members (в т.ч. Kaspi-данные тут не нужны).
export interface ScenePartner {
	id: string
	full_name: string
	full_name_confirmed: string | null
	avatar_url: string | null
}

export interface SceneLanguageVersionWithPartner extends SceneLanguageVersion {
	partner: ScenePartner | null
}

export interface SceneWithVersions extends Scene {
	versions: SceneLanguageVersionWithPartner[]
}

export const LANGUAGES: Language[] = ['RU', 'KZ', 'EN', 'KR']
