import { NextResponse } from 'next/server'
import { API_URL } from '@/lib/api'
import { TOKEN_DO_RETRATO } from '@/lib/retrato'

export async function GET(_req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params
  if (!TOKEN_DO_RETRATO.test(token)) return new NextResponse(null, { status: 404 })

  const upstream = await fetch(`${API_URL}/fichas/retrato/${token}/avatar`, { cache: 'no-store' }).catch(() => null)
  if (!upstream) return new NextResponse(null, { status: 502 })
  if (!upstream.ok) return new NextResponse(null, { status: upstream.status })

  return new NextResponse(await upstream.arrayBuffer(), {
    headers: {
      'Content-Type': upstream.headers.get('content-type') ?? 'image/webp',
      'Cache-Control': 'private, no-cache',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
