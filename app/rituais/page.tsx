import { getRituais, getCirculos, getElementosRituais } from '@/lib/data'
import { RituaisClient } from '@/components/rituais-client'
import { PaginaIndisponivel } from '@/components/pagina-indisponivel'
import { achatarParams } from '@/lib/catalogo-url'

export const metadata = { title: 'Rituais' }
export const dynamic = 'force-dynamic'

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function RituaisPage({ searchParams }: Props) {
  const inicial = achatarParams(await searchParams)

  try {
    const rituais = await getRituais()
    const circles = getCirculos(rituais)
    const elementos = getElementosRituais(rituais)

    return (
      <main>
        <RituaisClient rituais={rituais} circles={circles} elementos={elementos} inicial={inicial} />
      </main>
    )
  } catch {
    return <PaginaIndisponivel titulo="Rituais" />
  }
}
