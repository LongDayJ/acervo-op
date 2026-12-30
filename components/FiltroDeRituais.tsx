'use client'

/** Filtro de rituais por símbolo de elemento e por círculo, igual na ficha e no acervo. */

import { ROMANOS } from '@/components/ritual-detail'
import { cn, getElementStyle } from '@/lib/utils'

/** Símbolos oficiais (wiki de Ordem Paranormal), em public/elementos. */
export const ELEMENTOS_DE_RITUAL: ReadonlyArray<string> = ['Sangue', 'Morte', 'Conhecimento', 'Energia', 'Medo']

/** O desenho vira máscara: a cor é a do texto do botão. */
function Simbolo({ elemento, grande }: { elemento: string; grande: boolean }) {
  const mascara = `url(/elementos/${elemento.toLowerCase()}.png) center / contain no-repeat`
  return <span aria-hidden="true" className={`bg-current ${grande ? 'h-9 w-9' : 'h-7 w-7'}`} style={{ mask: mascara, WebkitMask: mascara }} />
}

const botao = 'flex h-9 min-w-9 items-center justify-center rounded border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring max-xl:h-10 max-xl:min-w-10'

interface Props {
  elementos: ReadonlyArray<string>
  onElemento: (elemento: string) => void
  circulos: ReadonlyArray<number>
  onCirculo: (circulo: number) => void
  /** Botões maiores, ocupando a largura toda (ficha). */
  cheio?: boolean
}

export default function FiltroDeRituais({ elementos, onElemento, circulos, onCirculo, cheio = false }: Props) {
  return (
    <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-2', cheio && 'w-full')}>
      <div role="group" aria-label="Filtrar por elemento" className={cn('flex gap-1', cheio && 'min-w-56 flex-[5]')}>
        {ELEMENTOS_DE_RITUAL.map((e) => {
          const ativo = elementos.includes(e)
          return (
            <button key={e} type="button" onClick={() => onElemento(e)} aria-pressed={ativo} aria-label={e} title={e} className={cn(botao, ativo ? getElementStyle(e).active : getElementStyle(e).filter, !ativo && e === 'Morte' && 'dark:text-slate-300', cheio && 'h-12 flex-1 max-xl:h-12')}>
              <Simbolo elemento={e} grande={cheio} />
            </button>
          )
        })}
      </div>
      <div role="group" aria-label="Filtrar por círculo" className={cn('flex gap-1', cheio && 'min-w-44 flex-[4]')}>
        {ROMANOS.map((romano, i) => {
          const ativo = circulos.includes(i + 1)
          return (
            <button
              key={romano}
              type="button"
              onClick={() => onCirculo(i + 1)}
              aria-pressed={ativo}
              aria-label={`${i + 1}º círculo`}
              title={`${i + 1}º círculo`}
              className={cn(botao, 'px-1.5 font-serif text-sm font-bold', ativo ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground hover:bg-accent hover:text-foreground', cheio && 'h-12 flex-1 text-lg max-xl:h-12')}
            >
              {romano}
            </button>
          )
        })}
      </div>
    </div>
  )
}
