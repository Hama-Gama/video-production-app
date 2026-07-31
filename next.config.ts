import type { NextConfig } from 'next'
import withPWAInit from 'next-pwa'

// next-pwa генерирует public/sw.js и public/workbox-*.js при сборке (next build).
// В dev-режиме сервис-воркер отключён намеренно (disable: process.env.NODE_ENV === 'development') —
// иначе придётся вручную чистить Application → Service Workers в devtools при каждой правке.
const withPWA = withPWAInit({
	dest: 'public',
	disable: process.env.NODE_ENV === 'development',
	register: true,
	skipWaiting: true,
	// Не кэшируем сами API-ответы через Workbox runtimeCaching — это специально
	// оставлено на lib/offline/db.ts + useOfflineSync.ts (раздел 4.6 и раздел 5 п.13
	// PROJECT_SPEC: weather_snapshots и колл-шиты — прикладной, версионируемый кэш
	// в IndexedDB, а не "слепой" HTTP-кэш service worker'а с непредсказуемым TTL).
	// Workbox здесь отвечает только за статику (JS/CSS/шрифты/иконки) — оболочку
	// приложения, чтобы сама страница открывалась офлайн.
	runtimeCaching: [
		{
			// Навигации (сами HTML-страницы) — без этого убрано дефолтное поведение
			// next-pwa, а значит уже открытая ранее страница (например, колл-шит
			// или /scenes) не откроется повторно в офлайне: браузер покажет свой
			// "нет соединения" экран вместо последней отрисованной версии.
			// mode === 'navigate' — только переходы по адресной строке/ссылкам,
			// НЕ подхватывает fetch()-запросы к /api/* из клиентских хуков.
			urlPattern: ({ request }: { request: Request }) => request.mode === 'navigate',
			handler: 'NetworkFirst',
			options: {
				cacheName: 'pages',
				networkTimeoutSeconds: 3,
				expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 },
			},
		},
		{
			urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
			handler: 'CacheFirst',
			options: {
				cacheName: 'google-fonts',
				expiration: { maxEntries: 8, maxAgeSeconds: 60 * 60 * 24 * 365 },
			},
		},
		{
			// Статика Next.js (чанки, css) — без неё офлайн-открытие страницы вернёт белый экран.
			urlPattern: /\/_next\/static\/.*/i,
			handler: 'CacheFirst',
			options: {
				cacheName: 'next-static',
				expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 },
			},
		},
		{
			// Аватары из Supabase Storage (bucket "avatars", public read, раздел 4.9) —
			// CacheFirst с ревалидацией: битые картинки в офлайне — прямой риск,
			// отмеченный в разделе 8 плана Дня 14.
			urlPattern: /\/storage\/v1\/object\/public\/avatars\/.*/i,
			handler: 'StaleWhileRevalidate',
			options: {
				cacheName: 'supabase-avatars',
				expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 14 },
			},
		},
	],
	// Явно НЕ кэшируем через Workbox: /api/weather, /api/callsheets/*, /api/team/*,
	// /callsheet/*, /invite/* — это данные с бизнес-логикой (актуальность, токены,
	// авторизация), их офлайн-версия управляется вручную из lib/offline/db.ts.
	buildExcludes: [/middleware-manifest\.json$/],
})

const nextConfig: NextConfig = {
	/* остальной config options — без изменений */
}

export default withPWA(nextConfig)
