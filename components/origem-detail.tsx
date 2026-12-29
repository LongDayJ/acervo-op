'use client'

import { Etiqueta } from '@/components/catalogo/catalogo-base'
import { PericiasBadges } from '@/components/pericias-badges'
import type { Origem } from '@/lib/types'

export function OrigemDetail({ origem }: { origem: Origem }) {
  return (
    <article className="space-y-5">
      <header className="rounded-lg border border-primary/30 bg-primary/10 p-4">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-foreground/80 dark:text-slate-100">Origem</p>
        <h2 className="mt-1 text-3xl font-extrabold uppercase tracking-wide text-foreground dark:text-slate-100">{origem.nome}</h2>
        <p className="mt-1 text-[11px] uppercase tracking-wider text-muted-foreground dark:text-slate-100">{origem.fonte.nome}</p>
      </header>

      <div className="grid gap-x-8 gap-y-5 2xl:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <section>
          <Etiqueta>Perícias treinadas</Etiqueta>
          {origem.periciasTreinadas?.length ? (
            <div className="text-[13px] text-foreground/85 dark:text-slate-100">
              <PericiasBadges frases={origem.periciasTreinadas} />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground dark:text-slate-100">Nenhuma</p>
          )}
        </section>

        <div className="space-y-5">
          <section>
            <Etiqueta>Descrição</Etiqueta>
            <p className="whitespace-pre-line text-[14px] leading-relaxed text-foreground/85 dark:text-slate-100">{origem.descricao}</p>
          </section>
          <section className="rounded-lg border border-primary/30 bg-primary/5 p-4">
            <Etiqueta>Poder de origem</Etiqueta>
            <p className="text-sm font-bold text-primary">{origem.nomeDoPoder}</p>
            <p className="mt-1 whitespace-pre-line text-[14px] leading-relaxed text-foreground/85 dark:text-slate-100">{origem.poderDeOrigem}</p>
          </section>
        </div>
      </div>
    </article>
  )
}
