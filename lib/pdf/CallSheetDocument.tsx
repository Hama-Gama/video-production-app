// lib/pdf/CallSheetDocument.tsx
import {
	Document,
	Page,
	View,
	Text,
	StyleSheet,
	Font,
} from '@react-pdf/renderer'
import path from 'node:path'
import type { CalendarEventType } from '@/types/calendar'
import type { WeatherResponse, WeatherWarning } from '@/lib/weather'

// Кириллица: Helvetica/Times по умолчанию в react-pdf её не поддерживают.
// Шрифты должны лежать в public/fonts/ — регистрируем по локальному пути,
// без сетевого запроса в момент генерации PDF (см. примечание в чате).
Font.register({
	family: 'Roboto',
	fonts: [
		{ src: path.join(process.cwd(), 'public/fonts/Roboto-Regular.ttf') },
		{
			src: path.join(process.cwd(), 'public/fonts/Roboto-Bold.ttf'),
			fontWeight: 'bold',
		},
	],
})

export interface CallSheetPdfTeamMember {
	id: string
	full_name: string
	role: string
	phone: string | null
	whatsapp_link: string | null
}

export interface CallSheetPdfEvent {
	id: string
	title: string
	event_date: string // YYYY-MM-DD
	event_type: CalendarEventType
	language_label: string | null // уже резолвнутый label из таблицы languages, не код
	partner_full_name: string | null
	lat: number | null
	lon: number | null
	location_name: string | null
}

export interface CallSheetPdfData {
	event: CallSheetPdfEvent
	weather: WeatherResponse | null // null = снапшота вообще нет в кэше
	team: CallSheetPdfTeamMember[]
	generatedAt: string // ISO, для футера "сформировано ..."
}

const styles = StyleSheet.create({
	page: {
		fontFamily: 'Roboto',
		fontSize: 10,
		padding: 28,
		color: '#1a1a1a',
	},
	eyebrow: {
		fontSize: 9,
		color: '#666666',
		marginBottom: 2,
	},
	title: {
		fontSize: 18,
		fontWeight: 'bold',
		marginBottom: 2,
	},
	dateLine: {
		fontSize: 11,
		color: '#333333',
		marginBottom: 10,
	},
	metaRow: {
		flexDirection: 'row',
		gap: 12,
		marginBottom: 14,
	},
	metaChip: {
		fontSize: 9,
		backgroundColor: '#f0f0f0',
		paddingVertical: 3,
		paddingHorizontal: 8,
		borderRadius: 3,
	},
	section: {
		marginBottom: 14,
	},
	sectionTitle: {
		fontSize: 11,
		fontWeight: 'bold',
		marginBottom: 6,
		borderBottomWidth: 1,
		borderBottomColor: '#dddddd',
		paddingBottom: 3,
	},
	row: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		marginBottom: 3,
	},
	label: {
		color: '#666666',
	},
	warningDanger: {
		color: '#b91c1c',
		marginBottom: 2,
	},
	warningWarning: {
		color: '#b45309',
		marginBottom: 2,
	},
	warningInfo: {
		color: '#374151',
		marginBottom: 2,
	},
	teamRow: {
		flexDirection: 'row',
		borderBottomWidth: 0.5,
		borderBottomColor: '#eeeeee',
		paddingVertical: 4,
	},
	teamName: { width: '35%', fontWeight: 'bold' },
	teamRole: { width: '25%', color: '#444444' },
	teamPhone: { width: '25%' },
	teamWhatsapp: { width: '15%', color: '#666666' },
	footer: {
		position: 'absolute',
		bottom: 16,
		left: 28,
		right: 28,
		fontSize: 7,
		color: '#999999',
		textAlign: 'center',
	},
	unavailable: {
		color: '#999999',
		fontStyle: 'italic',
	},
})

function formatEventDate(dateStr: string): string {
	return new Date(`${dateStr}T00:00:00`).toLocaleDateString('ru-RU', {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
		weekday: 'long',
	})
}

function warningStyle(level: WeatherWarning['level']) {
	if (level === 'danger') return styles.warningDanger
	if (level === 'warning') return styles.warningWarning
	return styles.warningInfo
}

function WeatherSection({ weather }: { weather: WeatherResponse | null }) {
	if (!weather || !weather.forecastAvailable) {
		const message =
			weather && !weather.forecastAvailable
				? weather.message
				: 'Кэш прогноза для этого дня отсутствует.'
		return (
			<View style={styles.section}>
				<Text style={styles.sectionTitle}>Погода</Text>
				<Text style={styles.unavailable}>{message}</Text>
			</View>
		)
	}

	return (
		<View style={styles.section}>
			<Text style={styles.sectionTitle}>Погода (из кэша)</Text>
			<View style={styles.row}>
				<Text style={styles.label}>Температура</Text>
				<Text>
					{Math.round(weather.tempMinC)}° … {Math.round(weather.tempMaxC)}°C
				</Text>
			</View>
			<View style={styles.row}>
				<Text style={styles.label}>Ветер (порывы)</Text>
				<Text>
					{Math.round(weather.windSpeedMaxKmh)} км/ч
					{weather.windGustsMaxKmh != null
						? ` (до ${Math.round(weather.windGustsMaxKmh)})`
						: ''}
				</Text>
			</View>
			<View style={styles.row}>
				<Text style={styles.label}>Осадки</Text>
				<Text>{weather.precipitationSumMm} мм</Text>
			</View>
			{(weather.sunrise || weather.sunset) && (
				<View style={styles.row}>
					<Text style={styles.label}>Восход / закат</Text>
					<Text>
						{weather.sunrise
							? new Date(weather.sunrise).toLocaleTimeString('ru-RU', {
									hour: '2-digit',
									minute: '2-digit',
								})
							: '—'}{' '}
						/{' '}
						{weather.sunset
							? new Date(weather.sunset).toLocaleTimeString('ru-RU', {
									hour: '2-digit',
									minute: '2-digit',
								})
							: '—'}
					</Text>
				</View>
			)}
			{weather.warnings.length > 0 && (
				<View style={{ marginTop: 6 }}>
					{weather.warnings.map((w, i) => (
						<Text key={i} style={warningStyle(w.level)}>
							⚠ {w.message}
						</Text>
					))}
				</View>
			)}
		</View>
	)
}

export function CallSheetDocument({ data }: { data: CallSheetPdfData }) {
	const { event, weather, team, generatedAt } = data

	return (
		<Document>
			<Page size='A4' style={styles.page}>
				<Text style={styles.eyebrow}>Вызывной лист</Text>
				<Text style={styles.title}>{event.title}</Text>
				<Text style={styles.dateLine}>{formatEventDate(event.event_date)}</Text>

				<View style={styles.metaRow}>
					{event.language_label && (
						<Text style={styles.metaChip}>{event.language_label}</Text>
					)}
					{event.partner_full_name && (
						<Text style={styles.metaChip}>
							Партнёр: {event.partner_full_name}
						</Text>
					)}
				</View>

				<View style={styles.section}>
					<Text style={styles.sectionTitle}>Локация</Text>
					<Text>{event.location_name ?? 'Не указана'}</Text>
					{event.lat != null && event.lon != null && (
						<Text style={{ color: '#666666', marginTop: 2 }}>
							Координаты: {event.lat.toFixed(5)}, {event.lon.toFixed(5)}
						</Text>
					)}
				</View>

				<WeatherSection weather={weather} />

				<View style={styles.section}>
					<Text style={styles.sectionTitle}>
						Команда на площадке ({team.length})
					</Text>
					{team.length === 0 && (
						<Text style={styles.unavailable}>
							Подтверждённых участников пока нет.
						</Text>
					)}
					{team.map(member => (
						<View key={member.id} style={styles.teamRow}>
							<Text style={styles.teamName}>{member.full_name}</Text>
							<Text style={styles.teamRole}>{member.role}</Text>
							<Text style={styles.teamPhone}>
								{member.phone ?? 'нет телефона'}
							</Text>
							<Text style={styles.teamWhatsapp}>
								{member.whatsapp_link ? 'WhatsApp ✓' : ''}
							</Text>
						</View>
					))}
				</View>

				<Text style={styles.footer}>
					Сформировано{' '}
					{new Date(generatedAt).toLocaleString('ru-RU', {
						dateStyle: 'medium',
						timeStyle: 'short',
					})}{' '}
					· Showreel Production Hub
				</Text>
			</Page>
		</Document>
	)
}
