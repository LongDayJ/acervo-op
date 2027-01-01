import { NextResponse } from 'next/server'
import { getRituais, getPoderes, getOrigens, getTrilhas, getArmas, getItens, getProtecoes, getAmeacas, getModificacoes, getCondicoes } from '@/lib/data'
import { getSession } from '@/lib/session'

export async function GET() {
  if (!(await getSession())) {
    return NextResponse.json({ message: 'Nao autenticado' }, { status: 401 })
  }

  try {
    // Fontes novas não derrubam a busca inteira se alguma falhar.
    const [rituais, poderes, origens, trilhas, armas, itens, protecoes, ameacas, modificacoes, condicoes] = await Promise.all([
      getRituais(),
      getPoderes(),
      getOrigens(),
      getTrilhas().catch(() => []),
      getArmas().catch(() => []),
      getItens().catch(() => []),
      getProtecoes().catch(() => []),
      getAmeacas().catch(() => []),
      getModificacoes().catch(() => []),
      getCondicoes().catch(() => []),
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
      // O href leva direto à ficha do item (o cliente de Equipamentos identifica por a/i/p/m + id).
      armas: armas.map((a) => ({ nome: a.nome, slug: a.slug, tipo: 'Arma', fonte: a.fonte.abreviacao ?? a.fonte.nome, href: `/armas?item=a${a.id}` })),
      equipamentos: [
        ...itens.map((i) => ({ nome: i.nome, slug: i.slug, tipo: i.tipo, fonte: i.fonte?.abreviacao ?? i.fonte?.nome ?? '', href: `/equipamentos?item=i${i.id}` })),
        ...protecoes.map((p) => ({ nome: p.nome, slug: p.slug, tipo: 'Proteção', fonte: p.fonte?.abreviacao ?? p.fonte?.nome ?? '', href: `/equipamentos?item=p${p.id}` })),
      ],
      ameacas: ameacas.map((a) => ({
        nome: a.nome,
        slug: a.slug,
        tipo: [a.vd !== null ? `VD ${a.vd}` : null, a.elemento].filter(Boolean).join(' · ') || a.categoria,
        fonte: a.fonte?.abreviacao ?? a.fonte?.nome ?? '',
        href: `/ameacas?ameaca=${a.slug}`,
      })),
      modificacoes: modificacoes.map((m) => ({
        nome: m.nome,
        slug: m.slug,
        tipo: m.maldicao ? ['Maldição', m.elemento].filter(Boolean).join(' · ') : 'Modificação',
        fonte: m.fonte?.abreviacao ?? m.fonte?.nome ?? '',
        href: `/modificacoes?item=m${m.id}`,
      })),
      // Sem página própria: o texto vai junto e abre na própria busca.
      condicoes: condicoes.map((c) => ({
        nome: c.nome,
        slug: c.slug,
        tipo: c.tipo ?? undefined,
        fonte: c.fonte?.abreviacao ?? c.fonte?.nome ?? '',
        descricao: c.descricao,
      })),
    })
  } catch (err) {
    console.error('[/api/search] falha ao buscar dados:', err)
    return NextResponse.json({ message: 'Busca indisponível' }, { status: 503 })
  }
}
