import { getRituais, getCirculos, getElementosRituais } from '@/lib/data'
import { RituaisClient } from '@/components/rituais-client'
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
    return <ApiOfflinePage section="Rituais" />
  }
}

function ApiOfflinePage({ section }: { section: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-[60vh] gap-3 text-center px-4">
      <p className="text-sm font-medium text-foreground">{section} indisponível</p>
      <p className="text-xs text-muted-foreground">API não está respondendo. Inicie o servidor em localhost:3001.</p>
    </div>
  )
}
