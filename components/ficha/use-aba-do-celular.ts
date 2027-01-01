'use client'

import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'

const ABAS = ['agente', 'pericias', 'combate', 'poderes', 'inventario', 'descricao'] as const
export type AbaDoCelular = (typeof ABAS)[number]

const PARAMETRO = 'aba'

/**
 * Aba da ficha no celular. Fica no endereço, para recarregar sem perder o lugar, mas não entra no
 * histórico: o voltar do aparelho sai da ficha. Cada aba lembra onde a rolagem parou.
 */
export function useAbaDoCelular() {
  const doEndereco = useSearchParams().get(PARAMETRO)
  const [aba, setAba] = useState<AbaDoCelular>(() => ABAS.find((a) => a === doEndereco) ?? 'agente')
  const rolagens = useRef<Partial<Record<AbaDoCelular, number>>>({})
  const rolarPara = useRef<number | null>(null)

  useLayoutEffect(() => {
    if (rolarPara.current === null) return
    window.scrollTo({ top: rolarPara.current, behavior: 'instant' })
    rolarPara.current = null
  }, [aba])

  const irParaAba = useCallback(
    (nova: AbaDoCelular) => {
      // Tocar na aba em que já se está volta ao começo dela.
      if (nova === aba) {
        window.scrollTo({ top: 0, behavior: 'instant' })
        return
      }
      rolagens.current[aba] = window.scrollY
      rolarPara.current = rolagens.current[nova] ?? 0
      setAba(nova)
      const url = new URL(window.location.href)
      url.searchParams.set(PARAMETRO, nova)
      window.history.replaceState(window.history.state, '', url)
    },
    [aba],
  )

  return { aba, irParaAba }
}
