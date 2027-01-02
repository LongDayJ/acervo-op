import { NextResponse } from 'next/server'
import { apiRequest, getJwt } from '@/lib/api'

// Leitura em intervalo pela ficha. Fica fora das server actions para nao disputar fila com o salvamento.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  if (!/^\d{1,10}$/.test(id)) return NextResponse.json({ message: 'Ficha invalida' }, { status: 400 })
  if (!(await getJwt())) return NextResponse.json({ message: 'Nao autenticado' }, { status: 401 })

  const r = await apiRequest<{ subidasLiberadas: number }>(`/fichas/${id}/subida`)
  if (!r.ok) return NextResponse.json({ message: r.error }, { status: 502 })
  return NextResponse.json(r.data, { headers: { 'Cache-Control': 'private, no-store' } })
}
