'use server'

import { cookies } from 'next/headers'

const API = process.env.API_URL ?? 'http://localhost:3001'

export type ChangePasswordState = { error: string } | { success: true } | null

export async function changePasswordAction(
  _: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  const newPassword = formData.get('newPassword') as string
  const confirm    = formData.get('confirm') as string
  // Ausente na troca obrigatória do primeiro acesso.
  const currentPassword = (formData.get('currentPassword') as string | null) || undefined

  if (!newPassword || newPassword.length < 6) return { error: 'Senha mínima: 6 caracteres' }
  if (newPassword !== confirm) return { error: 'As senhas não coincidem' }

  const cookieStore = await cookies()
  const jwt = cookieStore.get('jwt')?.value
  if (!jwt) return { error: 'Sessão expirada. Faça login novamente.' }

  let res: Response
  try {
    res = await fetch(`${API}/auth/change-password`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${jwt}`,
      },
      body: JSON.stringify({ newPassword, currentPassword }),
    })
  } catch {
    return { error: 'Servidor indisponível' }
  }

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { message?: string | string[] } | null
    const message = Array.isArray(body?.message) ? body.message.join('; ') : body?.message
    return { error: message || 'Erro ao trocar senha' }
  }

  // Limpar cookie — usuário precisa logar novamente com a nova senha
  cookieStore.delete('jwt')

  return { success: true }
}
