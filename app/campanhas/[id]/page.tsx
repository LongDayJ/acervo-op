import { notFound, redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import { getCampanhaById, getCombates, getCondicoes, getFichas, getFichasDaCampanha } from '@/lib/data'
import { resumoDoGrupo } from '@/actions/campanhas'
import CampanhaView from '@/components/campanhas/CampanhaView'

export const metadata = { title: 'Campanha' }

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ id: string }>
}

export default async function CampanhaPage({ params }: Props) {
  const { id } = await params
  const campanhaId = parseInt(id, 10)
  if (isNaN(campanhaId)) notFound()

  const session = await getSession()
  if (!session) redirect(`/login?redirect=/campanhas/${campanhaId}`)

  // 404 da API (campanha inexistente ou usuario fora dela) vira notFound.
  const campanha = await getCampanhaById(campanhaId).catch(() => null)
  if (!campanha) notFound()

  const [fichas, resumo, minhasFichas, combates, condicoes] = await Promise.all([
    getFichasDaCampanha(campanhaId).catch(() => []),
    // A API recusa o resumo a quem não é o mestre.
    campanha.papel === 'mestre' ? resumoDoGrupo(campanhaId).then((r) => (r.ok ? r.data : [])) : [],
    getFichas().catch(() => []),
    getCombates(campanhaId).catch(() => []),
    getCondicoes().catch(() => []),
  ])

  return (
    <CampanhaView campanha={campanha} fichas={fichas} resumo={resumo} minhasFichas={minhasFichas} combates={combates} condicoes={condicoes} ehAdmin={session.isAdmin} userId={session.id} />
  )
}
