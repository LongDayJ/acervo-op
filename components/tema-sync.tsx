'use client'

import { useEffect } from 'react'
import { COOKIE_TEMA } from '@/lib/temas'

/** Grava o cookie do tema vindo da conta (aparelho novo), para não consultar a API a cada página. */
export function TemaSync({ valor }: { valor: string }) {
  useEffect(() => {
    document.cookie = `${COOKIE_TEMA}=${valor}; path=/; max-age=31536000; samesite=lax`
  }, [valor])
  return null
}
