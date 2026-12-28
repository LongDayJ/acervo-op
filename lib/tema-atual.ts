import { cookies } from 'next/headers'
import { apiRequest } from '@/lib/api'
import { COOKIE_TEMA, TEMA_PADRAO, ehTema, type Tema } from '@/lib/temas'

/** Tema do usuário: cookie (rápido) ou, sem cookie válido, a conta no banco. */
export async function getTema(userId: number | undefined): Promise<Tema> {
  if (userId === undefined) return TEMA_PADRAO

  const [dono, salvo] = (await cookies()).get(COOKIE_TEMA)?.value.split('.') ?? []
  if (dono === String(userId) && ehTema(salvo)) return salvo

  const res = await apiRequest<{ theme: string }>('/auth/preferences')
  return res.ok && ehTema(res.data.theme) ? res.data.theme : TEMA_PADRAO
}
