'use client'

import { useMemo, useState } from 'react'
import { CatalogoBase, ordenacaoDe, type ColunaCatalogo } from '@/components/catalogo/catalogo-base'
import { OrigemDetail } from '@/components/origem-detail'
import { PericiasTexto, periciasDaFrase } from '@/components/pericias-badges'
import { alternar, lista, soValidos, type ParamsIniciais } from '@/lib/catalogo-url'
import { combina, nomePrimeiro } from '@/lib/busca'
import type { Origem } from '@/lib/types'

const ORDENS = ['nome', 'nome-desc', 'poder', 'poder-desc', 'fonte', 'fonte-desc'] as const
type Ordem = (typeof ORDENS)[number]

export function OrigensClient({ origens, inicial }: { origens: Origem[]; inicial: ParamsIniciais }) {
  const nomeFonte = (o: Origem) => o.fonte.abreviacao ?? o.fonte.nome
  const fontesTodas = useMemo(() => [...new Set(origens.map(nomeFonte))].sort(), [origens])
  const periciasTodas = useMemo(() => {
    const m = new Map<string, number>()
    for (const o of origens) for (const p of periciasDaFrase(o.periciasTreinadas)) m.set(p, (m.get(p) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'))
  }, [origens])

  const [busca, setBusca] = useState(inicial.q ?? '')
  const [pericias, setPericias] = useState(soValidos(lista(inicial, 'pericias'), periciasTodas.map(([p]) => p)))
  const [fontes, setFontes] = useState(soValidos(lista(inicial, 'fonte'), fontesTodas))
  const [ordem, setOrdem] = useState<Ordem>(ORDENS.some((o) => o === inicial.ordem) ? (inicial.ordem as Ordem) : 'nome')

  const filtrados = useMemo(() => {
    const l = origens.filter(
      (o) =>
        combina([o.nome, o.nomeDoPoder, o.descricao], busca) &&
        // Várias perícias: a origem precisa ter todas (afunila a procura por uma combinação).
        pericias.every((p) => periciasDaFrase(o.periciasTreinadas).includes(p)) &&
        (fontes.length === 0 || fontes.includes(nomeFonte(o))),
    )
    const porNome = (a: Origem, b: Origem) => a.nome.localeCompare(b.nome, 'pt-BR')
    const chaveOrdem = (o: Origem) => (ordem.startsWith('poder') ? o.nomeDoPoder : ordem.startsWith('fonte') ? nomeFonte(o) : o.nome)
    const sentido = ordem.endsWith('-desc') ? -1 : 1
    const ordenada = [...l].sort((a, b) => sentido * chaveOrdem(a).localeCompare(chaveOrdem(b), 'pt-BR') || porNome(a, b))
    return nomePrimeiro(ordenada, busca, (o) => o.nome)
  }, [origens, busca, pericias, fontes, ordem])

  const temFiltro = busca.trim() !== '' || pericias.length > 0 || fontes.length > 0
  const colunas: ColunaCatalogo<Origem>[] = [
    { rotulo: 'Nome', ordenacao: ordenacaoDe(ordem, setOrdem, 'nome', 'nome-desc'), celula: (o) => o.nome },
    { rotulo: 'Perícias', className: 'w-[38%] max-sm:hidden lg:max-xl:hidden', celula: (o) => <PericiasTexto frases={o.periciasTreinadas} /> },
    { rotulo: 'Poder', ordenacao: ordenacaoDe(ordem, setOrdem, 'poder', 'poder-desc'), celula: (o) => <span title={o.nomeDoPoder}>{o.nomeDoPoder}</span> },
    { rotulo: 'Fonte', className: 'w-20', ordenacao: ordenacaoDe(ordem, setOrdem, 'fonte', 'fonte-desc'), celula: nomeFonte },
  ]

  return (
    <CatalogoBase
      titulo="Origens"
      telaCheia
      filtrados={filtrados}
      totalGeral={origens.length}
      chaveDe={(o) => o.slug}
      itemInicial={inicial.item ?? null}
      rotuloLista="Lista de origens"
      rotuloFicha="Ficha da origem"
      onLimpar={() => { setBusca(''); setPericias([]); setFontes([]) }}
      temFiltro={temFiltro}
      params={{
        q: busca.trim() || undefined,
        pericias: pericias.join(',') || undefined,
        fonte: fontes.join(',') || undefined,
        ordem: ordem !== 'nome' ? ordem : undefined,
      }}
      colunas={colunas}
      busca={{ valor: busca, onChange: setBusca, placeholder: 'Buscar por nome, descrição ou poder…', rotulo: 'Buscar origem' }}
      grupos={[
        {
          rotulo: 'Fonte',
          opcoes: fontesTodas.map((f) => ({ valor: f, contagem: origens.filter((o) => nomeFonte(o) === f).length })),
          selecionados: fontes,
          onAlternar: (v) => setFontes((l) => alternar(l, v)),
        },
        {
          rotulo: 'Perícia',
          titulo: 'Perícia treinada (todas as marcadas)',
          opcoes: periciasTodas.map(([p, n]) => ({ valor: p, contagem: n })),
          selecionados: pericias,
          onAlternar: (v) => setPericias((l) => alternar(l, v)),
        },
      ]}
      renderFicha={(o) => <OrigemDetail origem={o} />}
    />
  )
}
