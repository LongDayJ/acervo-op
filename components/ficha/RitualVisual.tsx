/** Partes do desenho de um ritual, usadas no catálogo, na ficha e nos poderes. */

import type { ReactNode } from 'react'
import { CircleDot } from 'lucide-react'
import { Etiqueta } from '@/components/catalogo/catalogo-base'
import { CAMPOS, DescricaoSobreFundo, ModificacoesRitual, ModificacoesSobreFundo } from '@/components/ritual-detail'
import type { Ritual } from '@/lib/types'
import { getElementStyle, semMarkdown } from '@/lib/utils'
import { MarkdownText } from '@/components/markdown-text'

const ICONE_DO_CAMPO = new Map([...CAMPOS.map((c) => [c.rotulo, c.Icone] as const), ['Círculo', CircleDot] as const])

interface CabecalhoProps {
  /** Tarjas e nome. */
  children: ReactNode
  simbolo?: ReactNode
  acoes: ReactNode
  /** Na grade: cabeçalhos da mesma altura, tenha o ritual uma tarja ou quatro. */
  alturaFixa?: boolean
}

/** Sem fundo próprio: quem usa põe a textura do elemento atrás do cartão inteiro. */
export function CabecalhoRitual({ children, simbolo, acoes, alturaFixa = false }: CabecalhoProps) {
  return (
    <div className={`flex items-stretch gap-3 p-3 ${alturaFixa ? 'min-h-32' : ''}`}>
      {simbolo && <div className="flex shrink-0 items-center">{simbolo}</div>}
      <div className={`min-w-0 flex-1 ${alturaFixa ? 'flex flex-col items-start justify-center' : ''}`}>{children}</div>
      {acoes}
    </div>
  )
}

export const nomeDoRitual = 'break-words text-lg font-extrabold uppercase leading-tight tracking-wide text-foreground dark:text-slate-100'

interface CorpoProps {
  dados: ReadonlyArray<{ rotulo: string; valor: string }>
  descricao: string
  modificacoes: NonNullable<Ritual['modificacoes']>
  /** Cartão fechado: a descrição aparece só no começo. */
  resumido?: boolean
  /** Itens: os dados em caixinhas, como no cartão de ataque, em vez da lista de conjuração. */
  emBlocos?: boolean
  /** Sobre a textura do elemento: descrição e modificações em caixas. */
  sobreFundo?: boolean
}

export function CorpoRitual({ dados, descricao, modificacoes, resumido = false, emBlocos = false, sobreFundo = false }: CorpoProps) {
  const divisa = sobreFundo ? 'border-t border-white/25 pt-3' : ''
  return (
    <div className="space-y-4 p-3">
      {dados.length > 0 && emBlocos && (
        <dl className="grid grid-cols-2 gap-2 text-center">
          {dados.map((d) => (
            <div key={d.rotulo} className="min-w-0 rounded-md border border-border bg-muted/40 px-1 py-1.5">
              <dt className="text-xs font-extrabold uppercase tracking-wider text-foreground dark:text-slate-100">{d.rotulo}</dt>
              <dd className="break-words text-sm font-bold text-foreground first-letter:uppercase dark:text-slate-100">{d.valor}</dd>
            </div>
          ))}
        </dl>
      )}
      {dados.length > 0 && !emBlocos && (
        <section className={divisa}>
          <Etiqueta>Conjuração</Etiqueta>
          <dl>
            {dados.map((d) => {
              const Icone = ICONE_DO_CAMPO.get(d.rotulo)
              return (
                <div key={d.rotulo} className="flex gap-3 py-[3px] text-[13px]">
                  <dt className="flex h-5 w-28 shrink-0 items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-foreground dark:text-slate-100">
                    {Icone && <Icone className="h-3.5 w-3.5 shrink-0" aria-hidden />}
                    {d.rotulo}
                  </dt>
                  <dd className="min-w-0 flex-1 font-medium leading-5 text-foreground first-letter:uppercase dark:text-slate-100">{d.valor}</dd>
                </div>
              )
            })}
          </dl>
        </section>
      )}
      {descricao && sobreFundo && <DescricaoSobreFundo texto={descricao} resumida={resumido} />}
      {descricao && !sobreFundo && (
        <section>
          <Etiqueta>Descrição</Etiqueta>
          {resumido ? (
            <p className="line-clamp-3 text-[13px] leading-relaxed text-foreground dark:text-slate-100">{semMarkdown(descricao)}</p>
          ) : (
            <MarkdownText text={descricao} quebras />
          )}
        </section>
      )}
      {modificacoes.length > 0 &&
        (sobreFundo ? (
          <ModificacoesSobreFundo modificacoes={modificacoes} />
        ) : (
          <section>
            <Etiqueta>Modificações</Etiqueta>
            <ModificacoesRitual modificacoes={modificacoes} />
          </section>
        ))}
    </div>
  )
}
