import { Osso } from '@/components/esqueletos'

/** Mostrado enquanto uma página carrega os dados da API: evita a tela vazia entre os cliques. */
export default function Loading() {
  return (
    <div className="mx-auto max-w-[1840px] px-4 py-8 sm:px-6" role="status" aria-live="polite">
      <span className="sr-only">Carregando…</span>
      <div className="animate-pulse space-y-4 motion-reduce:animate-none" aria-hidden="true">
        <Osso className="h-7 w-48" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Osso key={i} className="h-32 rounded-lg" />
          ))}
        </div>
      </div>
    </div>
  )
}
