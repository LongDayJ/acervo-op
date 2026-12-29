import { NextResponse } from 'next/server'
import { buscarRetrato } from '@/lib/retrato'

// Sem sessão de propósito: o OBS não tem login e o token do link é a credencial.
export async function GET(_req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params
  const { status, retrato } = await buscarRetrato(token)
  return NextResponse.json(retrato ?? { message: 'Retrato indisponivel' }, { status, headers: { 'Cache-Control': 'no-store' } })
}
