import { NextRequest, NextResponse } from 'next/server'
import { API_URL, getJwt } from '@/lib/api'

// Proxy da capa da campanha, no mesmo molde do avatar da ficha: o JWT fica em cookie httpOnly
// do front, e a API faz a checagem de acesso (membro le, so o mestre altera).

const MAX_UPLOAD_BYTES = 3 * 1024 * 1024

type Ctx = { params: Promise<{ id: string }> }

async function resolve(ctx: Ctx): Promise<{ id: string; jwt: string } | NextResponse> {
  const { id } = await ctx.params
  if (!/^\d{1,10}$/.test(id)) return NextResponse.json({ message: 'Campanha invalida' }, { status: 400 })

  const jwt = await getJwt()
  if (!jwt) return NextResponse.json({ message: 'Nao autenticado' }, { status: 401 })

  return { id, jwt }
}

export async function GET(req: NextRequest, ctx: Ctx) {
  const ctxOk = await resolve(ctx)
  if (ctxOk instanceof NextResponse) return ctxOk

  const ifNoneMatch = req.headers.get('if-none-match')
  const upstream = await fetch(`${API_URL}/campanhas/${ctxOk.id}/capa`, {
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${ctxOk.jwt}`,
      ...(ifNoneMatch ? { 'If-None-Match': ifNoneMatch } : {}),
    },
  }).catch(() => null)

  if (!upstream) return NextResponse.json({ message: 'Servidor indisponível. Tente de novo em instantes.' }, { status: 502 })

  if (upstream.status === 304) {
    return new NextResponse(null, {
      status: 304,
      headers: { ETag: upstream.headers.get('etag') ?? '', 'Cache-Control': 'private, no-cache' },
    })
  }
  if (!upstream.ok) return new NextResponse(null, { status: upstream.status })

  return new NextResponse(await upstream.arrayBuffer(), {
    status: 200,
    headers: {
      'Content-Type': upstream.headers.get('content-type') ?? 'image/webp',
      'Cache-Control': 'private, no-cache',
      'X-Content-Type-Options': 'nosniff',
      ...(upstream.headers.get('etag') ? { ETag: upstream.headers.get('etag') as string } : {}),
    },
  })
}

export async function PUT(req: NextRequest, ctx: Ctx) {
  const ctxOk = await resolve(ctx)
  if (ctxOk instanceof NextResponse) return ctxOk

  const incoming = await req.formData().catch(() => null)
  const file = incoming?.get('file')
  if (!(file instanceof File)) {
    return NextResponse.json({ message: 'Envie o arquivo no campo "file"' }, { status: 400 })
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ message: 'Imagem acima de 3 MB' }, { status: 413 })
  }

  const form = new FormData()
  form.append('file', file, 'capa')

  const upstream = await fetch(`${API_URL}/campanhas/${ctxOk.id}/capa`, {
    method: 'PUT',
    cache: 'no-store',
    headers: { Authorization: `Bearer ${ctxOk.jwt}` },
    body: form,
  }).catch(() => null)

  if (!upstream) return NextResponse.json({ message: 'Servidor indisponível. Tente de novo em instantes.' }, { status: 502 })
  if (upstream.ok) return new NextResponse(null, { status: 204 })

  const body: unknown = await upstream.json().catch(() => null)
  return NextResponse.json(body ?? { message: `Erro ${upstream.status}` }, { status: upstream.status })
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const ctxOk = await resolve(ctx)
  if (ctxOk instanceof NextResponse) return ctxOk

  const upstream = await fetch(`${API_URL}/campanhas/${ctxOk.id}/capa`, {
    method: 'DELETE',
    cache: 'no-store',
    headers: { Authorization: `Bearer ${ctxOk.jwt}` },
  }).catch(() => null)

  if (!upstream) return NextResponse.json({ message: 'Servidor indisponível. Tente de novo em instantes.' }, { status: 502 })
  if (upstream.ok) return new NextResponse(null, { status: 204 })

  const body: unknown = await upstream.json().catch(() => null)
  return NextResponse.json(body ?? { message: `Erro ${upstream.status}` }, { status: upstream.status })
}
