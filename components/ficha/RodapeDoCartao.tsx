/** Pé de um cartão aberto da ficha: remover à esquerda, editar à direita, como nos rituais. */

import type { ReactNode } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { useFicha } from './FichaContext'

export const botaoDoRodape = 'flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

interface Props {
  nome: string
  onRemover: () => void
  onEditar: () => void
  /** Texto do botão de remover, quando ele tira só uma parte. */
  remover?: string
  /** Outras ações, antes de Editar. */
  children?: ReactNode
}

export default function RodapeDoCartao({ nome, onRemover, onEditar, remover = 'Remover', children }: Props) {
  const { podeEditar } = useFicha()
  // Tudo aqui muda a ficha: na leitura o pé some.
  if (!podeEditar) return null
  return (
    <div className="flex flex-wrap justify-between gap-2 border-t border-border px-3 py-2">
      <button type="button" onClick={onRemover} aria-label={`${remover}: ${nome}`} className={`${botaoDoRodape} border-border text-foreground hover:border-red-500/60 hover:bg-red-500/10`}>
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        {remover}
      </button>
      <div className="flex flex-wrap gap-2">
        {children}
        <button type="button" onClick={onEditar} aria-label={`Editar ${nome}`} className={`${botaoDoRodape} border-transparent bg-foreground/90 text-background hover:bg-foreground`}>
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          Editar
        </button>
      </div>
    </div>
  )
}
