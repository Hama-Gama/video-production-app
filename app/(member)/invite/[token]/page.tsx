// app/(member)/invite/[token]/page.tsx
import { notFound, redirect } from 'next/navigation'
import {
	getMemberByToken,
	hasConfirmedIdentity,
} from '@/lib/tokens/getMemberByToken'
import { IdentityModal } from '@/components/team/IdentityModal'

export default async function InvitePage({
	params,
}: {
	params: Promise<{ token: string }>
}) {
	const { token } = await params
	const member = await getMemberByToken(token)

	if (!member) notFound()
	if (member.status === 'blocked') redirect(`/invite/${token}/blocked`)

	// Если личность уже подтверждена раньше — сразу на заполнение профиля,
	// не заставляем повторно проходить "Это вы?" при возврате по той же ссылке.
	if (await hasConfirmedIdentity(member.id)) {
		redirect(`/invite/${token}/profile`)
	}

	return (
		<div className='flex min-h-screen items-center justify-center bg-background px-4'>
			<IdentityModal
				token={token}
				member={{
					full_name: member.full_name,
					avatar_url: member.avatar_url,
					role: member.role,
				}}
			/>
		</div>
	)
}
