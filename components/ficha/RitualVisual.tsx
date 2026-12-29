/** Desenho de um ritual aberto, usado no cartão da ficha e no painel do catálogo. */

import type { ReactNode } from 'react'
import { Etiqueta } from '@/components/catalogo/catalogo-base'
import { CAMPOS, ModificacoesRitual } from '@/components/ritual-detail'
import type { Ritual } from '@/lib/types'
import { getElementStyle } from '@/lib/utils'

const ICONE_DO_CAMPO = new Map(CAMPOS.map((c) => [c.rotulo, c.Icone]))

interface CabecalhoProps {
  /** Dá a cor de fundo; sem elemento, fica neutro. */
  elemento?: string
  circulo: number
  /** Tarjas e nome, à esquerda. */
  children: ReactNode
  simbolo?: ReactNode
  acoes: ReactNode
  /** Na grade: cabeçalhos da mesma altura, tenha o ritual uma tarja ou quatro. */
  alturaFixa?: boolean
}

export function CabecalhoRitual({ elemento, circulo, children, simbolo, acoes, alturaFixa = false }: CabecalhoProps) {
  const cor = elemento ? getElementStyle(elemento).pill : 'border border-border bg-muted/40'
  return (
    <div className={`flex items-stretch gap-2 rounded-t-lg p-3 ${alturaFixa ? 'min-h-32' : ''} ${cor}`}>
      <div className={`min-w-0 flex-1 ${alturaFixa ? 'flex flex-col items-start justify-center' : ''}`}>{children}</div>
      <div className="flex shrink-0 items-center gap-2">
        <div className="rounded bg-black/70 px-2.5 py-1.5 text-center text-white">
          <p className="text-[9px] font-bold uppercase tracking-widest opacity-70">Círculo</p>
          <p className="text-xl font-extrabold leading-none">{circulo}º</p>
        </div>
        {simbolo}
      </div>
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
}

export function CorpoRitual({ dados, descricao, modificacoes, resumido = false, emBlocos = false }: CorpoProps) {
  return (
    <div className="space-y-4 p-3">
      {dados.length > 0 && emBlocos && (
        <dl className="grid grid-cols-2 gap-2 text-center">
          {dados.map((d) => (
            <div key={d.rotulo} className="min-w-0 rounded-md border border-border bg-muted/40 px-1 py-1.5">
              <dt className="text-[10px] font-extrabold uppercase tracking-wider text-foreground dark:text-slate-100">{d.rotulo}</dt>
              <dd className="break-words text-sm font-bold text-foreground first-letter:uppercase dark:text-slate-100">{d.valor}</dd>
            </div>
          ))}
        </dl>
      )}
      {dados.length > 0 && !emBlocos && (
        <section>
          <Etiqueta>Conjuração</Etiqueta>
          <dl>
            {dados.map((d) => {
              const Icone = ICONE_DO_CAMPO.get(d.rotulo)
              return (
                <div key={d.rotulo} className="flex gap-3 py-[3px] text-[13px]">
                  <dt className="flex h-5 w-28 shrink-0 items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-foreground dark:text-slate-100">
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
      {descricao && (
        <section>
          <Etiqueta>Descrição</Etiqueta>
          <p className={`text-[13px] leading-relaxed text-foreground dark:text-slate-100 ${resumido ? 'line-clamp-3' : 'whitespace-pre-line'}`}>{descricao}</p>
        </section>
      )}
      {modificacoes.length > 0 && (
        <section>
          <Etiqueta>Modificações</Etiqueta>
          <ModificacoesRitual modificacoes={modificacoes} />
        </section>
      )}
    </div>
  )
}
