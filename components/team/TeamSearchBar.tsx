// components/team/TeamSearchBar.tsx
'use client'

import { Search, X } from 'lucide-react'
import { Input } from '@/components/ui/input'

interface TeamSearchBarProps {
	value: string
	onChange: (value: string) => void
}

// Фильтрация на клиенте по уже загруженному кэшу React Query — без похода
// на бэкенд (раздел 9 спеки, "Открытые вопросы" — решено именно так).
export function TeamSearchBar({ value, onChange }: TeamSearchBarProps) {
	return (
		<div className='relative'>
			<Search className='pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
			<Input
				value={value}
				onChange={e => onChange(e.target.value)}
				placeholder='Поиск по имени или роли...'
				className='pl-8 pr-8'
			/>
			{value && (
				<button
					type='button'
					onClick={() => onChange('')}
					className='absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground'
				>
					<X className='h-4 w-4' />
				</button>
			)}
		</div>
	)
}
