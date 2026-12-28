import { cn } from '@/lib/utils'

/** Bloco cinza. Usa a cor do texto para aparecer nos temas claro e escuro. */
export function Osso({ className }: { className?: string }) {
  return <div className={cn('rounded bg-foreground/[0.07]', className)} />
}

function Carregando({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-[1840px] space-y-3 px-4 py-6 sm:px-6 sm:py-8" role="status" aria-live="polite">
      <span className="sr-only">Carregando…</span>
      <div className="animate-pulse space-y-3 motion-reduce:animate-none" aria-hidden="true">
        {children}
      </div>
    </div>
  )
}

/** Busca e botões tracejados da barra de filtros. */
function Barra({ botoes }: { botoes: number }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Osso className="h-10 w-full sm:w-80 xl:h-9" />
      {Array.from({ length: botoes }, (_, i) => (
        <div key={i} className="h-10 w-24 rounded border border-dashed border-border xl:h-9" />
      ))}
    </div>
  )
}

const LARGURAS = ['w-40', 'w-28', 'w-52', 'w-36', 'w-44', 'w-32']

function Tabela({ linhas = 14, colunas = 3, className }: { linhas?: number; colunas?: number; className?: string }) {
  return (
    <div className={cn('overflow-hidden rounded-lg border border-border bg-card', className)}>
      <div className="flex gap-4 border-b border-border px-3 py-3">
        <Osso className="h-3 w-16" />
        <div className="ml-auto flex gap-8">
          {Array.from({ length: colunas }, (_, i) => (
            <Osso key={i} className="h-3 w-12" />
          ))}
        </div>
      </div>
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} className="flex h-9 items-center gap-4 border-b border-border/50 px-3">
          <Osso className={cn('h-3 max-w-[50%]', LARGURAS[i % LARGURAS.length])} />
          <div className="ml-auto flex gap-8">
            {Array.from({ length: colunas }, (_, c) => (
              <Osso key={c} className="h-4 w-12" />
            ))}
          </div>
        </div>
      ))}
      <div className="px-3 py-2.5">
        <Osso className="h-3 w-16" />
      </div>
    </div>
  )
}

/** Cartão de cabeçalho e duas colunas, como as fichas. */
export function EsqueletoFicha() {
  return (
    <div className="space-y-5">
      <div className="space-y-2 rounded-lg border border-border p-4">
        <Osso className="h-3 w-24" />
        <Osso className="h-8 w-64 max-w-full" />
        <Osso className="h-3 w-32" />
      </div>
      <div className="grid gap-x-8 gap-y-5 2xl:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <div className="space-y-2">
          <Osso className="h-4 w-32" />
          <Osso className="h-5 w-48 max-w-full" />
        </div>
        <div className="space-y-2">
          <Osso className="h-4 w-24" />
          <Osso className="h-3 w-full" />
          <Osso className="h-3 w-full" />
          <Osso className="h-3 w-2/3" />
          <Osso className="mt-4 h-28 w-full rounded-lg" />
        </div>
      </div>
    </div>
  )
}

/** Rituais, Poderes, Trilhas, Origens e Ameaças: barra em cima, tabela | ficha. */
export function EsqueletoAcervo({ botoes, colunas = 3, grade = 'xl:grid-cols-[minmax(0,44rem)_minmax(0,1fr)]' }: { botoes: number; colunas?: number; grade?: string }) {
  return (
    <Carregando>
      <Barra botoes={botoes} />
      <div className={cn('grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[26rem_minmax(0,1fr)]', grade)}>
        <Tabela colunas={colunas} />
        <div className="hidden min-h-[24rem] rounded-lg border border-border bg-card p-6 lg:block">
          <EsqueletoFicha />
        </div>
      </div>
    </Carregando>
  )
}

/** Equipamentos: abas, barra e tabela na largura toda. */
export function EsqueletoEquipamentos() {
  return (
    <Carregando>
      <div className="flex gap-6 overflow-hidden border-b border-border px-4 py-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Osso key={i} className="h-4 w-20 shrink-0" />
        ))}
      </div>
      <Barra botoes={5} />
      <Tabela colunas={5} />
    </Carregando>
  )
}
