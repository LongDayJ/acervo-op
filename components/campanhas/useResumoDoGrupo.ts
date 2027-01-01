'use client'

import { useCallback, useEffect, useState } from 'react'
import { resumoDoGrupo } from '@/actions/campanhas'
import { repetirComAbaVisivel } from '@/lib/repetir-com-aba-visivel'
import { comQueda } from '@/lib/sem-conexao'
import type { ResumoFicha } from '@/lib/types'

const ATUALIZAR_GRUPO_MS = 10000

/** PV, PE, SAN e defesa do grupo, buscados de novo enquanto `ligado`. Só o mestre recebe. */
export function useResumoDoGrupo(campanhaId: number, inicial: ResumoFicha[], ligado: boolean) {
  const [resumo, setResumo] = useState(inicial)
  const [erro, setErro] = useState<string | null>(null)

  const carregar = useCallback(async () => {
    const r = await comQueda(resumoDoGrupo(campanhaId))
    if (r.ok) {
      setResumo(r.data)
      setErro(null)
    } else setErro(r.error)
  }, [campanhaId])

  useEffect(() => {
    if (!ligado) return
    void carregar()
    return repetirComAbaVisivel(() => void carregar(), ATUALIZAR_GRUPO_MS)
  }, [carregar, ligado])

  return { resumo, erro, carregar }
}
