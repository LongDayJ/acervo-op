/** Retrato para transmissão: o que o link do OBS pode ver. Só no servidor. */

import { API_URL } from '@/lib/api'

export interface Recurso {
  atual: number
  max: number
}

export interface Retrato {
  nome: string | null
  pv: Recurso
  san: Recurso | null
  pe: Recurso & { rotulo: 'PE' | 'PD' }
  temAvatar: boolean
  /** Nulo quando a ficha não está em campanha. */
  emCombate: boolean | null
  /** Último teste recente com d20; `id` muda a cada rolagem. */
  rolagem?: { id: string; dado: number; bonus: number } | null
}

export const TOKEN_DO_RETRATO = /^[a-f0-9]{64}$/

export async function buscarRetrato(token: string): Promise<{ status: number; retrato: Retrato | null }> {
  if (!TOKEN_DO_RETRATO.test(token)) return { status: 404, retrato: null }
  const res = await fetch(`${API_URL}/fichas/retrato/${token}`, { cache: 'no-store' }).catch(() => null)
  if (!res) return { status: 502, retrato: null }
  return { status: res.status, retrato: res.ok ? ((await res.json()) as Retrato) : null }
}
