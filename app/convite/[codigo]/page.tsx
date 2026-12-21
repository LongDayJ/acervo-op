import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import ConviteConfirm from '@/components/campanhas/ConviteConfirm'
import { cardCls } from '@/components/ui-classes'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ codigo: string }>
}

// Mesmo formato aceito pela API (8 a 32 caracteres base64url).
const CODIGO_VALIDO = /^[A-Za-z0-9_-]{8,32}$/

export default async function ConvitePage({ params }: Props) {
  const { codigo } = await params

  const session = await getSession()
  if (!session) redirect(`/login?redirect=${encodeURIComponent(`/convite/${codigo}`)}`)

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      {CODIGO_VALIDO.test(codigo) ? (
        <ConviteConfirm codigo={codigo} />
      ) : (
        <div className={`${cardCls} space-y-3`}>
          <h1 className="text-xl font-bold text-foreground">Convite inválido</h1>
          <p className="text-sm text-muted-foreground">O link do convite está incorreto.</p>
          <Link href="/campanhas" className="text-sm text-primary hover:underline">
            Ir para as campanhas
          </Link>
        </div>
      )}
    </main>
  )
}
