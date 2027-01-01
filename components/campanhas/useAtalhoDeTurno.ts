'use client'

import { useEffect, useRef } from 'react'

/** N passa o turno e Shift+N volta, menos enquanto se digita ou com uma janela aberta. */
export function useAtalhoDeTurno(ligado: boolean, mover: (passo: 1 | -1) => void) {
  const acao = useRef(mover)
  useEffect(() => {
    acao.current = mover
  })

  useEffect(() => {
    if (!ligado) return
    function tecla(e: KeyboardEvent) {
      if (e.key.toLowerCase() !== 'n' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable="true"]')) return
      if (document.querySelector('dialog[open]')) return
      e.preventDefault()
      acao.current(e.shiftKey ? -1 : 1)
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [ligado])
}
