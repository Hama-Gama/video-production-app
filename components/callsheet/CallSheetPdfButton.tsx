// components/callsheet/CallSheetPdfButton.tsx
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface CallSheetPdfButtonProps {
	eventId: string
	token?: string
}

export function CallSheetPdfButton({
	eventId,
	token,
}: CallSheetPdfButtonProps) {
	const href = token
		? `/api/callsheets/${eventId}/pdf?token=${encodeURIComponent(token)}`
		: `/api/callsheets/${eventId}/pdf`

	const handleDownload = () => {
		window.open(href, '_blank', 'noopener,noreferrer')
	}

	return (
		<Button variant='outline' className='w-full' onClick={handleDownload}>
			<Download className='mr-2 h-4 w-4' />
			Скачать PDF
		</Button>
	)
}