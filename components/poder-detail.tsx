'use client'

import { cn, getTipoStyle, getElementoInlineStyle } from '@/lib/utils'
import { Etiqueta } from '@/components/catalogo/catalogo-base'
import { MarkdownText } from '@/components/markdown-text'
import type { Poder } from '@/lib/types'

export function PoderDetail({ poder }: { poder: Poder }) {
  const tipo = getTipoStyle(poder.tipo)
  const el = poder.elemento ? getElementoInlineStyle(poder.elemento.cor) : null

  return (
    <article className="space-y-5">
      <header className={cn('flex flex-wrap items-center gap-4 rounded-lg border p-4', tipo.pill)}>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.18em]">Poder de {poder.tipo}</span>
            {el && poder.elemento && (
              <span className="inline-block rounded px-2 py-[3px] text-[11px] font-extrabold uppercase leading-none tracking-[0.14em]" style={el.pill}>
                {poder.elemento.nome}
              </span>
            )}
          </div>
          <h2 className="text-3xl font-extrabold uppercase tracking-wide text-foreground">{poder.nome}</h2>
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{poder.fonte.nome}</p>
        </div>
      </header>

      <div className="grid gap-x-8 gap-y-5 2xl:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <div className="space-y-4">
          <section>
            <Etiqueta>Requisitos</Etiqueta>
            <p className="text-[13px] text-foreground/90">{poder.requisitos && poder.requisitos.length > 0 ? poder.requisitos.join(', ') : 'Nenhum'}</p>
          </section>
          {poder.afinidade && (
            <section className="rounded-lg border border-primary/20 bg-primary/5 p-3">
              <Etiqueta>Afinidade</Etiqueta>
              <MarkdownText text={poder.afinidade} className="[&_p]:text-foreground/85" />
            </section>
          )}
        </div>
        <section>
          <Etiqueta>Descrição</Etiqueta>
          <MarkdownText text={poder.descricao} />
        </section>
      </div>
    </article>
  )
}
