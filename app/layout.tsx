// app/layout.tsx
import { Providers } from '@/components/providers'
import { Toaster } from '@/components/ui/sonner'
import { DarkModeToggle } from '@/components/shared/DarkModeToggle'
import { OfflineIndicator } from '@/components/shared/OfflineIndicator'

export default function RootLayout({
	children,
}: {
	children: React.ReactNode
}) {
	return (
		// suppressHydrationWarning обязателен для next-themes: класс .dark/''
		// на <html> проставляется уже на клиенте после гидратации, сервер не
		// знает выбранную тему заранее — без этого React ругается на mismatch.
		<html lang='ru' suppressHydrationWarning>
			<body>
				<Providers>
					{/* Полоса-шелл поверх всего приложения. В дереве проекта нет
					    отдельного Header/Nav — оборачивать все страницы в полноценный
					    layout-шелл сейчас вне скоупа Дня 14, это временное решение
					    "не потерять" оба компонента до появления настоящей навигации. */}
					<div className='sticky top-0 z-40 flex items-center justify-between gap-3 border-b bg-background/95 px-4 py-2 backdrop-blur supports-[backdrop-filter]:bg-background/80'>
						<OfflineIndicator className='border-none bg-transparent px-0 py-0' />
						<div className='ml-auto'>
							<DarkModeToggle />
						</div>
					</div>
					{children}
				</Providers>
				<Toaster />
			</body>
		</html>
	)
}
