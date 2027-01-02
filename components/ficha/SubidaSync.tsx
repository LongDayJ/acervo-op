'use client'

import { useEffect } from 'react'
import { repetirComAbaVisivel } from '@/lib/repetir-com-aba-visivel'
import { useFicha } from './FichaContext'

const INTERVALO_MS = 30_000

/** Em campanha, pergunta de tempos em tempos se o mestre liberou uma subida de nível. */
export default function SubidaSync() {
  const { ficha, subidaLivre, receber } = useFicha()
  const fichaId = ficha.id

  useEffect(() => {
    if (subidaLivre) return
    return repetirComAbaVisivel(async () => {
      const pedidoEm = Date.now()
      const res = await fetch(`/api/fichas/${fichaId}/subida`, { cache: 'no-store' }).catch(() => null)
      if (!res?.ok) return
      const { subidasLiberadas } = (await res.json()) as { subidasLiberadas: number }
      receber({ subidasLiberadas }, pedidoEm)
    }, INTERVALO_MS)
  }, [fichaId, subidaLivre, receber])

  return null
}
