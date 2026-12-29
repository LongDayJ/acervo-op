'use client'

import { ChevronRight } from 'lucide-react'
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { BarraFiltros, CatalogoBase, Etiqueta, ordenacaoDe, type ColunaCatalogo } from '@/components/catalogo/catalogo-base'
import type { GrupoBusca } from '@/components/catalogo/busca-inteligente'
import { MenuFiltro } from '@/components/menu-filtro'
import { cn, getElementStyle } from '@/lib/utils'
import { ALCANCE, EMPUNHADURA, PROFICIENCIA, SUBTIPO, TIPO_DANO } from '@/lib/arma-rotulos'
import type { AplicaA, Arma, ItemCatalogoApi, ModificacaoCatalogo, ProtecaoCatalogo } from '@/lib/types'

// ——— Modelo único: armas, itens, proteções, modificações e maldições viram a mesma "entrada" ———

type Tipo = 'arma' | 'item' | 'protecao' | 'modificacao' | 'maldicao'
export type PaginaEquipamentos = 'armas' | 'equipamentos' | 'modificacoes'
type Aba = 'armas' | 'todos' | 'todas' | 'modificacoes' | 'maldicoes'

interface Entrada {
  chave: string
  tipo: Tipo
  nome: string
  /** 0 a IV; nas modificações, o aumento de categoria (ex.: +I). */
  categoria: string | null
  espacos: number | null
  /** Subgrupo: proficiência (armas e proteções) ou tipo do item. */
  grupo: string
  elemento: string | null
  paranormal: boolean
  amaldicoado: boolean
  descricao: string
  fonte: string | null
  /** Números de consulta rápida (dano, crítico, defesa...). */
  numeros: { rotulo: string; valor: string }[]
  propriedades: { rotulo: string; valor: string }[]
  /** Características filtráveis (tipo de dano, ágil, "Armas"...). */
  caracteristicas: string[]
  resumo: string
}

const TIPO_ROTULO: Record<Tipo, string> = { arma: 'Arma', item: 'Item', protecao: 'Proteção', modificacao: 'Modificação', maldicao: 'Maldição' }
const TIPO_COR: Record<Tipo, string> = {
  arma: 'bg-red-500/15 text-red-600 dark:text-red-300',
  item: 'bg-sky-500/15 text-sky-600 dark:text-sky-300',
  protecao: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
  modificacao: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
  maldicao: 'bg-rose-500/15 text-rose-600 dark:text-rose-300',
}


const APLICA_ROTULO: Record<AplicaA, string> = {
  arma_corpo_a_corpo: 'Corpo a corpo',
  arma_disparo: 'Disparo',
  arma_fogo: 'Arma de fogo',
  municao: 'Munição',
  protecao_leve: 'Proteção leve',
  protecao_pesada: 'Proteção pesada',
  acessorio: 'Acessório',
  camera_aura: 'Câmera de aura',
}
const APLICA_GRUPO: Record<AplicaA, string> = {
  arma_corpo_a_corpo: 'Armas', arma_disparo: 'Armas', arma_fogo: 'Armas', municao: 'Munições',
  protecao_leve: 'Proteções', protecao_pesada: 'Proteções', acessorio: 'Acessórios', camera_aura: 'Acessórios',
}
const ROMANO = ['', 'I', 'II', 'III', 'IV']

function critico(margem: number, multi: number): string {
  const m = margem < 20 ? String(margem) : null
  const x = multi > 2 ? `x${multi}` : null
  return m && x ? `${m}/x${multi}` : (m ?? x ?? 'x2')
}

function montar(armas: Arma[], itens: ItemCatalogoApi[], protecoes: ProtecaoCatalogo[], modificacoes: ModificacaoCatalogo[]): Entrada[] {
  const out: Entrada[] = []
  for (const a of armas) {
    const dano = a.empunhadura === 'versatil' ? [a.danoUmaMao, a.danoDuasMaos].filter(Boolean).join(' / ') : (a.danoUmaMao ?? a.danoDuasMaos ?? '—')
    const crit = critico(a.criticoMargem, a.criticoMulti)
    const hab = [a.agil && 'Ágil', a.automatica && 'Automática', a.acoplavel && 'Acoplável'].filter((x): x is string => !!x)
    out.push({
      chave: `a${a.id}`, tipo: 'arma', nome: a.nome, categoria: a.categoria, espacos: a.espacos,
      grupo: PROFICIENCIA[a.proficiencia] ?? a.proficiencia, elemento: null, paranormal: a.paranormal, amaldicoado: false,
      descricao: a.descricao ?? '', fonte: a.fonte?.abreviacao ?? a.fonte?.nome ?? null,
      numeros: [
        { rotulo: 'Dano', valor: dano },
        { rotulo: 'Crítico', valor: crit },
        { rotulo: 'Alcance', valor: a.alcance ? ALCANCE[a.alcance] ?? a.alcance : 'Corpo a corpo' },
      ],
      propriedades: [
        { rotulo: 'Proficiência', valor: PROFICIENCIA[a.proficiencia] ?? a.proficiencia },
        { rotulo: 'Combate', valor: a.tipoCombate === 'corpo_a_corpo' ? 'Corpo a corpo' : 'À distância' },
        ...(a.subtipo ? [{ rotulo: 'Subtipo', valor: SUBTIPO[a.subtipo] ?? a.subtipo }] : []),
        { rotulo: 'Empunhadura', valor: EMPUNHADURA[a.empunhadura] ?? a.empunhadura },
        { rotulo: 'Tipo de dano', valor: TIPO_DANO[a.tipoDano] ?? a.tipoDano },
        ...(a.capacidade ? [{ rotulo: 'Capacidade', valor: String(a.capacidade) }] : []),
        ...(hab.length ? [{ rotulo: 'Habilidades', valor: hab.join(', ') }] : []),
      ],
      caracteristicas: [TIPO_DANO[a.tipoDano] ?? a.tipoDano, a.tipoCombate === 'corpo_a_corpo' ? 'Corpo a corpo' : 'À distância', ...hab],
      resumo: [dano, crit, a.alcance ? ALCANCE[a.alcance] : null].filter(Boolean).join(' · '),
    })
  }
  for (const i of itens) {
    const amald = i.tipo === 'Itens amaldiçoados'
    out.push({
      chave: `i${i.id}`, tipo: 'item', nome: i.nome, categoria: i.categoria, espacos: i.espacos, grupo: i.tipo,
      elemento: i.elemento, paranormal: i.paranormal, amaldicoado: amald, descricao: i.descricao ?? '',
      fonte: i.fonte?.abreviacao ?? i.fonte?.nome ?? null, numeros: [], propriedades: [{ rotulo: 'Tipo', valor: i.tipo }],
      caracteristicas: [], resumo: i.tipo,
    })
  }
  for (const p of protecoes) {
    out.push({
      chave: `p${p.id}`, tipo: 'protecao', nome: p.nome, categoria: p.categoria, espacos: p.espacos,
      grupo: PROFICIENCIA[p.proficiencia] ?? p.proficiencia, elemento: null, paranormal: p.paranormal, amaldicoado: false,
      descricao: p.descricao ?? '', fonte: p.fonte?.abreviacao ?? p.fonte?.nome ?? null,
      numeros: [{ rotulo: 'Defesa', valor: `+${p.defesa}` }],
      propriedades: [{ rotulo: 'Proficiência', valor: PROFICIENCIA[p.proficiencia] ?? p.proficiencia }],
      caracteristicas: [], resumo: `Defesa +${p.defesa}`,
    })
  }
  for (const m of modificacoes) {
    const inc = m.incrementoCategoria
    const aplica = m.aplicaA.map((a) => APLICA_ROTULO[a] ?? a)
    out.push({
      chave: `m${m.id}`, tipo: m.maldicao ? 'maldicao' : 'modificacao', nome: m.nome, categoria: inc ? `+${ROMANO[inc] ?? inc}` : null,
      espacos: null, grupo: m.maldicao ? (m.elemento ?? 'Varia') : 'Modificação', elemento: m.elemento, paranormal: m.paranormal && !m.maldicao, amaldicoado: false,
      descricao: m.descricao, fonte: m.fonte?.abreviacao ?? m.fonte?.nome ?? null,
      numeros: m.efeito ? [{ rotulo: 'Efeito', valor: m.efeito }] : [],
      propriedades: [{ rotulo: 'Aplica-se a', valor: aplica.join(', ') || '—' }],
      caracteristicas: [...new Set(m.aplicaA.map((a) => APLICA_GRUPO[a]))],
      resumo: m.efeito ?? aplica.join(', '),
    })
  }
  return out
}

interface DefAba { id: Aba; rotulo: string; tipos: Tipo[] }

/** Cada página tem as suas abas; a primeira é a padrão e fica fora do endereço. */
const PAGINAS: Record<PaginaEquipamentos, { titulo: string; abas: [DefAba, ...DefAba[]] }> = {
  armas: { titulo: 'Armas', abas: [{ id: 'armas', rotulo: 'Armas', tipos: ['arma'] }] },
  equipamentos: {
    titulo: 'Equipamentos',
    // Sem abas: lista com ficha ao lado; o filtro "Tipo" separa itens e proteções.
    abas: [{ id: 'todos', rotulo: 'Todos', tipos: ['item', 'protecao'] }],
  },
  modificacoes: {
    titulo: 'Modificações e Maldições',
    abas: [
      { id: 'todas', rotulo: 'Todas', tipos: ['modificacao', 'maldicao'] },
      { id: 'modificacoes', rotulo: 'Modificações', tipos: ['modificacao'] },
      { id: 'maldicoes', rotulo: 'Maldições', tipos: ['maldicao'] },
    ],
  },
}

const CATEGORIAS = ['0', 'I', 'II', 'III', 'IV'] as const
const ELEMENTOS = ['Sangue', 'Morte', 'Conhecimento', 'Energia', 'Medo'] as const
const NATUREZAS = [
  { id: 'comum', rotulo: 'Convencional' },
  { id: 'paranormal', rotulo: 'Paranormal' },
  { id: 'amaldicoado', rotulo: 'Amaldiçoado' },
] as const
const ORDENS = [
  { id: 'nome', rotulo: 'Nome (A–Z)' },
  { id: 'nome-desc', rotulo: 'Nome (Z–A)' },
  { id: 'cat-asc', rotulo: 'Categoria (menor primeiro)' },
  { id: 'cat-desc', rotulo: 'Categoria (maior primeiro)' },
  { id: 'esp-asc', rotulo: 'Espaços (menos primeiro)' },
  { id: 'esp-desc', rotulo: 'Espaços (mais primeiro)' },
] as const
type Ordem = (typeof ORDENS)[number]['id']

export interface EstadoInicialEquipamentos {
  aba: string | null
  item: string | null
  busca: string
  categorias: string[]
  grupos: string[]
  elementos: string[]
  naturezas: string[]
  caracteristicas: string[]
  espMin: string
  espMax: string
  ordem: string
}

const alternar = <T,>(l: T[], x: T): T[] => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x])
const numero = (s: string): number | null => (s.trim() !== '' && Number.isFinite(Number(s)) ? Math.max(0, Number(s)) : null)
const catPeso = (c: string | null): number => (c === null ? -1 : c.startsWith('+') ? 100 + ROMANO.indexOf(c.slice(1)) : CATEGORIAS.indexOf(c as (typeof CATEGORIAS)[number]))

function ElementoTag({ nome }: { nome: string }) {
  return (
    <span className={cn('inline-block px-[6px] py-[2px] rounded text-[10px] font-medium leading-tight whitespace-nowrap', getElementStyle(nome).pill)}>
      {nome}
    </span>
  )
}

function Selos({ e }: { e: Entrada }) {
  return (
    <>
      {e.amaldicoado && <span className="text-[10px] font-semibold text-rose-400">amaldiçoado</span>}
      {e.amaldicoado && e.elemento && <ElementoTag nome={e.elemento} />}
      {!e.amaldicoado && e.paranormal && <span className="text-[10px] font-semibold text-violet-400">paranormal</span>}
    </>
  )
}

// ——— Colunas: cada aba mostra os dados que as entradas dela têm ———

interface Coluna {
  rotulo: string
  /** Ordens crescente e decrescente, quando a coluna ordena. */
  ordem?: readonly [Ordem, Ordem]
  className?: string
  celula: (e: Entrada) => React.ReactNode
  /** Repete o que o detalhe mostra inteiro: some quando a linha está aberta. */
  previa?: boolean
}

const dado = (e: Entrada, rotulo: string): string =>
  e.numeros.find((n) => n.rotulo === rotulo)?.valor ?? e.propriedades.find((p) => p.rotulo === rotulo)?.valor ?? '—'

const COL_NOME: Coluna = {
  rotulo: 'Nome',
  ordem: ['nome', 'nome-desc'],
  className: 'min-w-[12rem]',
  celula: (e) => e.nome,
}
const COL_CAT: Coluna = {
  rotulo: 'Cat.',
  ordem: ['cat-asc', 'cat-desc'],
  className: 'w-16 whitespace-nowrap font-bold tabular-nums text-primary',
  celula: (e) => e.categoria ?? '—',
}
const COL_ESP: Coluna = {
  rotulo: 'Espaços',
  ordem: ['esp-asc', 'esp-desc'],
  className: 'w-20 whitespace-nowrap tabular-nums',
  celula: (e) => e.espacos ?? '—',
}
const COL_ELEMENTO: Coluna = { rotulo: 'Elemento', className: 'w-28', celula: (e) => (e.elemento ? <ElementoTag nome={e.elemento} /> : '—') }
const COL_DESCRICAO: Coluna = { rotulo: 'Descrição', previa: true, className: 'min-w-[18rem]', celula: (e) => <span className="line-clamp-2 text-muted-foreground">{e.descricao || '—'}</span> }
/** Cores das colunas em badge: coluna → valor. Classes por extenso para o Tailwind gerar. */
const CORES_BADGE: Record<string, Record<string, string>> = {
  Proficiência: {
    Simples: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
    Tática: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
    Pesada: 'bg-rose-500/15 text-rose-600 dark:text-rose-300',
    Leve: 'bg-sky-500/15 text-sky-600 dark:text-sky-300',
  },
  Alcance: {
    'Corpo a corpo': 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-300',
    Curto: 'bg-teal-500/15 text-teal-600 dark:text-teal-300',
    Médio: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300',
    Longo: 'bg-blue-500/15 text-blue-600 dark:text-blue-300',
    Extremo: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300',
  },
  'Tipo de dano': {
    Corte: 'bg-red-500/15 text-red-600 dark:text-red-300',
    Impacto: 'bg-orange-500/15 text-orange-600 dark:text-orange-300',
    Perfuração: 'bg-blue-500/15 text-blue-600 dark:text-blue-300',
    Balístico: 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-300',
    Fogo: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
  },
  Empunhadura: {
    Leve: 'bg-sky-500/15 text-sky-600 dark:text-sky-300',
    'Uma mão': 'bg-violet-500/15 text-violet-600 dark:text-violet-300',
    'Duas mãos': 'bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-300',
    Versátil: 'bg-teal-500/15 text-teal-600 dark:text-teal-300',
  },
}
const colBadge = (rotulo: string, valor: (e: Entrada) => string = (e) => dado(e, rotulo)): Coluna => ({
  rotulo,
  className: 'whitespace-nowrap',
  celula: (e) => {
    const v = valor(e)
    return <span className={cn('rounded px-1.5 py-0.5 text-[11px] font-medium', CORES_BADGE[rotulo]?.[v] ?? 'bg-muted text-muted-foreground')}>{v}</span>
  },
})
const COL_PROFICIENCIA = colBadge('Proficiência', (e) => e.grupo)
const colDado = (rotulo: string, className = 'whitespace-nowrap', chave = rotulo): Coluna => ({ rotulo, className, celula: (e) => dado(e, chave) })

const COL_TIPO: Coluna = { rotulo: 'Tipo', className: 'w-24', celula: (e) => <span className={cn('rounded px-1.5 py-0.5 text-[11px] font-medium', TIPO_COR[e.tipo])}>{TIPO_ROTULO[e.tipo]}</span> }

/** Tabelas largas. Equipamentos ('todos') usa a lista com ficha ao lado. */
const COLUNAS: Record<Exclude<Aba, 'todos'>, Coluna[]> = {
  armas: [
    COL_NOME,
    COL_CAT,
    COL_PROFICIENCIA,
    colDado('Dano', 'whitespace-nowrap font-mono'),
    colDado('Crítico', 'whitespace-nowrap font-mono'),
    colBadge('Alcance'),
    colBadge('Tipo de dano'),
    colBadge('Empunhadura'),
    COL_ESP,
    colDado('Habilidades', 'min-w-[8rem]'),
  ],
  todas: [COL_NOME, COL_TIPO, COL_ELEMENTO, colDado('Aplica-se a', 'min-w-[12rem]'), colDado('Efeito', 'min-w-[14rem]'), COL_DESCRICAO],
  modificacoes: [COL_NOME, colDado('Aplica-se a', 'min-w-[12rem]'), colDado('Efeito', 'min-w-[14rem]'), COL_DESCRICAO],
  maldicoes: [COL_NOME, COL_ELEMENTO, colDado('Aplica-se a', 'min-w-[12rem]'), colDado('Efeito', 'min-w-[14rem]'), COL_DESCRICAO],
}

/** Linha aberta: descrição inteira e o que não coube nas colunas. */
function Detalhe({ e }: { e: Entrada }) {
  const extras = [
    ...e.propriedades.filter((p) => ['Subtipo', 'Capacidade'].includes(p.rotulo)),
    ...(e.fonte ? [{ rotulo: 'Fonte', valor: e.fonte }] : []),
  ]
  return (
    // Uma coluna com medida de leitura: linha longa demais ou texto partido em colunas cansa.
    <div className="max-w-[80ch] space-y-3">
      {e.descricao ? (
        <p className="whitespace-pre-line text-[14px] leading-7 text-foreground/85">{e.descricao}</p>
      ) : (
        <p className="text-sm text-muted-foreground">Sem descrição cadastrada.</p>
      )}
      {extras.length > 0 && (
        <dl className="flex flex-wrap gap-x-5 gap-y-1 border-t border-border/60 pt-2 text-xs">
          {extras.map((p) => (
            <div key={p.rotulo} className="flex gap-1.5">
              <dt className="font-bold uppercase tracking-wide text-muted-foreground">{p.rotulo}</dt>
              <dd className="text-foreground/90">{p.valor}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

const chaveDaEntrada = (e: Entrada) => e.chave
const tipoDeEquipamento = (e: Entrada) => (e.tipo === 'protecao' ? 'Proteção' : e.grupo)

// Classes por extenso para o Tailwind gerar. Grupo novo no banco cai no cinza.
const COR_GRUPO: Record<string, string> = {
  Acessórios: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
  Explosivos: 'bg-orange-500/15 text-orange-600 dark:text-orange-300',
  'Itens amaldiçoados': 'bg-rose-500/15 text-rose-600 dark:text-rose-300',
  'Itens operacionais': 'bg-sky-500/15 text-sky-600 dark:text-sky-300',
  'Itens paranormais': 'bg-violet-500/15 text-violet-600 dark:text-violet-300',
  Medicamentos: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
  Munição: 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-300',
  Proteção: 'bg-teal-500/15 text-teal-600 dark:text-teal-300',
}
/** A cor "esquenta" conforme a categoria sobe. */
const COR_CATEGORIA: Record<string, string> = {
  '0': 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-300',
  I: 'bg-sky-500/15 text-sky-600 dark:text-sky-300',
  II: 'bg-violet-500/15 text-violet-600 dark:text-violet-300',
  III: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
  IV: 'bg-rose-500/15 text-rose-600 dark:text-rose-300',
}

function Badge({ cor, children, title }: { cor?: string; children: React.ReactNode; title?: string }) {
  return (
    <span title={title} className={cn('inline-block max-w-full truncate rounded px-1.5 py-0.5 align-middle text-[11px] font-medium', cor ?? 'bg-muted text-muted-foreground')}>
      {children}
    </span>
  )
}

/** Ficha ao lado da lista (itens e proteções). */
function FichaEquipamento({ e }: { e: Entrada }) {
  const numeros = [
    { rotulo: 'Categoria', valor: e.categoria ?? '—' },
    { rotulo: 'Espaços', valor: e.espacos === null ? '—' : String(e.espacos) },
    ...e.numeros,
    ...e.propriedades.filter((p) => p.rotulo === 'Proficiência'),
  ]
  const selo = 'inline-block rounded px-2 py-[3px] text-[11px] font-extrabold uppercase leading-none tracking-[0.14em]'
  return (
    <article className="space-y-5">
      <header className="flex flex-wrap items-stretch justify-between gap-4 rounded-lg border border-primary/30 bg-primary/10 p-4">
        <div className="min-w-0 flex-[1_1_14rem] space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge cor={COR_GRUPO[tipoDeEquipamento(e)]}>{tipoDeEquipamento(e)}</Badge>
            {e.elemento && <span className={cn(selo, getElementStyle(e.elemento).pill)}>{e.elemento}</span>}
            {/* O grupo já diz quando é amaldiçoado ou paranormal; o selo só aparece quando não diz. */}
            {e.paranormal && !e.amaldicoado && e.grupo !== 'Itens paranormais' && <span className={cn(selo, 'bg-violet-500/15 text-violet-600 dark:text-violet-300')}>Paranormal</span>}
          </div>
          <h2 className="text-3xl font-extrabold uppercase tracking-wide text-foreground dark:text-slate-100">{e.nome}</h2>
          {e.fonte && <p className="text-[11px] uppercase tracking-wider text-muted-foreground dark:text-slate-100">{e.fonte}</p>}
        </div>
        <dl className="flex flex-wrap items-stretch gap-2">
          {numeros.map((n) => (
            <div key={n.rotulo} className="flex min-w-[6rem] flex-col justify-center rounded bg-black/70 px-4 py-2 text-center text-white">
              <dt className="text-[10px] font-bold uppercase tracking-widest opacity-70">{n.rotulo}</dt>
              <dd className="text-2xl font-extrabold leading-tight">{n.valor}</dd>
            </div>
          ))}
        </dl>
      </header>
      <section>
        <Etiqueta>Descrição</Etiqueta>
        {e.descricao ? (
          <p className="whitespace-pre-line text-[15px] leading-7 text-foreground/85 dark:text-slate-100">{e.descricao}</p>
        ) : (
          <p className="text-sm text-muted-foreground dark:text-slate-100">Sem descrição cadastrada.</p>
        )}
      </section>
    </article>
  )
}

export function EquipamentosClient({
  pagina, armas = [], itens = [], protecoes = [], modificacoes = [], inicial,
}: {
  pagina: PaginaEquipamentos
  armas?: Arma[]
  itens?: ItemCatalogoApi[]
  protecoes?: ProtecaoCatalogo[]
  modificacoes?: ModificacaoCatalogo[]
  inicial: EstadoInicialEquipamentos
}) {
  const { titulo, abas } = PAGINAS[pagina]
  const todas = useMemo(() => montar(armas, itens, protecoes, modificacoes), [armas, itens, protecoes, modificacoes])
  const [aba, setAba] = useState<Aba>(abas.find((a) => a.id === inicial.aba)?.id ?? abas[0].id)
  const [busca, setBusca] = useState(inicial.busca)
  const [categorias, setCategorias] = useState(inicial.categorias)
  const [grupos, setGrupos] = useState(inicial.grupos)
  const [elementos, setElementos] = useState(inicial.elementos)
  const [naturezas, setNaturezas] = useState(inicial.naturezas)
  const [caracteristicas, setCaracteristicas] = useState(inicial.caracteristicas)
  const [espMin, setEspMin] = useState(inicial.espMin)
  const [espMax, setEspMax] = useState(inicial.espMax)
  const [ordem, setOrdem] = useState<Ordem>(ORDENS.some((o) => o.id === inicial.ordem) ? (inicial.ordem as Ordem) : 'nome')
  const [aberta, setAberta] = useState<string | null>(inicial.item)
  const linhasRef = useRef(new Map<string, HTMLButtonElement>())

  const tiposDaAba = (abas.find((a) => a.id === aba) ?? abas[0]).tipos
  // Nas abas que misturam tipos, o filtro "Tipo" agrupa por tipo; em Equipamentos, pelo grupo do livro.
  const mistura = tiposDaAba.length > 1
  const chaveGrupo = (e: Entrada) => (pagina === 'equipamentos' ? tipoDeEquipamento(e) : mistura ? TIPO_ROTULO[e.tipo] : e.grupo)
  const daAba = useMemo(() => todas.filter((e) => tiposDaAba.includes(e.tipo)), [todas, tiposDaAba])

  // Facetas só mostram o que existe na aba atual, com a contagem.
  const gruposDisponiveis = useMemo(() => {
    const m = new Map<string, number>()
    for (const e of daAba) {
      const k = chaveGrupo(e)
      m.set(k, (m.get(k) ?? 0) + 1)
    }
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [daAba, mistura])
  const caracDisponiveis = useMemo(() => {
    const m = new Map<string, number>()
    for (const e of daAba) for (const c of e.caracteristicas) m.set(c, (m.get(c) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'))
  }, [daAba])
  const temElemento = daAba.some((e) => e.elemento)
  const temCategoria = daAba.some((e) => e.categoria !== null && !e.categoria.startsWith('+'))
  const temEspacos = daAba.some((e) => e.espacos !== null)
  const temNatureza = pagina !== 'modificacoes'

  // Trocar de aba descarta filtros que não existem nela.
  function trocarAba(nova: Aba) {
    setAba(nova); setGrupos([]); setCaracteristicas([]); setElementos([]); setCategorias([]); setNaturezas([]); setEspMin(''); setEspMax('')
    setAberta(null)
  }

  const minEsp = numero(espMin)
  const maxEsp = numero(espMax)
  const natureza = (e: Entrada) => (e.amaldicoado ? 'amaldicoado' : e.paranormal ? 'paranormal' : 'comum')

  const filtradas = useMemo(() => {
    const q = busca.trim().toLowerCase()
    const lista = daAba.filter((e) => {
      const grupoChave = chaveGrupo(e)
      return (
        (categorias.length === 0 || (e.categoria !== null && categorias.includes(e.categoria))) &&
        (grupos.length === 0 || grupos.includes(grupoChave)) &&
        (elementos.length === 0 || (e.elemento !== null && elementos.includes(e.elemento))) &&
        (naturezas.length === 0 || naturezas.includes(natureza(e))) &&
        (caracteristicas.length === 0 || caracteristicas.every((c) => e.caracteristicas.includes(c))) &&
        (minEsp === null || (e.espacos !== null && e.espacos >= minEsp)) &&
        (maxEsp === null || (e.espacos !== null && e.espacos <= maxEsp)) &&
        (!q || `${e.nome} ${e.grupo} ${e.resumo} ${e.descricao}`.toLowerCase().includes(q))
      )
    })
    const porNome = (a: Entrada, b: Entrada) => a.nome.localeCompare(b.nome, 'pt-BR')
    return [...lista].sort((a, b) => {
      switch (ordem) {
        case 'nome-desc': return porNome(b, a)
        case 'cat-asc': return catPeso(a.categoria) - catPeso(b.categoria) || porNome(a, b)
        case 'cat-desc': return catPeso(b.categoria) - catPeso(a.categoria) || porNome(a, b)
        case 'esp-asc': return (a.espacos ?? 99) - (b.espacos ?? 99) || porNome(a, b)
        case 'esp-desc': return (b.espacos ?? -1) - (a.espacos ?? -1) || porNome(a, b)
        default: return porNome(a, b)
      }
    })
  }, [daAba, mistura, busca, categorias, grupos, elementos, naturezas, caracteristicas, minEsp, maxEsp, ordem])

  const temFiltro =
    busca.trim() !== '' || minEsp !== null || maxEsp !== null || [categorias, grupos, elementos, naturezas, caracteristicas].some((l) => l.length > 0)

  function limpar() {
    setBusca(''); setCategorias([]); setGrupos([]); setElementos([]); setNaturezas([]); setCaracteristicas([]); setEspMin(''); setEspMax('')
  }

  const params: Record<string, string | undefined> = {
    aba: aba !== abas[0].id ? aba : undefined,
    q: busca.trim() || undefined,
    cat: categorias.join(',') || undefined,
    tipo: grupos.join(',') || undefined,
    elementos: elementos.join(',') || undefined,
    natureza: naturezas.join(',') || undefined,
    car: caracteristicas.join(',') || undefined,
    espmin: minEsp !== null ? String(minEsp) : undefined,
    espmax: maxEsp !== null ? String(maxEsp) : undefined,
    ordem: ordem !== 'nome' ? ordem : undefined,
  }
  const paramsKey = JSON.stringify(params)

  // Em Equipamentos quem cuida do endereço é o CatalogoBase.
  useEffect(() => {
    if (pagina === 'equipamentos') return
    const p = new URLSearchParams()
    if (aberta) p.set('item', aberta)
    for (const [k, v] of Object.entries(JSON.parse(paramsKey) as typeof params)) if (v) p.set(k, v)
    const qs = p.toString()
    window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname)
  }, [pagina, aberta, paramsKey])

  useEffect(() => {
    if (inicial.item) linhasRef.current.get(inicial.item)?.scrollIntoView({ block: 'center' })
    // Só na montagem.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function teclaLista(ev: React.KeyboardEvent) {
    const i = filtradas.findIndex((e) => linhasRef.current.get(e.chave) === ev.target)
    if (i < 0) return
    let alvo = -1
    if (ev.key === 'ArrowDown') alvo = Math.min(filtradas.length - 1, i + 1)
    else if (ev.key === 'ArrowUp') alvo = Math.max(0, i - 1)
    else if (ev.key === 'Home') alvo = 0
    else if (ev.key === 'End') alvo = filtradas.length - 1
    if (alvo < 0 || !filtradas[alvo]) return
    ev.preventDefault()
    linhasRef.current.get(filtradas[alvo].chave)?.focus()
  }

  const colunas = aba === 'todos' ? [] : COLUNAS[aba]
  const contarCat = (c: string) => daAba.filter((e) => e.categoria === c).length
  const totalPorAba = (a: DefAba) => todas.filter((e) => a.tipos.includes(e.tipo)).length
  const grupoRotulo = mistura || aba === 'modificacoes' ? 'Tipo' : aba === 'maldicoes' ? 'Elemento' : 'Proficiência'
  const rotuloCarac = pagina === 'armas' ? 'Dano, combate e habilidades' : pagina === 'modificacoes' ? 'Aplica-se a' : 'Características'

  const todosGrupos: GrupoBusca[] = [
    {
      rotulo: 'Categoria',
      opcoes: temCategoria ? CATEGORIAS.map((c) => ({ valor: c, contagem: contarCat(c) })) : [],
      selecionados: categorias,
      onAlternar: (v) => setCategorias((l) => alternar(l, v)),
    },
    {
      rotulo: grupoRotulo,
      opcoes: gruposDisponiveis.length > 1 ? gruposDisponiveis.map(([g, n]) => ({ valor: g, contagem: n })) : [],
      selecionados: grupos,
      onAlternar: (v) => setGrupos((l) => alternar(l, v)),
    },
    {
      rotulo: 'Elemento',
      opcoes:
        temElemento && aba !== 'maldicoes'
          ? ELEMENTOS.filter((el) => daAba.some((e) => e.elemento === el)).map((el) => ({
              valor: el,
              contagem: daAba.filter((e) => e.elemento === el).length,
              classeInativa: getElementStyle(el).filter,
              classeAtiva: getElementStyle(el).active,
            }))
          : [],
      selecionados: elementos,
      onAlternar: (v) => setElementos((l) => alternar(l, v)),
    },
    {
      rotulo: pagina === 'modificacoes' ? 'Aplica-se a' : 'Característica',
      titulo: rotuloCarac,
      opcoes: caracDisponiveis.map(([c, n]) => ({ valor: c, contagem: n })),
      selecionados: caracteristicas,
      onAlternar: (v) => setCaracteristicas((l) => alternar(l, v)),
    },
    {
      rotulo: 'Natureza',
      opcoes: temNatureza ? NATUREZAS.map((n) => ({ valor: n.id, rotulo: n.rotulo, contagem: daAba.filter((e) => natureza(e) === n.id).length })) : [],
      selecionados: naturezas,
      onAlternar: (v) => setNaturezas((l) => alternar(l, v)),
    },
  ]
  // Sem opções, o grupo não vira botão nem sugestão.
  const gruposBusca = todosGrupos.filter((g) => g.opcoes.length > 0)
  const faixaEspacos = minEsp !== null || maxEsp !== null ? [`${minEsp ?? 0}–${maxEsp ?? '∞'}`] : []

  const buscaProps = { valor: busca, onChange: setBusca, placeholder: 'Buscar por nome ou descrição…', rotulo: `Buscar em ${titulo}` }
  const filtroEspacos = temEspacos && (
    <MenuFiltro rotulo="Espaços" total={faixaEspacos.length} escolhidos={faixaEspacos}>
      <div className="flex items-center gap-2">
        <input type="number" min={0} step={0.5} value={espMin} onChange={(e) => setEspMin(e.target.value)} placeholder="mín." aria-label="Espaços mínimo" className="h-9 w-full rounded border border-border bg-background px-2 text-sm" />
        <span className="text-muted-foreground">–</span>
        <input type="number" min={0} step={0.5} value={espMax} onChange={(e) => setEspMax(e.target.value)} placeholder="máx." aria-label="Espaços máximo" className="h-9 w-full rounded border border-border bg-background px-2 text-sm" />
      </div>
    </MenuFiltro>
  )

  if (pagina === 'equipamentos') {
    const colunasLista: ColunaCatalogo<Entrada>[] = [
      { rotulo: 'Nome', ordenacao: ordenacaoDe(ordem, setOrdem, 'nome', 'nome-desc'), celula: (e) => e.nome },
      { rotulo: 'Tipo', className: 'w-44 max-sm:hidden lg:max-xl:hidden', celula: (e) => <Badge cor={COR_GRUPO[tipoDeEquipamento(e)]} title={tipoDeEquipamento(e)}>{tipoDeEquipamento(e)}</Badge> },
      { rotulo: 'Cat.', className: 'w-16', ordenacao: ordenacaoDe(ordem, setOrdem, 'cat-asc', 'cat-desc'), celula: (e) => (e.categoria === null ? '—' : <Badge cor={COR_CATEGORIA[e.categoria]}>{e.categoria}</Badge>) },
      { rotulo: 'Esp.', className: 'w-16', ordenacao: ordenacaoDe(ordem, setOrdem, 'esp-asc', 'esp-desc'), celula: (e) => e.espacos ?? '—' },
    ]
    return (
      <CatalogoBase
        titulo={titulo}
        colunas={colunasLista}
        filtrados={filtradas}
        totalGeral={daAba.length}
        chaveDe={chaveDaEntrada}
        itemInicial={inicial.item}
        renderFicha={(e) => <FichaEquipamento e={e} />}
        busca={buscaProps}
        grupos={gruposBusca}
        temFiltro={temFiltro}
        onLimpar={limpar}
        params={params}
        rotuloLista="Lista de equipamentos"
        rotuloFicha="Ficha do equipamento"
        filtrosExtras={filtroEspacos}
        telaCheia
      />
    )
  }

  return (
    <div className="space-y-3 px-4 py-4">
      <h1 className="sr-only">{titulo}</h1>

      {abas.length > 1 && (
      <div role="tablist" aria-label={`Seções de ${titulo}`} className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-border">
        {abas.map((a) => (
          <button
            key={a.id}
            type="button"
            role="tab"
            aria-selected={aba === a.id}
            onClick={() => trocarAba(a.id)}
            className={cn('-mb-px shrink-0 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors', aba === a.id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground')}
          >
            {a.rotulo} <span className="text-xs opacity-70">({totalPorAba(a)})</span>
          </button>
        ))}
      </div>
      )}

      <BarraFiltros busca={buscaProps} grupos={gruposBusca} temFiltro={temFiltro} onLimpar={limpar}>
        {filtroEspacos}
      </BarraFiltros>

      <div className={cn('flex flex-col overflow-hidden rounded-lg border border-border bg-card', abas.length > 1 ? 'max-h-[calc(100vh-14.5rem)]' : 'max-h-[calc(100vh-11rem)]')}>
      <div className="min-h-0 overflow-auto">
        <table className="w-full border-collapse text-[13px]" onKeyDown={teclaLista}>
          <thead className="sticky top-0 z-20 bg-card">
            <tr className="border-b border-border">
              {colunas.map((c, i) => {
                const par = c.ordem
                const direcao = par ? (ordem === par[0] ? 'ascending' : ordem === par[1] ? 'descending' : undefined) : undefined
                return (
                  <th key={c.rotulo} scope="col" aria-sort={direcao} className={cn('whitespace-nowrap bg-card px-3 py-2 text-left text-[11px] font-bold uppercase tracking-wide text-muted-foreground', i === 0 && 'sticky left-0 z-10')}>
                    {par ? (
                      <button type="button" onClick={() => setOrdem(ordem === par[0] ? par[1] : par[0])} className={cn('uppercase hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', direcao && 'text-primary')}>
                        {c.rotulo} {direcao && <span aria-hidden="true">{direcao === 'ascending' ? '↑' : '↓'}</span>}
                      </button>
                    ) : (
                      c.rotulo
                    )}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {filtradas.length === 0 && (
              <tr>
                <td colSpan={colunas.length} className="p-6 text-sm text-muted-foreground">
                  Nada encontrado com esses filtros. <button type="button" onClick={limpar} className="text-primary hover:underline">Limpar filtros</button>
                </td>
              </tr>
            )}
            {filtradas.map((e) => {
              const expandida = e.chave === aberta
              const alternarLinha = () => setAberta(expandida ? null : e.chave)
              return (
                <Fragment key={e.chave}>
                  <tr onClick={alternarLinha} className={cn('cursor-pointer border-b border-border/60 bg-card align-top transition-colors hover:bg-[color-mix(in_oklab,var(--accent)_40%,var(--card))]', expandida && 'bg-[color-mix(in_oklab,var(--primary)_10%,var(--card))]')}>
                    {colunas.map((c, i) =>
                      i === 0 ? (
                        <th key={c.rotulo} scope="row" className={cn('sticky left-0 bg-inherit px-3 py-2 text-left font-semibold text-foreground', c.className)}>
                          <button
                            type="button"
                            aria-expanded={expandida}
                            ref={(el) => { if (el) linhasRef.current.set(e.chave, el); else linhasRef.current.delete(e.chave) }}
                            className="flex items-center gap-1.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <ChevronRight aria-hidden="true" className={cn('h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform', expandida && 'rotate-90')} />
                            <span className={cn('sm:whitespace-nowrap', expandida && 'text-primary')}>{c.celula(e)}</span>
                            <Selos e={e} />
                          </button>
                        </th>
                      ) : (
                        <td key={c.rotulo} className={cn('px-3 py-2 text-foreground/85', c.className)}>
                          {/* invisible mantém a largura da coluna; h-5 tira a altura. */}
                          {c.previa && expandida ? <div aria-hidden="true" className="invisible h-5 overflow-hidden">{c.celula(e)}</div> : c.celula(e)}
                        </td>
                      ),
                    )}
                  </tr>
                  {expandida && (
                    <tr className="border-b border-border bg-background/60">
                      <td colSpan={colunas.length} className="p-0">
                        <div className="sticky left-0 w-[min(100%,calc(100vw-2.5rem))] py-3 pl-8 pr-4">
                          <Detalhe e={e} />
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
        <p role="status" className="shrink-0 border-t border-border px-3 py-2 text-xs text-muted-foreground">{filtradas.length} de {daAba.length}</p>
      </div>
    </div>
  )
}
