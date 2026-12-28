import { getArmas, getItens, getModificacoes, getProtecoes } from '@/lib/data'
import { EquipamentosClient, type EstadoInicialEquipamentos } from '@/components/equipamentos-client'

export const metadata = { title: 'Equipamentos' }

export const dynamic = 'force-dynamic'

type Busca = Record<string, string | string[] | undefined>
const um = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v)
const lista = (v: string | string[] | undefined): string[] => (um(v) ?? '').split(',').filter(Boolean)

export default async function EquipamentosPage({ searchParams }: { searchParams: Promise<Busca> }) {
  const q = await searchParams
  const inicial: EstadoInicialEquipamentos = {
    aba: um(q.aba) ?? 'geral',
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
  try {
    const [armas, itens, protecoes, modificacoes] = await Promise.all([
      getArmas(),
      getItens().catch(() => []),
      getProtecoes().catch(() => []),
      getModificacoes().catch(() => []),
    ])
    return (
      <main>
        <EquipamentosClient armas={armas} itens={itens} protecoes={protecoes} modificacoes={modificacoes} inicial={inicial} />
      </main>
    )
  } catch {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-3 text-center px-4">
        <p className="text-sm font-medium text-foreground">Equipamentos indisponível</p>
        <p className="text-xs text-muted-foreground">API não está respondendo. Inicie o servidor em localhost:3001.</p>
      </div>
    )
  }
}
