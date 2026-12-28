import { getOrigens } from '@/lib/data'
import { OrigensClient } from '@/components/origens-client'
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
    return <ApiOfflinePage section="Origens" />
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
