import { EquipamentosPagina, type Busca } from '@/components/equipamentos-pagina'

export const metadata = { title: 'Modificações e Maldições' }

export const dynamic = 'force-dynamic'

export default function ModificacoesPage({ searchParams }: { searchParams: Promise<Busca> }) {
  return <EquipamentosPagina pagina="modificacoes" searchParams={searchParams} />
}
