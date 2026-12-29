import { redirect } from 'next/navigation'
import { getArmas, getItens, getModificacoes, getProtecoes } from '@/lib/data'
import { EquipamentosClient, type EstadoInicialEquipamentos, type PaginaEquipamentos } from '@/components/equipamentos-client'

export type Busca = Record<string, string | string[] | undefined>
const um = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v)
const lista = (v: string | string[] | undefined): string[] => (um(v) ?? '').split(',').filter(Boolean)

const TITULO: Record<PaginaEquipamentos, string> = {
  armas: 'Armas',
  equipamentos: 'Equipamentos',
  modificacoes: 'Modificações e Maldições',
}

/** Links antigos, de quando tudo ficava em /equipamentos (?aba=armas, ?item=a12...). */
function redirecionarAntigo(q: Busca) {
  const aba = um(q.aba)
  const destino =
    aba === 'armas' || (!aba && /^a\d+$/.test(um(q.item) ?? '')) ? '/armas'
    : aba === 'modificacoes' || aba === 'maldicoes' ? '/modificacoes'
    : null
  if (!destino) return
  const p = new URLSearchParams()
  for (const [chave, valor] of Object.entries(q)) {
    const v = um(valor)
    if (v && !(chave === 'aba' && v === 'armas')) p.set(chave, v)
  }
  const qs = p.toString()
  redirect(qs ? `${destino}?${qs}` : destino)
}

async function carregar(pagina: PaginaEquipamentos) {
  if (pagina === 'armas') return { armas: await getArmas() }
  if (pagina === 'modificacoes') return { modificacoes: await getModificacoes() }
  const [itens, protecoes] = await Promise.all([getItens(), getProtecoes().catch(() => [])])
  return { itens, protecoes }
}

export async function EquipamentosPagina({ pagina, searchParams }: { pagina: PaginaEquipamentos; searchParams: Promise<Busca> }) {
  const q = await searchParams
  if (pagina === 'equipamentos') redirecionarAntigo(q)
  const inicial: EstadoInicialEquipamentos = {
    aba: um(q.aba) ?? null,
    item: um(q.item) ?? null,
    busca: um(q.q) ?? '',
    categorias: lista(q.cat),
    grupos: lista(q.tipo),
    elementos: lista(q.elementos),
    naturezas: lista(q.natureza),
    caracteristicas: lista(q.car),
    espMin: um(q.espmin) ?? '',
    espMax: um(q.espmax) ?? '',
    ordem: um(q.ordem) ?? 'nome',
  }
  const dados = await carregar(pagina).catch(() => null)
  if (!dados) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-3 text-center px-4">
        <p className="text-sm font-medium text-foreground">{TITULO[pagina]}: página indisponível</p>
        <p className="text-xs text-muted-foreground">API não está respondendo. Inicie o servidor em localhost:3001.</p>
      </div>
    )
  }
  return (
    <main>
      <EquipamentosClient pagina={pagina} inicial={inicial} {...dados} />
    </main>
  )
}
