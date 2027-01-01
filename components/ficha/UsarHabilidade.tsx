'use client'

/** Usar uma habilidade: gasta o custo dela, com desfazer. O custo é corrigido na edição do cartão. */

import { useState } from 'react'
import { TriangleAlert, Undo2, Zap } from 'lucide-react'
import { devolver, gastar, type Gasto } from '@/lib/conjuracao'
import { avaliarGasto, custosNoTexto } from '@/lib/esforco'
import { useCondicoes } from './CondicoesContext'
import { useDesfazer } from './DesfazerContext'
import { useFicha } from './FichaContext'

const SEM_PERDA = { sanidade: 0, permanente: 0 }

const foco = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const discreto = `min-h-9 rounded px-2.5 text-xs font-semibold text-muted-foreground hover:bg-accent hover:text-foreground ${foco}`

interface Props {
  nome: string
  descricao: string
  /** Custo definido na edição; ausente = vale o do texto. */
  custo: number | undefined
}

export default function UsarHabilidade({ nome, descricao, custo }: Props) {
  const { ficha, update, podeEditar } = useFicha()
  const { oferecer, dispensar } = useDesfazer()
  const { efeitos } = useCondicoes()
  const [usada, setUsada] = useState<{ gasto: Gasto; oferta: number } | null>(null)

  const base = custo ?? custosNoTexto(descricao)[0] ?? 0
  const extra = base > 0 ? efeitos.custoPe.valor : 0
  const total = base + extra
  const { moeda, bloqueio, excesso } = avaliarGasto(ficha, total)

  function usar() {
    if (bloqueio) return
    const { patch, gasto } = gastar(ficha, total, SEM_PERDA)
    update(patch)
    const oferta = oferecer({ texto: `Usou ${nome}: −${gasto.pe} ${moeda}`, reverter: (f) => devolver(f, gasto), aoDesfazer: () => setUsada(null) })
    setUsada({ gasto, oferta })
  }

  function desfazer() {
    if (!usada) return
    update(devolver(ficha, usada.gasto))
    dispensar(usada.oferta)
    setUsada(null)
  }

  if (usada) {
    return (
      <div className="flex flex-wrap items-center gap-2 border-t border-border px-3 py-2 text-sm">
        <p role="status" className="font-semibold text-foreground">
          Usada: −{usada.gasto.pe} {moeda}
        </p>
        <button type="button" onClick={desfazer} aria-label={`Desfazer uso de ${nome}`} className={`flex min-h-9 items-center gap-1.5 rounded border border-border px-2.5 text-xs font-semibold text-foreground hover:bg-accent ${foco}`}>
          <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
          Desfazer
        </button>
        <button type="button" onClick={() => setUsada(null)} className={discreto}>
          Usar de novo
        </button>
      </div>
    )
  }

  // Passiva não ganha linha nenhuma.
  if (base === 0 || !podeEditar) return null

  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-border px-3 py-2">
      <button
        type="button"
        onClick={usar}
        disabled={bloqueio !== null}
        aria-label={`Usar ${nome} por ${total} ${moeda}`}
        className={`flex min-h-9 items-center gap-1.5 rounded border border-primary px-3 text-xs font-semibold text-foreground hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-50 ${foco}`}
      >
        <Zap className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
        Usar · {total} {moeda}
      </button>
      {(bloqueio ?? excesso) && (
        <p className={`flex items-center gap-1.5 text-xs font-medium ${bloqueio ? 'text-red-700 dark:text-red-300' : 'text-amber-700 dark:text-amber-300'}`}>
          <TriangleAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {bloqueio ?? excesso}
        </p>
      )}
      {extra > 0 && <p className="text-xs text-muted-foreground">Inclui +{extra} de {efeitos.custoPe.causa}.</p>}
    </div>
  )
}
