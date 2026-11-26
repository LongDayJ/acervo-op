'use server'

import { cookies } from 'next/headers'
import type { FichaListItem, FichaPersonagem } from '@/lib/types'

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

export async function createFicha(nome?: string): Promise<FichaPersonagem> {
  const res = await authFetch('/fichas', 'POST', { nome })
  if (!res.ok) throw new Error('Erro ao criar ficha')
  return res.json()
}

export async function updateFicha(id: number, data: Partial<FichaPersonagem>): Promise<FichaPersonagem> {
  const res = await authFetch(`/fichas/${id}`, 'PATCH', data)
  if (!res.ok) throw new Error('Erro ao salvar ficha')
  return res.json()
}

export async function shareFicha(id: number): Promise<{ shareToken: string }> {
  const res = await authFetch(`/fichas/${id}/share`, 'POST')
  if (!res.ok) throw new Error('Erro ao compartilhar ficha')
  return res.json()
}

export async function unshareFicha(id: number): Promise<void> {
  await authFetch(`/fichas/${id}/share`, 'DELETE')
}

export async function deleteFicha(id: number): Promise<void> {
  const res = await authFetch(`/fichas/${id}`, 'DELETE')
  if (!res.ok) throw new Error('Erro ao excluir ficha')
}
