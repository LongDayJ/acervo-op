import { NextResponse } from 'next/server'
import { getRituais, getPoderes, getOrigens, getTrilhas, getArmas, getItens, getProtecoes, getAmeacas } from '@/lib/data'
import { getSession } from '@/lib/session'

export async function GET() {
  if (!(await getSession())) {
    return NextResponse.json({ message: 'Nao autenticado' }, { status: 401 })
  }

  try {
    // Fontes novas não derrubam a busca inteira se alguma falhar.
    const [rituais, poderes, origens, trilhas, armas, itens, protecoes, ameacas] = await Promise.all([
      getRituais(),
      getPoderes(),
      getOrigens(),
      getTrilhas().catch(() => []),
      getArmas().catch(() => []),
      getItens().catch(() => []),
      getProtecoes().catch(() => []),
      getAmeacas().catch(() => []),
    ])

    return NextResponse.json({
      rituais: rituais.map((r) => ({
        nome: r.nome,
        slug: r.slug,
        elementos: r.elementos,
        fonte: r.fonte.abreviacao ?? r.fonte.nome,
        href: `/rituais?item=${r.slug}`,
      })),
      poderes: poderes.map((p) => ({
        nome: p.nome,
        slug: p.slug,
        tipo: p.tipo,
        fonte: p.fonte.abreviacao ?? p.fonte.nome,
        href: `/poderes?item=${p.slug}`,
      })),
      origens: origens.map((o) => ({
        nome: o.nome,
        slug: o.slug,
        pericias: o.periciasTreinadas ?? [],
        fonte: o.fonte.abreviacao ?? o.fonte.nome,
        href: `/origens?item=${o.slug}`,
      })),
      trilhas: trilhas.map((t) => ({
        nome: t.nome,
        slug: t.slug,
        tipo: t.classe?.nome ?? 'Trilha',
        fonte: t.fonte.abreviacao ?? t.fonte.nome,
        href: `/trilhas?item=${t.slug}`,
      })),
      // O href leva direto à ficha do item (o cliente de Equipamentos identifica por a/i/p + id).
      equipamentos: [
        ...armas.map((a) => ({ nome: a.nome, slug: a.slug, tipo: 'Arma', fonte: a.fonte.abreviacao ?? a.fonte.nome, href: `/equipamentos?aba=armas&item=a${a.id}` })),
        ...itens.map((i) => ({ nome: i.nome, slug: i.slug, tipo: i.tipo, fonte: i.fonte?.abreviacao ?? i.fonte?.nome ?? '', href: `/equipamentos?aba=itens&item=i${i.id}` })),
        ...protecoes.map((p) => ({ nome: p.nome, slug: p.slug, tipo: 'Proteção', fonte: p.fonte?.abreviacao ?? p.fonte?.nome ?? '', href: `/equipamentos?aba=protecoes&item=p${p.id}` })),
      ],
      ameacas: ameacas.map((a) => ({
        nome: a.nome,
        slug: a.slug,
        tipo: [a.vd !== null ? `VD ${a.vd}` : null, a.elemento].filter(Boolean).join(' · ') || a.categoria,
        fonte: a.fonte?.abreviacao ?? a.fonte?.nome ?? '',
        href: `/ameacas?ameaca=${a.slug}`,
      })),
    })
  } catch (err) {
    console.error('[/api/search] falha ao buscar dados:', err)
    return NextResponse.json(
      { rituais: [], poderes: [], origens: [], trilhas: [], equipamentos: [], ameacas: [] },
      { status: 503 },
    )
  }
}
