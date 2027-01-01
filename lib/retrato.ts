/** Retrato para transmissão: o que o link do OBS pode ver. Só no servidor. */

import { API_URL } from '@/lib/api'

export interface Recurso {
  atual: number
  max: number
}

export interface RolagemDoRetrato {
  id: string
  dado: number
  bonus: number
}

export interface Retrato {
  nome: string | null
  pv: Recurso
  san: Recurso | null
  pe: Recurso & { rotulo: 'PE' | 'PD' }
  temAvatar: boolean
  /** Muda quando a foto é trocada. */
  avatarVersao?: string | null
  /** Nulo quando a ficha não está em campanha. */
  emCombate: boolean | null
  /** Testes com d20 dos últimos segundos, do mais antigo ao mais novo. */
  rolagens?: RolagemDoRetrato[]
}

/** Menor que o limite do navegador, para ele receber o erro em vez de desistir antes. */
const LIMITE_DA_API_MS = 8_000

export const TOKEN_DO_RETRATO = /^[a-f0-9]{64}$/

export async function buscarRetrato(token: string): Promise<{ status: number; retrato: Retrato | null }> {
  if (!TOKEN_DO_RETRATO.test(token)) return { status: 404, retrato: null }
  try {
    const res = await fetch(`${API_URL}/fichas/retrato/${token}`, { cache: 'no-store', signal: AbortSignal.timeout(LIMITE_DA_API_MS) })
    return { status: res.status, retrato: res.ok ? ((await res.json()) as Retrato) : null }
  } catch {
    return { status: 502, retrato: null }
  }
}
