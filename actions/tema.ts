'use server'

import { cookies } from 'next/headers'
import { apiRequest, type ActionResult } from '@/lib/api'
import { getSession } from '@/lib/session'
import { COOKIE_TEMA, ehTema, valorCookieTema, type Tema } from '@/lib/temas'

export async function salvarTema(tema: Tema): Promise<ActionResult> {
  const session = await getSession()
  if (!session || !ehTema(tema)) return { ok: false, error: 'Tema inválido ou sessão expirada' }

  const res = await apiRequest('/auth/preferences', 'PATCH', { theme: tema })
  if (!res.ok) return res

  ;(await cookies()).set(COOKIE_TEMA, valorCookieTema(session.id, tema), {
    path: '/',
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 365,
  })
  return { ok: true, data: undefined }
}
