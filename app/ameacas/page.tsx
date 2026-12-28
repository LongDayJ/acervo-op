import { getAmeacas } from '@/lib/data'
import { AmeacasClient, type EstadoInicialAmeacas } from '@/components/ameacas-client'

export const metadata = { title: 'Ameaças' }

export const dynamic = 'force-dynamic'

type Busca = Record<string, string | string[] | undefined>
const um = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v)

export default async function AmeacasPage({ searchParams }: { searchParams: Promise<Busca> }) {
  const q = await searchParams
  const inicial: EstadoInicialAmeacas = {
    ameaca: um(q.ameaca) ?? null,
    busca: um(q.q) ?? '',
    categoria: um(q.categoria) ?? 'todas',
    elementos: (um(q.elementos) ?? '').split(',').filter(Boolean),
    tamanhos: (um(q.tamanhos) ?? '').split(',').filter(Boolean),
    tipos: (um(q.tipos) ?? '').split(',').filter(Boolean),
    vdMin: um(q.vdmin) ?? '',
    vdMax: um(q.vdmax) ?? '',
    comArte: um(q.arte) === '1',
    ordem: um(q.ordem) ?? 'vd-asc',
  }
  try {
    const ameacas = await getAmeacas()
    return (
      <main>
        <AmeacasClient ameacas={ameacas} inicial={inicial} />
      </main>
    )
  } catch {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-3 text-center px-4">
        <p className="text-sm font-medium text-foreground">Ameaças indisponível</p>
        <p className="text-xs text-muted-foreground">API não está respondendo. Inicie o servidor em localhost:3001.</p>
      </div>
    )
  }
}
