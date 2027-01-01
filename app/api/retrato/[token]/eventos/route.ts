import { NextResponse } from 'next/server'
import { API_URL } from '@/lib/api'
import { TOKEN_DO_RETRATO } from '@/lib/retrato'

export const dynamic = 'force-dynamic'

/** Repassa os eventos da API ao OBS. Sem sessão de propósito: o token do link é a credencial. */
export async function GET(req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params
  if (!TOKEN_DO_RETRATO.test(token)) return new NextResponse(null, { status: 404 })

  // Quando o OBS fecha a fonte, `req.signal` encerra também a conexão com a API.
  const upstream = await fetch(`${API_URL}/fichas/retrato/${token}/eventos`, {
    cache: 'no-store',
    headers: { Accept: 'text/event-stream' },
    signal: req.signal,
  }).catch(() => null)
  if (!upstream) return new NextResponse(null, { status: 502 })
  if (!upstream.ok || !upstream.body) {
    await upstream.body?.cancel()
    return new NextResponse(null, { status: upstream.ok ? 502 : upstream.status })
  }

  return new NextResponse(upstream.body, {
    headers: {
      'Content-Type': 'text/event-stream',
      // no-transform: compressão ou proxy no caminho segurariam os eventos.
      'Cache-Control': 'no-store, no-transform',
      'X-Accel-Buffering': 'no',
    },
  })
}
