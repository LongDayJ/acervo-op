'use server'

import { cookies } from 'next/headers'
import type { FichaListItem, FichaPersonagem, FichaVisao } from '@/lib/types'
import { apiRequest, type ActionResult } from '@/lib/api'
import type { EnvioDaFicha, ResultadoDeSalvar } from '@/components/ficha/salvar-ficha'

const API = process.env.API_URL ?? 'http://localhost:3001'

async function authFetch(path: string, method: string, body?: object) {
  const cookieStore = await cookies()
  const jwt = cookieStore.get('jwt')?.value
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  return res
}

export async function listFichas(): Promise<FichaListItem[]> {
  try {
    const res = await authFetch('/fichas', 'GET')
    if (!res.ok) {
      console.error('[listFichas] API error:', res.status, await res.text().catch(() => ''))
      throw new Error(`API ${res.status}`)
    }
    return res.json()
  } catch (err) {
    console.error('[listFichas] fetch failed:', err)
    throw err
  }
}

export async function getFicha(id: number): Promise<FichaPersonagem> {
  const res = await authFetch(`/fichas/${id}`, 'GET')
  if (!res.ok) throw new Error('Ficha não encontrada')
  return res.json()
}

/** Ficha como o usuario logado pode ve-la (completa, ou reduzida para colega de campanha). */
export async function carregarFichaVisao(id: number): Promise<ActionResult<FichaVisao>> {
  return apiRequest(`/fichas/${id}`)
}

export async function createFicha(nome?: string): Promise<FichaPersonagem> {
  const res = await authFetch('/fichas', 'POST', { nome })
  if (!res.ok) throw new Error('Erro ao criar ficha')
  return res.json()
}

/**
 * Não lança: erro de server action é mascarado no navegador, então o motivo da API (por exemplo,
 * "property nivelExperiencia should not exist") viaja como dado e a ficha o mostra ao usuário.
 */
export async function updateFicha(id: number, data: EnvioDaFicha): Promise<ResultadoDeSalvar> {
  let res: Response
  try {
    res = await authFetch(`/fichas/${id}`, 'PATCH', data)
  } catch {
    return { ok: false, error: 'Servidor indisponível', recusado: false }
  }
  if (res.ok) {
    const salva = (await res.json()) as Pick<FichaPersonagem, 'pvAtual' | 'morrendo' | 'subidasLiberadas'>
    return { ok: true, pvAtual: salva.pvAtual, morrendo: salva.morrendo, subidasLiberadas: salva.subidasLiberadas }
  }

  const corpo = (await res.json().catch(() => null)) as { message?: unknown } | null
  const motivo = Array.isArray(corpo?.message) ? corpo.message.join('; ') : corpo?.message
  const error = typeof motivo === 'string' && motivo ? motivo : `Erro ${res.status}`
  console.error('[updateFicha] API recusou o PATCH:', error, '| campos:', Object.keys(data).join(', '))
  return { ok: false, error, recusado: res.status === 400 || res.status === 413 }
}

export async function shareFicha(id: number): Promise<ActionResult<{ shareToken: string }>> {
  return apiRequest(`/fichas/${id}/share`, 'POST')
}

export async function unshareFicha(id: number): Promise<ActionResult> {
  return apiRequest(`/fichas/${id}/share`, 'DELETE')
}

/** O link do retrato para transmissão (OBS). Só o dono. */
export async function criarRetrato(id: number): Promise<ActionResult<{ retratoToken: string }>> {
  return apiRequest(`/fichas/${id}/retrato`, 'POST')
}

export async function revogarRetrato(id: number): Promise<boolean> {
  const res = await authFetch(`/fichas/${id}/retrato`, 'DELETE')
  return res.ok
}

export async function deleteFicha(id: number): Promise<ActionResult> {
  return apiRequest(`/fichas/${id}`, 'DELETE')
}

export async function criarFichaNaCampanha(
  campanhaId: number,
  nome?: string,
): Promise<ActionResult<{ id: number; codigo: string }>> {
  return apiRequest('/fichas', 'POST', { nome: nome || undefined, campanhaId })
}

export async function clonarFicha(id: number, campanhaId: number): Promise<ActionResult<{ id: number; codigo: string }>> {
  return apiRequest(`/fichas/${id}/clonar`, 'POST', { campanhaId })
}

/**
 * Criação guiada: cria a ficha (já na campanha, se houver) e grava tudo o que o jogador escolheu.
 * Se a gravação falhar, a ficha recém-criada é apagada para não sobrar uma ficha em branco.
 */
export async function criarFichaGuiada(
  dados: Partial<FichaPersonagem>,
  campanhaId?: number,
): Promise<ActionResult<{ id: number; codigo: string }>> {
  const criada = await apiRequest<{ id: number; codigo: string }>('/fichas', 'POST', { nome: dados.nome, campanhaId })
  if (!criada.ok) return criada

  const salva = await apiRequest(`/fichas/${criada.data.id}`, 'PATCH', dados)
  if (!salva.ok) {
    await apiRequest(`/fichas/${criada.data.id}`, 'DELETE')
    return { ok: false, error: salva.error }
  }
  return { ok: true, data: criada.data }
}

/** Manda um teste com d20 para o retrato do OBS. Falha é silenciosa: a rolagem na ficha já valeu. */
export async function enviarRolagemAoRetrato(fichaId: number, dado: number, bonus: number): Promise<boolean> {
  try {
    const res = await authFetch(`/fichas/${fichaId}/retrato/rolagem`, 'POST', { dado, bonus })
    // Só um "não" claro da API conta como ficha sem link; falha passageira segue tentando.
    return res.status !== 200 || ((await res.json()) as { ativo: boolean }).ativo
  } catch (erro) {
    console.error('[enviarRolagemAoRetrato]', erro)
    return true
  }
}
