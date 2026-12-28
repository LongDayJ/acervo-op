'use server'

import { cookies } from 'next/headers'
import { apiRequest, type ActionResult } from '@/lib/api'
import { COOKIE_NOME, getSession } from '@/lib/session'

export async function salvarNome(nome: string): Promise<ActionResult> {
  const session = await getSession()
  if (!session) return { ok: false, error: 'Sessão expirada' }

  const res = await apiRequest<{ name: string }>('/auth/account', 'PATCH', { name: nome })
  if (!res.ok) return res

  ;(await cookies()).set(COOKIE_NOME, `${session.id}.${res.data.name}`, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 8 * 60 * 60, // mesma duração do JWT
  })
  return { ok: true, data: undefined }
}
