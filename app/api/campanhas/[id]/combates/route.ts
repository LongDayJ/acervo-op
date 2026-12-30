import { NextResponse } from 'next/server'
import { apiRequest, getJwt } from '@/lib/api'
import type { Combate } from '@/lib/types'

// Leitura em intervalo pela ficha. Fica fora das server actions para nao disputar fila com o salvamento.
// A API confere o acesso e devolve ao jogador a visao reduzida.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  if (!/^\d{1,10}$/.test(id)) return NextResponse.json({ message: 'Campanha invalida' }, { status: 400 })
  if (!(await getJwt())) return NextResponse.json({ message: 'Nao autenticado' }, { status: 401 })

  const r = await apiRequest<Combate[]>(`/campanhas/${id}/combates`)
  if (!r.ok) return NextResponse.json({ message: r.error }, { status: 502 })
  return NextResponse.json(r.data, { headers: { 'Cache-Control': 'private, no-store' } })
}
