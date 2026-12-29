import { redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import { getCampanhas, getOrigens, getPoderes, getRituais, getTrilhas } from '@/lib/data'
import CriacaoGuiada from '@/components/ficha/criacao/CriacaoGuiada'

export const dynamic = 'force-dynamic'

interface Props {
  searchParams: Promise<{ campanha?: string }>
}

export default async function NovaFichaPage({ searchParams }: Props) {
  const { campanha } = await searchParams
  const campanhaId = campanha && /^\d{1,9}$/.test(campanha) ? Number(campanha) : null

  const session = await getSession()
  if (!session) redirect(`/login?redirect=${encodeURIComponent(campanhaId ? `/fichas/nova?campanha=${campanhaId}` : '/fichas/nova')}`)

  const [origens, trilhas, poderes, rituais, campanhas] = await Promise.all([
    getOrigens(),
    getTrilhas().catch(() => []),
    getPoderes().catch(() => []),
    getRituais().catch(() => []),
    campanhaId === null ? [] : getCampanhas().catch(() => []),
  ])
  const regras = campanhas.find((c) => c.id === campanhaId)?.regras
  const ordenadas = [...origens].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))

  // Só o que a criação usa: evita mandar ids, elemento e afins para o navegador.
  const trilhasResumo = trilhas.map((t) => ({
    slug: t.slug,
    nome: t.nome,
    descricao: t.descricao,
    classeSlug: t.classe.slug,
    fonte: { nome: t.fonte.nome, sigla: t.fonte.abreviacao ?? t.fonte.nome },
    habilidades: t.habilidades.map((h) => ({ progressao: h.progressao, nome: h.nome, descricao: h.descricao })),
  }))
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

  return <CriacaoGuiada usuarioId={session.id} origens={ordenadas} trilhas={trilhasResumo} poderes={poderesResumo} rituais={rituaisResumo} campanhaId={campanhaId} regraDaCampanha={regras ? regras.nexExperiencia : null} />
}
