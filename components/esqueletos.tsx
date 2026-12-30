import { cn } from '@/lib/utils'

/** Bloco cinza. Usa a cor do texto para aparecer nos temas claro e escuro. */
export function Osso({ className }: { className?: string }) {
  return <div className={cn('rounded bg-foreground/[0.07]', className)} />
}

function Carregando({ children, telaCheia }: { children: React.ReactNode; telaCheia?: boolean }) {
  return (
    <div className={cn('space-y-3 px-4', telaCheia ? 'py-4' : 'mx-auto max-w-[1840px] py-6 sm:px-6 sm:py-8')} role="status" aria-live="polite">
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
export function EsqueletoAcervo({ botoes, colunas = 3, grade = 'xl:grid-cols-[minmax(0,44rem)_minmax(0,1fr)]', telaCheia }: { botoes: number; colunas?: number; grade?: string; telaCheia?: boolean }) {
  const altura = telaCheia && 'lg:h-[calc(100vh-11rem)]'
  return (
    <Carregando telaCheia={telaCheia}>
      <Barra botoes={botoes} />
      <div className={cn('grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[26rem_minmax(0,1fr)]', grade)}>
        <Tabela colunas={colunas} linhas={telaCheia ? 24 : 14} className={cn(altura)} />
        <div className={cn('hidden min-h-[24rem] overflow-hidden rounded-lg border border-border bg-card p-6 lg:block', altura)}>
          <EsqueletoFicha />
        </div>
      </div>
    </Carregando>
  )
}

/** Armas e Modificações: abas, barra e tabela na largura toda. */
export function EsqueletoEquipamentos({ abas = 3 }: { abas?: number }) {
  return (
    <Carregando telaCheia>
      {abas > 0 && (
        <div className="flex gap-6 overflow-hidden border-b border-border px-4 py-3">
          {Array.from({ length: abas }, (_, i) => (
            <Osso key={i} className="h-4 w-20 shrink-0" />
          ))}
        </div>
      )}
      <Barra botoes={5} />
      <Tabela colunas={5} linhas={24} className={abas > 0 ? 'max-h-[calc(100vh-14.5rem)]' : 'max-h-[calc(100vh-11rem)]'} />
    </Carregando>
  )
}

/** Lista de fichas: título, botão e grade de cards. */
export function EsqueletoFichas() {
  return (
    <div className="space-y-6 px-4 py-4" role="status" aria-live="polite">
      <span className="sr-only">Carregando…</span>
      <div className="animate-pulse space-y-6 motion-reduce:animate-none" aria-hidden="true">
        <div className="flex items-center justify-between gap-3">
          <Osso className="h-8 w-64 max-w-full" />
          <Osso className="h-10 w-32" />
        </div>
        <div className="space-y-3">
          <Osso className="h-6 w-28" />
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(20rem,100%),1fr))] gap-3">
            {Array.from({ length: 10 }, (_, i) => (
              <div key={i} className="space-y-4 rounded-lg border border-l-4 border-border bg-card p-4">
                <div className="flex items-center justify-between gap-3">
                  <Osso className="h-5 w-32" />
                  <Osso className="h-6 w-16" />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <Osso className="h-4 w-20" />
                  <Osso className="h-3 w-16" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/** Assistente de criação: progresso, passos e cards da classe. */
export function EsqueletoCriacao() {
  return (
    <div className="px-4 py-4" role="status" aria-live="polite">
      <span className="sr-only">Carregando…</span>
      <div className="animate-pulse space-y-4 rounded-lg border border-border bg-card p-4 motion-reduce:animate-none sm:p-6" aria-hidden="true">
        <Osso className="h-2 w-full" />
        <div className="flex flex-wrap gap-4">
          {Array.from({ length: 6 }, (_, i) => (
            <Osso key={i} className="h-5 w-24" />
          ))}
        </div>
        <Osso className="h-10 w-full max-w-md" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Osso key={i} className="h-72 rounded-lg" />
          ))}
        </div>
      </div>
    </div>
  )
}

/** Ficha aberta: agente, perícias, ações e inventário lado a lado. */
export function EsqueletoFichaPersonagem() {
  return (
    <div className="px-2 py-3" role="status" aria-live="polite">
      <span className="sr-only">Carregando…</span>
      <div className="animate-pulse space-y-4 motion-reduce:animate-none" aria-hidden="true">
        <Osso className="h-6 w-24" />
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] xl:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="space-y-3">
              <Osso className="h-8 w-full" />
              <Osso className="h-24 w-full" />
              <Osso className="h-64 w-full rounded-lg" />
              <Osso className="h-32 w-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Mesma largura e espaçamento do <main> da página, para o conteúdo não pular ao chegar. */
function Pagina({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <div className={cn('mx-auto px-4 py-8', className)} role="status" aria-live="polite">
      <span className="sr-only">Carregando…</span>
      <div className="animate-pulse space-y-6 motion-reduce:animate-none" aria-hidden="true">
        {children}
      </div>
    </div>
  )
}

function Abas({ total }: { total: number }) {
  return (
    <div className="flex gap-6 overflow-hidden border-b border-border pb-3">
      {Array.from({ length: total }, (_, i) => (
        <Osso key={i} className="h-4 w-20 shrink-0" />
      ))}
    </div>
  )
}

function Cartoes({ total, className }: { total: number; className: string }) {
  return (
    <>
      {Array.from({ length: total }, (_, i) => (
        <Osso key={i} className={cn('rounded-lg', className)} />
      ))}
    </>
  )
}

/** Lista de campanhas: título, botão e um cartão por linha. */
export function EsqueletoCampanhas() {
  return (
    <Pagina className="max-w-4xl">
      <div className="flex items-center justify-between gap-3">
        <Osso className="h-8 w-40" />
        <Osso className="h-10 w-36" />
      </div>
      <div className="grid gap-3">
        <Cartoes total={3} className="h-16" />
      </div>
    </Pagina>
  )
}

/** Campanha aberta: capa, título, abas e conteúdo. */
export function EsqueletoCampanha() {
  return (
    <Pagina className="max-w-5xl">
      <Osso className="h-48 w-full rounded-lg" />
      <Osso className="h-8 w-64 max-w-full" />
      <Abas total={4} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Cartoes total={4} className="h-28" />
      </div>
    </Pagina>
  )
}

/** Painel admin: título, abas e tabela. */
export function EsqueletoMestre() {
  return (
    <Pagina className="max-w-[1200px]">
      <div className="space-y-2">
        <Osso className="h-6 w-40" />
        <Osso className="h-4 w-64 max-w-full" />
      </div>
      <Abas total={8} />
      <Tabela linhas={12} />
    </Pagina>
  )
}

/** Perfil: dados da conta e três colunas. */
export function EsqueletoPerfil() {
  return (
    <Pagina className="max-w-[112rem]">
      <Osso className="h-24 w-full rounded-lg" />
      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <Cartoes total={3} className="h-96" />
      </div>
    </Pagina>
  )
}
