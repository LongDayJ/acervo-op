'use client'

import { useMemo, useState } from 'react'
import { cn, getTipoStyle, getElementStyle } from '@/lib/utils'
import { CatalogoBase, ordenacaoDe, type ColunaCatalogo } from '@/components/catalogo/catalogo-base'
import { PoderDetail } from '@/components/poder-detail'
import { alternar, lista, soValidos, type ParamsIniciais } from '@/lib/catalogo-url'
import { combina, nomePrimeiro } from '@/lib/busca'
import type { Poder, Elemento } from '@/lib/types'

const ATRIBUTOS = ['For', 'Agi', 'Int', 'Pre', 'Vig', 'NEX']
/** Na lista, só as classes levam selo: Geral e Paranormal são texto, para não repetir a cor de uma classe ou de um elemento. */
const TIPO_EM_TEXTO: Record<string, string> = {
  Geral: 'text-foreground/85',
  Paranormal: 'font-semibold text-violet-600 dark:text-violet-400',
}

const ORDENS = ['nome', 'nome-desc', 'tipo', 'tipo-desc', 'fonte', 'fonte-desc'] as const
type Ordem = (typeof ORDENS)[number]

/** O requisito vem como frase ("For 2 ou Agi 2"): procura o atributo como palavra dentro dela. */
function atende(p: Poder, requisito: string): boolean {
  if (requisito === 'Nenhum') return !p.requisitos || p.requisitos.length === 0
  return p.requisitos?.some((r) => new RegExp(`\\b${requisito}\\b`).test(r)) ?? false
}

interface Props {
  poderes: Poder[]
  tipos: string[]
  elementos: Elemento[]
  inicial: ParamsIniciais
}

export function PoderesClient({ poderes, tipos, elementos, inicial }: Props) {
  const nomeFonte = (p: Poder) => p.fonte.abreviacao ?? p.fonte.nome
  const fontesTodas = useMemo(() => [...new Set(poderes.map(nomeFonte))].sort(), [poderes])
  const reqsTodos = useMemo(() => {
    const achados = new Set<string>()
    let semRequisito = false
    for (const p of poderes) {
      if (!p.requisitos || p.requisitos.length === 0) { semRequisito = true; continue }
      for (const a of ATRIBUTOS) if (atende(p, a)) achados.add(a)
    }
    return [...(semRequisito ? ['Nenhum'] : []), ...ATRIBUTOS.filter((a) => achados.has(a))]
  }, [poderes])

  const [busca, setBusca] = useState(inicial.q ?? '')
  const [tiposSel, setTiposSel] = useState(soValidos(lista(inicial, 'tipo'), tipos))
  const [elsSel, setElsSel] = useState(soValidos(lista(inicial, 'elementos'), elementos.map((e) => e.nome)))
  const [reqs, setReqs] = useState(soValidos(lista(inicial, 'req'), reqsTodos))
  const [fontes, setFontes] = useState(soValidos(lista(inicial, 'fonte'), fontesTodas))
  const [ordem, setOrdem] = useState<Ordem>(ORDENS.some((o) => o === inicial.ordem) ? (inicial.ordem as Ordem) : 'nome')

  const filtrados = useMemo(() => {
    const l = poderes.filter(
      (p) =>
        combina([p.nome, p.descricao], busca) &&
        (tiposSel.length === 0 || tiposSel.includes(p.tipo)) &&
        (elsSel.length === 0 || (p.elemento !== null && elsSel.includes(p.elemento.nome))) &&
        (reqs.length === 0 || reqs.some((r) => atende(p, r))) &&
        (fontes.length === 0 || fontes.includes(nomeFonte(p))),
    )
    const nome = (a: Poder, b: Poder) => a.nome.localeCompare(b.nome, 'pt-BR')
    const sentido = ordem.endsWith('-desc') ? -1 : 1
    const ordenada = [...l].sort((a, b) => {
      if (ordem.startsWith('tipo')) return sentido * (tipos.indexOf(a.tipo) - tipos.indexOf(b.tipo)) || nome(a, b)
      if (ordem.startsWith('fonte')) return sentido * nomeFonte(a).localeCompare(nomeFonte(b)) || nome(a, b)
      return sentido * nome(a, b)
    })
    return nomePrimeiro(ordenada, busca, (p) => p.nome)
  }, [poderes, busca, tiposSel, elsSel, reqs, fontes, ordem, tipos])

  const temFiltro = busca.trim() !== '' || tiposSel.length > 0 || elsSel.length > 0 || reqs.length > 0 || fontes.length > 0
  const colunas: ColunaCatalogo<Poder>[] = [
    { rotulo: 'Nome', ordenacao: ordenacaoDe(ordem, setOrdem, 'nome', 'nome-desc'), celula: (p) => p.nome },
    { rotulo: 'Tipo', className: 'w-28', ordenacao: ordenacaoDe(ordem, setOrdem, 'tipo', 'tipo-desc'), celula: (p) => <span className={TIPO_EM_TEXTO[p.tipo] ?? cn('inline-block rounded px-[6px] py-[2px] text-[10px] font-medium leading-tight', getTipoStyle(p.tipo).pill)}>{p.tipo}</span> },
    {
      rotulo: 'Elemento',
      className: 'w-28 max-sm:hidden lg:max-xl:hidden',
      celula: (p) => (p.elemento ? <span className={cn('inline-block rounded px-[6px] py-[2px] text-[10px] font-medium leading-tight', getElementStyle(p.elemento.nome).pill)}>{p.elemento.nome}</span> : '—'),
    },
    { rotulo: 'Requisitos', className: 'w-40 max-sm:hidden lg:max-xl:hidden', celula: (p) => <span title={p.requisitos?.join(', ')}>{p.requisitos?.length ? p.requisitos.join(', ') : '—'}</span> },
    { rotulo: 'Fonte', className: 'w-20 max-sm:hidden', ordenacao: ordenacaoDe(ordem, setOrdem, 'fonte', 'fonte-desc'), celula: nomeFonte },
  ]

  return (
    <CatalogoBase
      titulo="Poderes"
      telaCheia
      filtrados={filtrados}
      totalGeral={poderes.length}
      chaveDe={(p) => p.slug}
      itemInicial={inicial.item ?? null}
      rotuloLista="Lista de poderes"
      rotuloFicha="Ficha do poder"
      onLimpar={() => { setBusca(''); setTiposSel([]); setElsSel([]); setReqs([]); setFontes([]) }}
      temFiltro={temFiltro}
      params={{
        q: busca.trim() || undefined,
        tipo: tiposSel.join(',') || undefined,
        elementos: elsSel.join(',') || undefined,
        req: reqs.join(',') || undefined,
        fonte: fontes.join(',') || undefined,
        ordem: ordem !== 'nome' ? ordem : undefined,
      }}
      colunas={colunas}
      busca={{ valor: busca, onChange: setBusca, placeholder: 'Buscar por nome ou descrição…', rotulo: 'Buscar poder' }}
      grupos={[
        {
          rotulo: 'Tipo',
          opcoes: tipos.map((t) => ({ valor: t, contagem: poderes.filter((p) => p.tipo === t).length, classeInativa: getTipoStyle(t).filter, classeAtiva: getTipoStyle(t).active })),
          selecionados: tiposSel,
          onAlternar: (v) => setTiposSel((l) => alternar(l, v)),
        },
        {
          rotulo: 'Elemento',
          opcoes: elementos.map((e) => ({ valor: e.nome, contagem: poderes.filter((p) => p.elemento?.nome === e.nome).length, classeInativa: getElementStyle(e.nome).filter, classeAtiva: getElementStyle(e.nome).active })),
          selecionados: elsSel,
          onAlternar: (v) => setElsSel((l) => alternar(l, v)),
        },
        {
          rotulo: 'Requisito',
          opcoes: reqsTodos.map((r) => ({ valor: r, contagem: poderes.filter((p) => atende(p, r)).length })),
          selecionados: reqs,
          onAlternar: (v) => setReqs((l) => alternar(l, v)),
        },
        {
          rotulo: 'Fonte',
          opcoes: fontesTodas.map((f) => ({ valor: f, contagem: poderes.filter((p) => nomeFonte(p) === f).length })),
          selecionados: fontes,
          onAlternar: (v) => setFontes((l) => alternar(l, v)),
        },
      ]}
      renderFicha={(p) => <PoderDetail poder={p} />}
    />
  )
}
