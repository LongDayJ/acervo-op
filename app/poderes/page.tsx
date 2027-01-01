import { getPoderes, getTipos, getElementos } from '@/lib/data'
import { PoderesClient } from '@/components/poderes-client'
import { PaginaIndisponivel } from '@/components/pagina-indisponivel'
import { achatarParams } from '@/lib/catalogo-url'

export const metadata = { title: 'Poderes' }
export const dynamic = 'force-dynamic'

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function PoderesPage({ searchParams }: Props) {
  const inicial = achatarParams(await searchParams)

  try {
    const [poderes, elementos] = await Promise.all([getPoderes(), getElementos()])
    const tipos = getTipos(poderes)

    return (
      <main>
        <PoderesClient poderes={poderes} tipos={tipos} elementos={elementos} inicial={inicial} />
      </main>
    )
  } catch {
    return <PaginaIndisponivel titulo="Poderes" />
  }
}
