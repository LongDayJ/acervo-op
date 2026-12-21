'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { btnDanger, btnGhost, btnPrimary } from '@/components/ui-classes'

interface PedidoConfirmacao {
  titulo: string
  texto?: string
  confirmar: string
  perigo?: boolean
  aoConfirmar: () => void
}

/**
 * Substitui window.confirm: dialogo nativo (<dialog>) com foco preso, Esc para cancelar
 * e botoes com o verbo da acao ("Remover", nao "OK"). Previne erro em acoes destrutivas.
 * Uso: const { pedir, dialogo } = useConfirmacao(); ... pedir({...}); ... {dialogo}
 */
export function useConfirmacao() {
  const [pedido, setPedido] = useState<PedidoConfirmacao | null>(null)
  const pedir = useCallback((p: PedidoConfirmacao) => setPedido(p), [])

  const dialogo = pedido ? (
    <ConfirmDialog pedido={pedido} onFechar={() => setPedido(null)} />
  ) : null

  return { pedir, dialogo }
}

function ConfirmDialog({ pedido, onFechar }: { pedido: PedidoConfirmacao; onFechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const el = ref.current
    if (el && !el.open) el.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      onClose={onFechar}
      onClick={(e) => {
        // clique no fundo escurecido fecha
        if (e.target === ref.current) ref.current?.close()
      }}
      aria-labelledby="confirm-titulo"
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-lg border border-border bg-card p-5 text-foreground backdrop:bg-black/60"
    >
      <h2 id="confirm-titulo" className="text-base font-semibold">
        {pedido.titulo}
      </h2>
      {pedido.texto && <p className="mt-2 text-sm text-muted-foreground">{pedido.texto}</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button type="button" autoFocus className={btnGhost} onClick={() => ref.current?.close()}>
          Cancelar
        </button>
        <button
          type="button"
          className={pedido.perigo ? btnDanger : btnPrimary}
          onClick={() => {
            pedido.aoConfirmar()
            ref.current?.close()
          }}
        >
          {pedido.confirmar}
        </button>
      </div>
    </dialog>
  )
}
