import { getClasses, getTrilhas, getPoderes } from '@/lib/data'
import { PaginaIndisponivel } from '@/components/pagina-indisponivel'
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
    return <PaginaIndisponivel titulo="Trilhas" />
  }
}
