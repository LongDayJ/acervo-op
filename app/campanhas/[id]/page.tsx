import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import { getCampanhaDoLink, getCombates, getCondicoes, getFichas, getFichasDaCampanha } from '@/lib/data'
import { resumoDoGrupo } from '@/actions/campanhas'
import CampanhaView from '@/components/campanhas/CampanhaView'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ id: string }>
}

/** O nome na aba separa várias campanhas abertas. Se a leitura falhar, quem avisa é a página. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const campanha = (await getSession()) ? await getCampanhaDoLink(id).catch(() => null) : null
  return { title: campanha?.nome || 'Campanha' }
}

export default async function CampanhaPage({ params }: Props) {
  const { id } = await params

  const session = await getSession()
  if (!session) redirect(`/login?redirect=${encodeURIComponent(`/campanhas/${id}`)}`)

  const campanha = await getCampanhaDoLink(id)
  if (!campanha) notFound()
  if (id !== campanha.codigo) redirect(`/campanhas/${campanha.codigo}`)

  const [fichas, resumo, minhasFichas, combates, condicoes] = await Promise.all([
    getFichasDaCampanha(campanha.id).catch(() => []),
    // A API recusa o resumo a quem não é o mestre.
    campanha.papel === 'mestre' ? resumoDoGrupo(campanha.id).then((r) => (r.ok ? r.data : [])) : [],
    getFichas().catch(() => []),
    getCombates(campanha.id).catch(() => []),
    getCondicoes().catch(() => []),
  ])

  return (
    <CampanhaView campanha={campanha} fichas={fichas} resumo={resumo} minhasFichas={minhasFichas} combates={combates} condicoes={condicoes} ehAdmin={session.isAdmin} userId={session.id} />
  )
}
