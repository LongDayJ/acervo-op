import { getClasses, getTrilhas, getPoderes } from '@/lib/data'
import { TrilhasClient } from '@/components/trilhas-client'
import { achatarParams } from '@/lib/catalogo-url'
import type { Poder } from '@/lib/types'

export const metadata = { title: 'Trilhas' }

export const dynamic = 'force-dynamic'

export default async function TrilhasPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const inicial = achatarParams(await searchParams)
  try {
    const [classes, trilhas] = await Promise.all([getClasses(), getTrilhas()])
    let poderes: Poder[] = []
    try { poderes = await getPoderes() } catch { /* API pode não ter o endpoint ainda */ }
    return (
      <main>
        <TrilhasClient classes={classes} trilhas={trilhas} poderes={poderes} inicial={inicial} />
      </main>
    )
  } catch {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-3 text-center px-4">
        <p className="text-sm font-medium text-foreground">Trilhas indisponível</p>
        <p className="text-xs text-muted-foreground">API não está respondendo. Inicie o servidor em localhost:3001.</p>
      </div>
    )
  }
}
