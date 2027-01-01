'use client'

import { useSyncExternalStore } from 'react'

/** Acompanha uma media query. No servidor responde `true` (tela de computador). */
export function useTela(consulta: string): boolean {
  return useSyncExternalStore(
    (avisar) => {
      const mq = window.matchMedia(consulta)
      mq.addEventListener('change', avisar)
      return () => mq.removeEventListener('change', avisar)
    },
    () => window.matchMedia(consulta).matches,
    () => true,
  )
}

/** Se cabe uma coluna ao lado da lista (o `lg` do Tailwind). */
export const TELA_COM_COLUNA = '(min-width: 1024px)'
