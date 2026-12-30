import { notFound, redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import { getArmas, getCampanhas, getCondicoes, getFichaById, getItens } from '@/lib/data'
import { armaParaFicha } from '@/lib/ficha-rules'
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
  const catalogoArmas = armas.map(armaParaFicha)
  // A ficha não guarda o elemento do item amaldiçoado: vem do acervo, pelo nome. Sem ele, o cabeçalho fica neutro.
  const itens = await getItens().catch(() => [])
  const elementosDosItens = Object.fromEntries(itens.flatMap((i) => (i.elemento ? [[i.nome.toLowerCase(), i.elemento]] : [])))
  // Texto das regras; sem ele as condições do combate aparecem só pelo nome.
  const condicoes = await getCondicoes().catch(() => [])

  return (
    <FichaEditor
      initialFicha={ficha}
      ehDono={ficha.ehDono}
      podeEditar={ficha.podeEditar}
      temAvatar={ficha.temAvatar}
      donoNome={ficha.donoNome}
      campanhas={campanhas}
      catalogoArmas={catalogoArmas}
      elementosDosItens={elementosDosItens}
      condicoes={condicoes}
    />
  )
}
