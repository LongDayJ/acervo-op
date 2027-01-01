/** Cabeçalho de uma habilidade, no mesmo desenho dos rituais: usado na ficha e no catálogo. */

import type { ReactNode } from 'react'
import { getElementStyle } from '@/lib/utils'
import { FundoDoElemento, temTextura, texturaDoElemento } from './texturas-de-ritual'

export const TARJA = 'rounded px-2 py-[3px] text-[10px] font-extrabold uppercase leading-none tracking-[0.14em]'

interface Props {
  /** Poder paranormal: dá a cor de fundo e ganha tarja própria. */
  elemento?: string
  /** Tipo da habilidade (Classe, Paranormal...). */
  marcas: string[]
  /** Tarjas com cor própria, depois das marcas. */
  extras?: ReactNode
  /** Nome da habilidade (texto ou botão que abre e fecha). */
  children: ReactNode
  acoes: ReactNode
  /** Na grade: cabeçalhos da mesma altura. */
  alturaFixa?: boolean
  /** Sem tarjas: marcas e elemento viram uma linha de texto sob o nome. */
  simples?: boolean
}

export function CabecalhoHabilidade({ elemento, marcas, extras, children, acoes, alturaFixa = false, simples = false }: Props) {
  // Com elemento, o cabeçalho ganha o mesmo fundo do cartão de ritual.
  const comTextura = temTextura(elemento)
  const cor = comTextura
    ? 'dark relative isolate overflow-hidden text-white'
    : elemento ? getElementStyle(elemento).pill : 'border border-border bg-muted/40'
  return (
    <div className={`flex items-center gap-2 rounded-t-lg p-3 ${alturaFixa ? 'min-h-24' : ''} ${cor}`} style={comTextura ? texturaDoElemento(elemento) : undefined}>
      {comTextura && <FundoDoElemento elemento={elemento} />}
      <div className={`min-w-0 flex-1 ${simples ? '' : 'space-y-2'}`}>
        {!simples && (
        <div className="flex flex-wrap gap-1">
          {marcas.map((m) => (
            <span key={m} className={`${TARJA} bg-black/60 text-white`}>
              {m}
            </span>
          ))}
          {extras}
          {elemento && <span className={`${TARJA} ${getElementStyle(elemento).pill}`}>{elemento}</span>}
        </div>
        )}
        {children}
        {simples && (
          <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 ${extras ? 'mt-1.5' : ''}`}>
            {extras}
            <p className="text-xs opacity-80">{[...marcas, elemento].filter(Boolean).join(' · ')}</p>
          </div>
        )}
      </div>
      {acoes}
    </div>
  )
}
