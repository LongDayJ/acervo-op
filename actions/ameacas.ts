'use server'

import { apiRequest, type ActionResult } from '@/lib/api'
import type { Ameaca } from '@/lib/types'

/** Ficha completa de uma ameaça (a listagem traz só o resumo). */
export async function carregarAmeaca(slug: string): Promise<ActionResult<Ameaca>> {
  return apiRequest(`/ameacas/${encodeURIComponent(slug)}`)
}
