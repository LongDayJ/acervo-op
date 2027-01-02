'use client'

/** Desfazer da última mudança rápida (PV, munição, item removido, custo). Fica fora das abas, para trocar de aba não o perder. */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Undo2 } from 'lucide-react'
import { NoPeDaTela } from '@/components/pe-da-tela'
import { patchDoRecurso, valorDoRecurso, type Recurso } from '@/lib/ficha-rules'
import type { FichaPersonagem } from '@/lib/types'
import { useFicha } from './FichaContext'

const TEMPO_MS = 8000

type Campos = Partial<FichaPersonagem>

interface Oferta {
  texto: string
  /** Recebe a ficha do momento do desfazer: o mestre pode ter mudado o PV nesse meio tempo. */
  reverter: (ficha: FichaPersonagem) => Campos
  /** Limpa o estado de quem ofereceu, se ele ainda estiver na tela. */
  aoDesfazer?: () => void
}

interface OfertaAtiva extends Oferta {
  id: number
  /** Só vale enquanto a ficha continuar com estes valores. */
  enquanto?: Campos
  /** Milissegundos a mais na tela, quando algo cobre o aviso. */
  espera?: number
  /** Toques seguidos nas setas somam num desfazer só. */
  sequencia?: { recurso: Recurso; total: number }
}

interface DesfazerValue {
  /** Oferece desfazer algo que já mudou a ficha. Devolve o id, para `dispensar`. */
  oferecer: (oferta: Oferta) => number
  /** Quem ofereceu desfez por conta própria. */
  dispensar: (id: number) => void
  /** Muda a ficha e oferece voltar os mesmos campos ao que eram. Some se eles mudarem de novo. */
  mudar: (texto: string, patch: Campos, espera?: number) => void
  /** Muda o valor atual de PV, PE ou SAN; desfazer devolve só a diferença e, na Vida, o "morrendo" que ela mudou. */
  mudarRecurso: (recurso: Recurso, rotulo: string, novo: number, emSequencia?: boolean, outros?: Campos) => void
}

const DesfazerContext = createContext<DesfazerValue | null>(null)

export function useDesfazer(): DesfazerValue {
  const ctx = useContext(DesfazerContext)
  if (!ctx) throw new Error('useDesfazer must be used inside DesfazerProvider')
  return ctx
}

export function DesfazerProvider({ children }: { children: React.ReactNode }) {
  const { ficha, update } = useFicha()
  const [oferta, setOferta] = useState<OfertaAtiva | null>(null)
  const proximoId = useRef(1)

  useEffect(() => {
    if (!oferta) return
    const t = setTimeout(() => setOferta(null), TEMPO_MS + (oferta.espera ?? 0))
    return () => clearTimeout(t)
  }, [oferta])

  const publicar = useCallback((nova: Omit<OfertaAtiva, 'id'>) => {
    const id = proximoId.current++
    setOferta({ ...nova, id })
    return id
  }, [])

  const dispensar = useCallback((id: number) => setOferta((atual) => (atual?.id === id ? null : atual)), [])

  const mudar = useCallback(
    (texto: string, patch: Campos, espera = 0) => {
      const mudou = update(patch)
      const antes = Object.fromEntries(Object.keys(mudou).map((campo) => [campo, ficha[campo as keyof FichaPersonagem]])) as Campos
      if (Object.keys(mudou).length > 0) publicar({ texto, reverter: () => antes, enquanto: mudou, espera })
    },
    [ficha, update, publicar],
  )

  const sequencia = oferta?.sequencia
  const mudarRecurso = useCallback(
    (recurso: Recurso, rotulo: string, novo: number, emSequencia = false, outros: Campos = {}) => {
      const diferenca = novo - valorDoRecurso(ficha, recurso)
      if (diferenca === 0) return
      const mudou = update({ ...patchDoRecurso(ficha, recurso, novo), ...outros })
      const morrendo = mudou.morrendo !== undefined && mudou.morrendo !== ficha.morrendo ? { morrendo: ficha.morrendo } : {}
      const total = diferenca + (emSequencia && sequencia?.recurso === recurso ? sequencia.total : 0)
      if (total === 0) return setOferta(null)
      publicar({
        texto: `${rotulo} ${total > 0 ? '+' : '−'}${Math.abs(total)}`,
        reverter: (f) => ({ ...patchDoRecurso(f, recurso, valorDoRecurso(f, recurso) - total), ...morrendo }),
        ...(emSequencia ? { sequencia: { recurso, total } } : {}),
      })
    },
    [ficha, update, publicar, sequencia],
  )

  const visivel = oferta && Object.entries(oferta.enquanto ?? {}).every(([campo, valor]) => ficha[campo as keyof FichaPersonagem] === valor) ? oferta : null

  function desfazer() {
    if (!visivel) return
    setOferta(null)
    update(visivel.reverter(ficha))
    visivel.aoDesfazer?.()
  }

  const valor = useMemo(() => ({ oferecer: publicar, dispensar, mudar, mudarRecurso }), [publicar, dispensar, mudar, mudarRecurso])

  return (
    <DesfazerContext.Provider value={valor}>
      {children}
      <NoPeDaTela lugar="aviso">
        <div role="status" className="sm:max-w-sm">
          {visivel && (
            <div className="flex items-center gap-2 rounded-lg border border-border bg-card py-1 pl-3 pr-1 text-sm text-foreground shadow-xl">
              <span className="line-clamp-2 min-w-0 break-words text-xs font-semibold sm:text-sm">{visivel.texto}</span>
              <button
                type="button"
                onClick={desfazer}
                className="flex min-h-9 shrink-0 items-center gap-1.5 rounded px-2 text-xs font-bold text-primary hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                Desfazer
              </button>
            </div>
          )}
        </div>
      </NoPeDaTela>
    </DesfazerContext.Provider>
  )
}
