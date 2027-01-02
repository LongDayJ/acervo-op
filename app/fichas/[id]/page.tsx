import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import { getArmas, getCampanhas, getCondicoes, getFichaDoLink, getItens } from '@/lib/data'
import { armaParaFicha } from '@/lib/ficha-rules'
import FichaEditor from '@/components/ficha/FichaEditor'
import FichaReduzidaView from '@/components/ficha/FichaReduzidaView'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ id: string }>
}

/** O nome na aba separa várias fichas abertas. Se a leitura falhar, quem avisa é a página. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const ficha = (await getSession()) ? await getFichaDoLink(id).catch(() => null) : null
  return { title: ficha?.nome || 'Ficha' }
}

export default async function FichaPage({ params }: Props) {
  const session = await getSession()
  const { id } = await params
  if (!session) redirect(`/login?redirect=${encodeURIComponent(`/fichas/${id}`)}`)

  // Tudo de uma vez: com o banco longe, cada espera em fila custa uma ida e volta inteira.
  const [ficha, campanhas, armas, itens, condicoes] = await Promise.all([
    getFichaDoLink(id),
    getCampanhas().catch(() => []),
    // Catálogo só para preencher "Novo ataque"; se falhar, o formulário segue manual.
    getArmas().catch(() => []),
    getItens().catch(() => []),
    // Texto das regras; sem ele as condições do combate aparecem só pelo nome.
    getCondicoes().catch(() => []),
  ])
  if (!ficha) notFound()
  if (id !== ficha.codigo) redirect(`/fichas/${ficha.codigo}`)

  if (ficha.visao === 'reduzida') return <FichaReduzidaView ficha={ficha} />

  const catalogoArmas = armas.map(armaParaFicha)
  // A ficha não guarda o elemento do item amaldiçoado: vem do acervo, pelo nome. Sem ele, o cabeçalho fica neutro.
  const elementosDosItens = Object.fromEntries(itens.flatMap((i) => (i.elemento ? [[i.nome.toLowerCase(), i.elemento]] : [])))

  return (
    <FichaEditor
      initialFicha={ficha}
      ehDono={ficha.ehDono}
      podeEditar={ficha.podeEditar}
      subidaLivre={ficha.subidaLivre}
      temAvatar={ficha.temAvatar}
      donoNome={ficha.donoNome}
      campanhas={campanhas}
      catalogoArmas={catalogoArmas}
      elementosDosItens={elementosDosItens}
      condicoes={condicoes}
    />
  )
}
