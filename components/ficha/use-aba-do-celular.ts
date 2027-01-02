'use client'

import { useCallback, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useRolagemPorAba } from '@/components/use-rolagem-por-aba'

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
  const guardarRolagem = useRolagemPorAba(aba)

  const irParaAba = useCallback(
    (nova: AbaDoCelular) => {
      if (!guardarRolagem(nova)) return
      setAba(nova)
      const url = new URL(window.location.href)
      url.searchParams.set(PARAMETRO, nova)
      window.history.replaceState(window.history.state, '', url)
    },
    [guardarRolagem],
  )

  return { aba, irParaAba }
}
