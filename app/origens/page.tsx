import { getOrigens } from '@/lib/data'
import { OrigensClient } from '@/components/origens-client'
import { PaginaIndisponivel } from '@/components/pagina-indisponivel'
import { achatarParams } from '@/lib/catalogo-url'

export const metadata = { title: 'Origens' }
export const dynamic = 'force-dynamic'

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function OrigensPage({ searchParams }: Props) {
  const inicial = achatarParams(await searchParams)

  try {
    const origens = await getOrigens()

    return (
      <main>
        <OrigensClient origens={origens} inicial={inicial} />
      </main>
    )
  } catch {
    return <PaginaIndisponivel titulo="Origens" />
  }
}
