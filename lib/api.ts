import { cookies } from 'next/headers'

export const API_URL = process.env.API_URL ?? 'http://localhost:3001'

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string }

/** Extrai a mensagem do corpo de erro da API (string, ou array do ValidationPipe). */
function extractMessage(body: unknown, status: number): string {
  if (body && typeof body === 'object' && 'message' in body) {
    const { message } = body as { message: unknown }
    if (typeof message === 'string') return message
    if (Array.isArray(message)) return message.filter((m) => typeof m === 'string').join('; ')
  }
  return `Erro ${status}`
}

export async function getJwt(): Promise<string | undefined> {
  const cookieStore = await cookies()
  return cookieStore.get('jwt')?.value
}

/**
 * Chamada autenticada a API que nunca lanca: devolve { ok, data } ou { ok, error }.
 * Server actions em producao mascaram mensagens de Error, entao o erro viaja como dado.
 */
export async function apiRequest<T = void>(
  path: string,
  method = 'GET',
  body?: object,
): Promise<ActionResult<T>> {
  const jwt = await getJwt()

  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    return { ok: false, error: 'Servidor indisponível. Tente de novo em instantes.' }
  }

  if (!res.ok) {
    const parsed: unknown = await res.json().catch(() => null)
    return { ok: false, error: extractMessage(parsed, res.status) }
  }

  if (res.status === 204) return { ok: true, data: undefined as T }
  return { ok: true, data: (await res.json()) as T }
}
