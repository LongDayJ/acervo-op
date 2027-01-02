/**
 * Classes Tailwind compartilhadas pelas telas de campanha e ficha (tokens do tema).
 * Alvos de toque com no minimo 40px de altura (Lei de Fitts) e foco visivel para teclado.
 */
const foco = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

export const inputCls = `min-h-10 max-sm:min-h-11 rounded border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50`

export const btnPrimary = `inline-flex min-h-10 max-sm:min-h-11 items-center justify-center gap-2 rounded bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 ${foco}`

export const btnGhost = `inline-flex min-h-10 max-sm:min-h-11 items-center justify-center gap-2 rounded border border-border px-4 py-2 text-sm text-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50 ${foco}`

export const btnDanger = `inline-flex min-h-10 max-sm:min-h-11 items-center justify-center gap-2 rounded border border-destructive/50 px-4 py-2 text-sm text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50 ${foco}`

export const cardCls = 'rounded-lg border border-border bg-card p-4'

/** Etiqueta pequena (papel, estado). */
export const badgeCls =
  'rounded bg-primary/15 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-primary-forte'

/** Titulo de secao: hierarquia clara entre titulo da pagina, secao e card. */
export const secaoTitulo = 'font-titulo text-xl font-bold text-foreground'

interface CorClasse {
  barra: string
  topo: string
  selo: string
  /** Só a cor do texto, para nome de classe em lista. */
  texto: string
}

// Barra e selo por classe; classes por extenso para o Tailwind gerar.
const COR_CLASSE: Record<string, CorClasse> = {
  combatente: { barra: 'border-l-orange-500', topo: 'border-t-orange-500', selo: 'bg-orange-500/15 text-orange-800 dark:text-orange-300', texto: 'text-orange-800 dark:text-orange-300' },
  especialista: { barra: 'border-l-sky-500', topo: 'border-t-sky-500', selo: 'bg-sky-500/15 text-sky-800 dark:text-sky-300', texto: 'text-sky-700 dark:text-sky-300' },
  ocultista: { barra: 'border-l-fuchsia-500', topo: 'border-t-fuchsia-500', selo: 'bg-fuchsia-500/15 text-fuchsia-800 dark:text-fuchsia-200', texto: 'text-fuchsia-700 dark:text-fuchsia-300' },
  sobrevivente: { barra: 'border-l-lime-500', topo: 'border-t-lime-500', selo: 'bg-lime-500/15 text-lime-800 dark:text-lime-300', texto: 'text-lime-800 dark:text-lime-300' },
}
const SEM_COR = { barra: 'border-l-muted-foreground/40', topo: 'border-t-muted-foreground/40', selo: 'bg-muted text-muted-foreground', texto: 'text-muted-foreground' }

export function corDaClasse(nome: string | null | undefined): CorClasse {
  return COR_CLASSE[nome?.toLowerCase() ?? ''] ?? SEM_COR
}
