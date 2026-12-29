import { EquipamentosPagina, type Busca } from '@/components/equipamentos-pagina'

export const metadata = { title: 'Armas' }

export const dynamic = 'force-dynamic'

export default function ArmasPage({ searchParams }: { searchParams: Promise<Busca> }) {
  return <EquipamentosPagina pagina="armas" searchParams={searchParams} />
}
