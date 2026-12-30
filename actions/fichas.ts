'use server'

import { cookies } from 'next/headers'
import type { FichaListItem, FichaPersonagem, FichaVisao } from '@/lib/types'
import { apiRequest, type ActionResult } from '@/lib/api'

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
export async function updateFicha(id: number, data: Partial<FichaPersonagem>): Promise<ActionResult<FichaPersonagem>> {
  const r = await apiRequest<FichaPersonagem>(`/fichas/${id}`, 'PATCH', data)
  if (!r.ok) console.error('[updateFicha] API recusou o PATCH:', r.error, '| campos:', Object.keys(data).join(', '))
  return r
}

export async function shareFicha(id: number): Promise<{ shareToken: string }> {
  const res = await authFetch(`/fichas/${id}/share`, 'POST')
  if (!res.ok) throw new Error('Erro ao compartilhar ficha')
  return res.json()
}

export async function unshareFicha(id: number): Promise<void> {
  await authFetch(`/fichas/${id}/share`, 'DELETE')
}

/** O link do retrato para transmissão (OBS). Só o dono. */
export async function criarRetrato(id: number): Promise<ActionResult<{ retratoToken: string }>> {
  return apiRequest(`/fichas/${id}/retrato`, 'POST')
}

export async function revogarRetrato(id: number): Promise<boolean> {
  const res = await authFetch(`/fichas/${id}/retrato`, 'DELETE')
  return res.ok
}

export async function deleteFicha(id: number): Promise<void> {
  const res = await authFetch(`/fichas/${id}`, 'DELETE')
  if (!res.ok) throw new Error('Erro ao excluir ficha')
}

export async function criarFichaNaCampanha(
  campanhaId: number,
  nome?: string,
): Promise<ActionResult<{ id: number }>> {
  return apiRequest('/fichas', 'POST', { nome: nome || undefined, campanhaId })
}

export async function clonarFicha(id: number, campanhaId: number): Promise<ActionResult<{ id: number }>> {
  return apiRequest(`/fichas/${id}/clonar`, 'POST', { campanhaId })
}

/**
 * Criação guiada: cria a ficha (já na campanha, se houver) e grava tudo o que o jogador escolheu.
 * Se a gravação falhar, a ficha recém-criada é apagada para não sobrar uma ficha em branco.
 */
export async function criarFichaGuiada(
  dados: Partial<FichaPersonagem>,
  campanhaId?: number,
): Promise<ActionResult<{ id: number }>> {
  const criada = await apiRequest<{ id: number }>('/fichas', 'POST', { nome: dados.nome, campanhaId })
  if (!criada.ok) return criada

  const salva = await apiRequest(`/fichas/${criada.data.id}`, 'PATCH', dados)
  if (!salva.ok) {
    await apiRequest(`/fichas/${criada.data.id}`, 'DELETE')
    return { ok: false, error: salva.error }
  }
  return { ok: true, data: { id: criada.data.id } }
}

/** Manda um teste com d20 para o retrato do OBS. Falha é silenciosa: a rolagem na ficha já valeu. */
export async function enviarRolagemAoRetrato(fichaId: number, dado: number, bonus: number): Promise<void> {
  try {
    await authFetch(`/fichas/${fichaId}/retrato/rolagem`, 'POST', { dado, bonus })
  } catch (erro) {
    console.error('[enviarRolagemAoRetrato]', erro)
  }
}
