'use client'

import { useMemo, useState } from 'react'
import { cn, getElementStyle } from '@/lib/utils'
import { CatalogoBase, ordenacaoDe, type ColunaCatalogo } from '@/components/catalogo/catalogo-base'
import { RitualDetail } from '@/components/ritual-detail'
import FiltroDeRituais from '@/components/FiltroDeRituais'
import { alternar, lista, soValidos, type ParamsIniciais } from '@/lib/catalogo-url'
import { combina, nomePrimeiro } from '@/lib/busca'
import type { Ritual } from '@/lib/types'

// 'livro' é a ordem de publicação: aparece como a ordenação da coluna Fonte.
const ORDENS = ['livro', 'livro-desc', 'nome', 'nome-desc', 'circulo-asc', 'circulo-desc', 'elemento', 'elemento-desc'] as const
type Ordem = (typeof ORDENS)[number]

interface Props {
  rituais: Ritual[]
  circles: string[]
  elementos: string[]
  inicial: ParamsIniciais
}

export function RituaisClient({ rituais, circles, elementos, inicial }: Props) {
  const fontesTodas = useMemo(() => [...new Set(rituais.map((r) => r.fonte.abreviacao ?? r.fonte.nome))].sort(), [rituais])
  const [busca, setBusca] = useState(inicial.q ?? '')
  const [circulos, setCirculos] = useState(soValidos(lista(inicial, 'circulo'), circles))
  const [els, setEls] = useState(soValidos(lista(inicial, 'elementos'), elementos))
  const [fontes, setFontes] = useState(soValidos(lista(inicial, 'fonte'), fontesTodas))
  const [ordem, setOrdem] = useState<Ordem>(ORDENS.some((o) => o === inicial.ordem) ? (inicial.ordem as Ordem) : 'livro')

  const filtrados = useMemo(() => {
    const l = rituais.filter(
      (r) =>
        combina([r.nome, r.descricao], busca) &&
        (circulos.length === 0 || circulos.includes(String(r.circulo))) &&
        (els.length === 0 || r.elementos.some((e) => els.includes(e))) &&
        (fontes.length === 0 || fontes.includes(r.fonte.abreviacao ?? r.fonte.nome)),
    )
    const nome = (a: Ritual, b: Ritual) => a.nome.localeCompare(b.nome, 'pt-BR')
    const ordenada = [...l].sort((a, b) => {
      if (ordem === 'nome') return nome(a, b)
      if (ordem === 'nome-desc') return nome(b, a)
      if (ordem === 'circulo-asc') return a.circulo - b.circulo || nome(a, b)
      if (ordem === 'circulo-desc') return b.circulo - a.circulo || nome(a, b)
      const elemento = () => a.elementos.join().localeCompare(b.elementos.join(), 'pt-BR')
      if (ordem === 'elemento') return elemento() || nome(a, b)
      if (ordem === 'elemento-desc') return -elemento() || nome(a, b)
      const livro = (a.fonte?.id ?? 0) - (b.fonte?.id ?? 0) || a.id - b.id
      return ordem === 'livro-desc' ? -livro : livro
    })
    return nomePrimeiro(ordenada, busca, (r) => r.nome)
  }, [rituais, busca, circulos, els, fontes, ordem])

  const temFiltro = busca.trim() !== '' || circulos.length > 0 || els.length > 0 || fontes.length > 0
  const colunas: ColunaCatalogo<Ritual>[] = [
    { rotulo: 'Nome', ordenacao: ordenacaoDe(ordem, setOrdem, 'nome', 'nome-desc'), celula: (r) => r.nome },
    { rotulo: 'Círc.', className: 'w-16', ordenacao: ordenacaoDe(ordem, setOrdem, 'circulo-asc', 'circulo-desc'), celula: (r) => `${r.circulo}º` },
    {
      rotulo: 'Elemento',
      className: 'w-24 sm:w-64 lg:w-24 xl:w-64',
      ordenacao: ordenacaoDe(ordem, setOrdem, 'elemento', 'elemento-desc'),
      celula: (r) => (
        <span className="flex flex-wrap gap-1 py-1" title={r.elementos.join(', ')}>
          {r.elementos.map((e) => (
            <span key={e} className={cn('inline-block rounded px-[6px] py-[2px] text-[10px] font-medium leading-tight', getElementStyle(e).pill)}>{e}</span>
          ))}
        </span>
      ),
    },
    { rotulo: 'Fonte', className: 'w-20 max-sm:hidden', ordenacao: ordenacaoDe(ordem, setOrdem, 'livro', 'livro-desc'), celula: (r) => r.fonte.abreviacao ?? r.fonte.nome },
  ]

  return (
    <CatalogoBase
      titulo="Rituais"
      telaCheia
      filtrados={filtrados}
      totalGeral={rituais.length}
      chaveDe={(r) => r.slug}
      itemInicial={inicial.item ?? null}
      rotuloLista="Lista de rituais"
      rotuloFicha="Ficha do ritual"
      onLimpar={() => { setBusca(''); setCirculos([]); setEls([]); setFontes([]) }}
      temFiltro={temFiltro}
      params={{
        q: busca.trim() || undefined,
        circulo: circulos.join(',') || undefined,
        elementos: els.join(',') || undefined,
        fonte: fontes.join(',') || undefined,
        ordem: ordem !== 'livro' ? ordem : undefined,
      }}
      colunas={colunas}
      busca={{ valor: busca, onChange: setBusca, placeholder: 'Buscar por nome ou descrição…', rotulo: 'Buscar ritual' }}
      grupos={[
        {
          rotulo: 'Círculo',
          semBotao: true,
          opcoes: circles.map((c) => ({ valor: c, rotulo: `${c}º`, contagem: rituais.filter((r) => String(r.circulo) === c).length })),
          selecionados: circulos,
          onAlternar: (v) => setCirculos((l) => alternar(l, v)),
        },
        {
          rotulo: 'Elemento',
          semBotao: true,
          opcoes: elementos.map((e) => ({ valor: e, contagem: rituais.filter((r) => r.elementos.includes(e)).length, classeInativa: getElementStyle(e).filter, classeAtiva: getElementStyle(e).active })),
          selecionados: els,
          onAlternar: (v) => setEls((l) => alternar(l, v)),
        },
        {
          rotulo: 'Fonte',
          opcoes: fontesTodas.map((f) => ({ valor: f, contagem: rituais.filter((r) => (r.fonte.abreviacao ?? r.fonte.nome) === f).length })),
          selecionados: fontes,
          onAlternar: (v) => setFontes((l) => alternar(l, v)),
        },
      ]}
      filtrosExtras={
        <FiltroDeRituais
          elementos={els}
          onElemento={(v) => setEls((l) => alternar(l, v))}
          circulos={circulos.map(Number)}
          onCirculo={(v) => setCirculos((l) => alternar(l, String(v)))}
        />
      }
      renderFicha={(r) => <RitualDetail ritual={r} />}
    />
  )
}
