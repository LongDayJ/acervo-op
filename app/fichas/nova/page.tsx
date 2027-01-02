import { notFound, redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import { getCampanhaDoLink, getOrigens, getPoderes, getRituais, getTrilhas } from '@/lib/data'
import { resumirTrilha } from '@/lib/criacao'
import CriacaoGuiada from '@/components/ficha/criacao/CriacaoGuiada'

export const dynamic = 'force-dynamic'

interface Props {
  searchParams: Promise<{ campanha?: string }>
}

export default async function NovaFichaPage({ searchParams }: Props) {
  const { campanha: trecho } = await searchParams

  const session = await getSession()
  if (!session) redirect(`/login?redirect=${encodeURIComponent(trecho ? `/fichas/nova?campanha=${encodeURIComponent(trecho)}` : '/fichas/nova')}`)

  const [origens, trilhas, poderes, rituais, campanha] = await Promise.all([
    getOrigens(),
    getTrilhas().catch(() => []),
    getPoderes().catch(() => []),
    getRituais().catch(() => []),
    trecho ? getCampanhaDoLink(trecho) : null,
  ])
  // Sem acesso à campanha pedida, parar: seguir criaria uma ficha avulsa sem avisar.
  if (trecho && !campanha) notFound()
  const ordenadas = [...origens].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))

  // Só o que a criação usa: evita mandar ids, elemento e afins para o navegador.
  const trilhasResumo = trilhas.map(resumirTrilha)
  const poderesResumo = poderes.map((p) => ({ slug: p.slug, nome: p.nome, tipo: p.tipo, requisitos: p.requisitos, descricao: p.descricao }))

  const rituaisResumo = rituais.map((r) => ({
    slug: r.slug,
    nome: r.nome,
    circulo: Number(r.circulo),
    elementos: r.elementos ?? [],
    execucao: r.execucao ?? null,
    alcance: r.alcance ?? null,
    area: r.area ?? null,
    alvo: r.alvo ?? null,
    efeito: r.efeito ?? null,
    duracao: r.duracao ?? null,
    resistencia: r.resistencia ?? null,
    descricao: r.descricao,
    fonte: r.fonte?.abreviacao ?? r.fonte?.nome ?? null,
    modificacoes: r.modificacoes ?? [],
  }))

  return <CriacaoGuiada usuarioId={session.id} origens={ordenadas} trilhas={trilhasResumo} poderes={poderesResumo} rituais={rituaisResumo} campanha={campanha && { id: campanha.id, codigo: campanha.codigo }} regraDaCampanha={campanha?.regras?.nexExperiencia ?? null} />
}
