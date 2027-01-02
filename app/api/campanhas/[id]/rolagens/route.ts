import { NextResponse, type NextRequest } from 'next/server'
import { apiRequest, getJwt } from '@/lib/api'
import type { RolagemDaCampanha } from '@/lib/types'

const FILTROS = ['fichaId', 'antes', 'depois'] as const

// Leitura em intervalo, fora das server actions para nao disputar fila com o que o mestre salva.
// A API confere o acesso: o jogador so recebe as rolagens das proprias fichas.
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const filtro = new URLSearchParams()
  for (const nome of FILTROS) {
    const valor = req.nextUrl.searchParams.get(nome)
    if (valor !== null) filtro.set(nome, valor)
  }
  if (![id, ...filtro.values()].every((v) => /^\d{1,10}$/.test(v))) return NextResponse.json({ message: 'Pedido invalido' }, { status: 400 })
  if (!(await getJwt())) return NextResponse.json({ message: 'Nao autenticado' }, { status: 401 })

  const r = await apiRequest<RolagemDaCampanha[]>(`/campanhas/${id}/rolagens?${filtro}`)
  if (!r.ok) return NextResponse.json({ message: r.error }, { status: 502 })
  return NextResponse.json(r.data, { headers: { 'Cache-Control': 'private, no-store' } })
}
