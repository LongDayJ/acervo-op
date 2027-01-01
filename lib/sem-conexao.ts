import type { ActionResult } from '@/lib/api'

/** Sem internet a server action rejeita em vez de devolver { ok: false }; aqui vira um erro comum. */
export function comQueda<T>(pedido: Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  return pedido.catch(() => ({ ok: false, error: 'Sem conexão com o servidor. Confira a internet e tente de novo.' }))
}
