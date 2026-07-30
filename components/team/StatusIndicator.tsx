// components/team/StatusIndicator.tsx
import { Badge } from '@/components/ui/badge'

const STATUS_MAP = {
	confirmed: {
		label: 'Подтверждён',
		dot: 'bg-emerald-500',
		className: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600',
	},
	pending: {
		label: 'Ссылка отправлена',
		dot: 'bg-amber-500',
		className: 'border-amber-500/30 bg-amber-500/10 text-amber-600',
	},
	blocked: {
		label: 'Доступ заблокирован',
		dot: 'bg-red-500',
		className: 'border-red-500/30 bg-red-500/10 text-red-600',
	},
} as const

interface StatusIndicatorProps {
	status: 'confirmed' | 'pending' | 'blocked'
}

export function StatusIndicator({ status }: StatusIndicatorProps) {
	const cfg = STATUS_MAP[status]
	return (
		<Badge variant='outline' className={`shrink-0 gap-1.5 ${cfg.className}`}>
			<span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
			{cfg.label}
		</Badge>
	)
}
