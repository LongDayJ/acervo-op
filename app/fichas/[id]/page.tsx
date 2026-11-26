import { notFound, redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import { getFichaById } from '@/lib/data'
import FichaEditor from '@/components/ficha/FichaEditor'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ id: string }>
}

export default async function FichaPage({ params }: Props) {
  const session = await getSession()
  if (!session) redirect('/login')

  const { id } = await params
  const fichaId = parseInt(id, 10)
  if (isNaN(fichaId)) notFound()

  const ficha = await getFichaById(fichaId).catch(() => null)
  if (!ficha) notFound()

  return <FichaEditor initialFicha={ficha} />
}
