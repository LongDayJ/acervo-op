import { NextRequest, NextResponse } from 'next/server'
import { API_URL, getJwt } from '@/lib/api'

// Proxy do simbolo do ritual: o JWT fica em cookie httpOnly do front, como no avatar/capa.

type Ctx = { params: Promise<{ slug: string }> }

export async function GET(req: NextRequest, ctx: Ctx) {
  const { slug } = await ctx.params
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) return new NextResponse(null, { status: 400 })

  const variante = req.nextUrl.searchParams.get('variante') ?? ''
  if (variante.length > 40) return new NextResponse(null, { status: 400 })

  const jwt = await getJwt()
  if (!jwt) return new NextResponse(null, { status: 401 })

  const url = new URL(`${API_URL}/rituais/${slug}/simbolo`)
  if (variante) url.searchParams.set('variante', variante)

  const upstream = await fetch(url, { cache: 'no-store', headers: { Authorization: `Bearer ${jwt}` } }).catch(() => null)
  if (!upstream) return new NextResponse(null, { status: 502 })
  if (!upstream.ok) return new NextResponse(null, { status: upstream.status })

  return new NextResponse(await upstream.arrayBuffer(), {
    status: 200,
    headers: {
      'Content-Type': upstream.headers.get('content-type') ?? 'image/webp',
      'Cache-Control': 'private, max-age=604800',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
