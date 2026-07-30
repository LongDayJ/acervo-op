import { getArmas } from '@/lib/data'
import { ArmasClient } from '@/components/armas-client'

export const dynamic = 'force-dynamic'

export default async function ArmasPage() {
  try {
    const armas = await getArmas()
    return (
      <main>
        <ArmasClient armas={armas} />
      </main>
    )
  } catch {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-3 text-center px-4">
        <p className="text-sm font-medium text-foreground">Armas indisponivel</p>
        <p className="text-xs text-muted-foreground">API nao esta respondendo. Inicie o servidor em localhost:3001.</p>
      </div>
    )
  }
}
