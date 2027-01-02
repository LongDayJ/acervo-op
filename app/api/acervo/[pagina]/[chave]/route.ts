import { NextResponse } from 'next/server'
import type { Consulta } from '@/lib/consulta'
import { getAmeaca, getAmeacas, getArmas, getItens, getModificacoes, getOrigens, getPoderes, getProtecoes, getRituais, getTrilhas } from '@/lib/data'
import { getSession } from '@/lib/session'

const comSlug = <T extends { slug: string }>(lista: T[], slug: string) => lista.find((x) => x.slug === slug)
/** Itens numerados têm uma letra antes do id, como no endereço das páginas: "a12", "i3". */
const comId = <T extends { id: number }>(lista: T[], chave: string) => lista.find((x) => String(x.id) === chave.slice(1))

async function achar(pagina: string, chave: string): Promise<Consulta | null> {
  const se = <C extends Consulta>(tipo: C['tipo'], dados: C['dados'] | undefined) => (dados ? ({ tipo, dados } as C) : null)
  switch (pagina) {
    case 'rituais':
      return se('rituais', comSlug(await getRituais(), chave))
    case 'poderes':
      return se('poderes', comSlug(await getPoderes(), chave))
    case 'origens':
      return se('origens', comSlug(await getOrigens(), chave))
    case 'trilhas':
      return se('trilhas', comSlug(await getTrilhas(), chave))
    case 'ameacas':
      return comSlug(await getAmeacas(), chave) ? { tipo: 'ameacas', dados: await getAmeaca(chave) } : null
    case 'armas':
      return se('armas', comId(await getArmas(), chave))
    case 'equipamentos':
      return chave.startsWith('p') ? se('protecoes', comId(await getProtecoes(), chave)) : se('itens', comId(await getItens(), chave))
    case 'modificacoes':
      return se('modificacoes', comId(await getModificacoes(), chave))
    default:
      return null
  }
}

export async function GET(_req: Request, ctx: { params: Promise<{ pagina: string; chave: string }> }) {
  if (!(await getSession())) return NextResponse.json({ message: 'Nao autenticado' }, { status: 401 })
  const { pagina, chave } = await ctx.params
  try {
    const consulta = await achar(pagina, chave)
    return consulta ? NextResponse.json(consulta) : NextResponse.json({ message: 'Nao encontrado' }, { status: 404 })
  } catch (err) {
    console.error('[/api/acervo] falha ao buscar dados:', err)
    return NextResponse.json({ message: 'Acervo indisponivel' }, { status: 503 })
  }
}
