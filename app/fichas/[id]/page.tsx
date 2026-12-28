import { notFound, redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import { getArmas, getCampanhas, getFichaById } from '@/lib/data'
import type { ArmaCatalogo } from '@/lib/types'
import FichaEditor from '@/components/ficha/FichaEditor'
import FichaReduzidaView from '@/components/ficha/FichaReduzidaView'

export const metadata = { title: 'Ficha' }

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

  if (ficha.visao === 'reduzida') return <FichaReduzidaView ficha={ficha} />

  const campanhas = await getCampanhas().catch(() => [])
  // Catálogo só para preencher "Novo ataque"; se falhar, o formulário segue manual.
  const armas = await getArmas().catch(() => [])
  const catalogoArmas: ArmaCatalogo[] = armas.map((a) => ({
    nome: a.nome,
    dano: a.danoUmaMao ?? a.danoDuasMaos ?? '',
    critico: a.criticoMargem >= 20 ? `x${a.criticoMulti}` : `${a.criticoMargem}/x${a.criticoMulti}`,
    alcance: a.alcance ?? '',
    tipo: a.tipoDano ?? '',
    espacos: a.espacos,
    // Luta no corpo a corpo, Pontaria à distância. Arma ágil soma Agilidade; corpo a corpo, arremesso
    // e arco composto/estilingue somam Força; demais armas de disparo e de fogo não somam atributo.
    pericia: a.tipoCombate === 'corpo_a_corpo' ? 'Luta' : 'Pontaria',
    atributoDano: a.agil
      ? ('agi' as const)
      : a.tipoCombate === 'corpo_a_corpo' || a.subtipo === 'arremesso' || ['arco-composto', 'estilingue'].includes(a.slug)
        ? ('for' as const)
        : undefined,
  }))

  return (
    <FichaEditor
      initialFicha={ficha}
      ehDono={ficha.ehDono}
      podeEditar={ficha.podeEditar}
      temAvatar={ficha.temAvatar}
      donoNome={ficha.donoNome}
      campanhas={campanhas}
      catalogoArmas={catalogoArmas}
    />
  )
}
