// app/layout.tsx
import { Providers } from '@/components/providers'
import { Toaster } from '@/components/ui/sonner'

export default function RootLayout({
	children,
}: {
	children: React.ReactNode
}) {
	return (
		<html lang='ru'>
			<body>
				<Providers>{children}</Providers>
				<Toaster />
			</body>
		</html>
	)
}
