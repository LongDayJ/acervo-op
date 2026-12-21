/**
 * Classes Tailwind compartilhadas pelas telas de campanha e ficha (tokens do tema).
 * Alvos de toque com no minimo 40px de altura (Lei de Fitts) e foco visivel para teclado.
 */
const foco = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

export const inputCls = `min-h-10 rounded border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50`

export const btnPrimary = `inline-flex min-h-10 items-center justify-center gap-2 rounded bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 ${foco}`

export const btnGhost = `inline-flex min-h-10 items-center justify-center gap-2 rounded border border-border px-4 py-2 text-sm text-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50 ${foco}`

export const btnDanger = `inline-flex min-h-10 items-center justify-center gap-2 rounded border border-destructive/50 px-4 py-2 text-sm text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50 ${foco}`

export const cardCls = 'rounded-lg border border-border bg-card p-4'

/** Etiqueta pequena (papel, estado). */
export const badgeCls =
  'rounded bg-primary/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-primary'

/** Titulo de secao: hierarquia clara entre titulo da pagina, secao e card. */
export const secaoTitulo = 'text-lg font-semibold text-foreground'
