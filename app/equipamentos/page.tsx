import { EquipamentosPagina, type Busca } from '@/components/equipamentos-pagina'

export const metadata = { title: 'Equipamentos' }

export const dynamic = 'force-dynamic'

export default function EquipamentosPage({ searchParams }: { searchParams: Promise<Busca> }) {
  return <EquipamentosPagina pagina="equipamentos" searchParams={searchParams} />
}
