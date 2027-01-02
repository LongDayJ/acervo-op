'use client'

import { useCallback, useLayoutEffect, useRef } from 'react'

/**
 * Cada aba lembra onde a rolagem parou. Chame antes de trocar; devolve `false` quando a aba já é a
 * aberta: nesse caso só volta ao começo dela.
 */
export function useRolagemPorAba<Aba extends string>(aba: Aba) {
  const rolagens = useRef<Partial<Record<Aba, number>>>({})
  const rolarPara = useRef<number | null>(null)

  useLayoutEffect(() => {
    if (rolarPara.current === null) return
    window.scrollTo({ top: rolarPara.current, behavior: 'instant' })
    rolarPara.current = null
  }, [aba])

  return useCallback(
    (nova: Aba): boolean => {
      if (nova === aba) {
        window.scrollTo({ top: 0, behavior: 'instant' })
        return false
      }
      rolagens.current[aba] = window.scrollY
      rolarPara.current = rolagens.current[nova] ?? 0
      return true
    },
    [aba],
  )
}
