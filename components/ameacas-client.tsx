'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { carregarAmeaca } from '@/actions/ameacas'
import { BarraFiltros } from '@/components/catalogo/catalogo-base'
import { useItemNoEndereco } from '@/components/catalogo/usar-item-no-endereco'
import type { GrupoBusca } from '@/components/catalogo/busca-inteligente'
import { MenuFiltro, chip } from '@/components/menu-filtro'
import { combina, nomePrimeiro } from '@/lib/busca'
import { cn, getElementStyle } from '@/lib/utils'
import { CREDITOS_ARTE } from '@/lib/creditos-arte'
import { Osso } from '@/components/esqueletos'
import { SilhuetaAmeaca } from '@/components/silhueta-ameaca'
import type { Ameaca, AmeacaResumo } from '@/lib/types'

const ELEMENTOS = ['Sangue', 'Morte', 'Conhecimento', 'Energia', 'Medo'] as const
const CATEGORIAS = ['todas', 'Paranormal', 'Realidade'] as const
type Categoria = (typeof CATEGORIAS)[number]
const TAMANHOS = ['Minúsculo', 'Pequeno', 'Médio', 'Grande', 'Enorme', 'Colossal'] as const
const TIPOS = ['Criatura', 'Pessoa', 'Animal'] as const

const ORDENS = ['vd-asc', 'vd-desc', 'nome', 'nome-desc', 'pv-desc', 'pv-asc', 'def-desc', 'def-asc'] as const
type Ordem = (typeof ORDENS)[number]

/** Colunas da tabela: o 1º clique usa a primeira ordem, o 2º inverte. */
const COLUNAS: { rotulo: string; ordens: [Ordem, Ordem] | null; className: string }[] = [
  { rotulo: 'Nome', ordens: ['nome', 'nome-desc'], className: 'text-left' },
  { rotulo: 'Elemento', ordens: null, className: 'w-[6.5rem] text-left max-sm:hidden' },
  { rotulo: 'VD', ordens: ['vd-asc', 'vd-desc'], className: 'w-12 text-right' },
  { rotulo: 'PV', ordens: ['pv-desc', 'pv-asc'], className: 'w-12 text-right' },
  { rotulo: 'DEF', ordens: ['def-desc', 'def-asc'], className: 'w-12 text-right' },
]
const crescente = (o: Ordem) => o === 'nome' || o.endsWith('-asc')

export interface EstadoInicialAmeacas {
  ameaca: string | null
  busca: string
  categoria: string
  elementos: string[]
  tamanhos: string[]
  tipos: string[]
  vdMin: string
  vdMax: string
  comArte: boolean
  ordem: string
}

const alternar = <T,>(lista: T[], item: T): T[] => (lista.includes(item) ? lista.filter((x) => x !== item) : [...lista, item])
const soValidos = (lista: string[], validos: readonly string[]) => lista.filter((x) => validos.includes(x))
const numero = (s: string): number | null => (s.trim() !== '' && Number.isFinite(Number(s)) ? Math.max(0, Math.trunc(Number(s))) : null)

function ElementoTag({ nome }: { nome: string }) {
  return (
    <span className={cn('inline-block px-[6px] py-[2px] rounded text-[10px] font-medium leading-tight whitespace-nowrap', getElementStyle(nome).pill)}>
      {nome}
    </span>
  )
}

function ArteAmeaca({ slug, nome, className }: { slug: string; nome: string; className?: string }) {
  const [falhou, setFalhou] = useState(false)
  if (falhou) return null
  return (
    // eslint-disable-next-line @next/next/no-img-element -- imagem autenticada via proxy, sem otimizador
    <img src={`/api/ameacas/${slug}/imagem`} alt={nome ? `Arte de ${nome}` : ''} loading="lazy" onError={() => setFalhou(true)} className={cn('rounded-md bg-black/30', className)} />
  )
}

// ——— Ficha no formato do livro ———

/** Etiqueta de seção, como as tarjas pretas do livro (invertida no tema escuro). */
function Etiqueta({ children, id }: { children: React.ReactNode; id?: string }) {
  return (
    <h3 id={id} className="mb-1.5 inline-block bg-foreground px-2 py-[3px] text-[10px] font-extrabold uppercase tracking-[0.14em] text-background">
      {children}
    </h3>
  )
}

function Linha({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 py-[3px] text-[13px]">
      <dt className="w-28 shrink-0 text-right text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{rotulo}</dt>
      <dd className="min-w-0 flex-1 text-foreground/90">{children}</dd>
    </div>
  )
}

const HEXAGONO = '[clip-path:polygon(25%_0,75%_0,100%_50%,75%_100%,25%_100%,0_50%)]'

function Atributo({ rotulo, valor }: { rotulo: string; valor: number | null }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{rotulo}</span>
      <span className={cn('flex h-11 w-12 items-center justify-center bg-foreground text-lg font-extrabold text-background', HEXAGONO)}>{valor ?? '—'}</span>
    </div>
  )
}

function FichaAmeaca({ a }: { a: Ameaca }) {
  const at = a.atributos
  const sal = a.salvaguardas
  const presenca = a.habilidades.find((h) => /presen[cç]a perturbadora/i.test(h.nome))
  const enigma = a.habilidades.find((h) => /enigma de medo/i.test(h.nome))
  const passivas = a.habilidades.filter((h) => h !== presenca && h !== enigma)
  const estilo = getElementStyle(a.elemento ?? '')
  const credito = a.temImagem ? CREDITOS_ARTE[a.slug] : undefined

  return (
    <article className="space-y-5">
      {/* Cabeçalho: tarja com nome e elemento, VD à direita, como o cartão do livro. */}
      <header className={cn('flex flex-wrap items-stretch gap-4 rounded-lg border p-4', a.elemento ? estilo.pill : 'border-border bg-white/5')}>
        <div className="min-w-0 flex-1 basis-60 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {a.elemento && <span className="text-[11px] font-extrabold uppercase tracking-[0.18em]">{a.elemento}</span>}
            {a.descritores.map((d) => (
              <ElementoTag key={d} nome={d} />
            ))}
          </div>
          <h2 className="break-words text-2xl font-extrabold uppercase tracking-wide text-foreground sm:text-3xl">{a.nome}</h2>
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
            {[a.tipoSer, a.tamanho].filter(Boolean).join(' · ') || a.categoria}
            <span className="mx-2 opacity-50">•</span>
            {a.fonte?.abreviacao ?? a.fonte?.nome}
            {a.pagina ? `, p. ${a.pagina}` : ''}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-4">
          <div className="rounded bg-black/70 px-4 py-2 text-center text-white">
            <p className="text-[10px] font-bold uppercase tracking-widest opacity-70">VD</p>
            <p className="text-3xl font-extrabold leading-none tabular-nums">{a.vd ?? '—'}</p>
          </div>
          {a.temImagem ? (
            <figure className="w-36">
              <ArteAmeaca slug={a.slug} nome={a.nome} className="h-36 w-36 object-contain" />
              {credito && (
                <figcaption className="mt-1 break-words text-[10px] leading-tight text-muted-foreground">
                  Foto:{' '}
                  <a href={credito.origem} target="_blank" rel="noreferrer" className="underline">{credito.autor}</a>
                  {' · '}
                  {credito.licencaUrl ? (
                    <a href={credito.licencaUrl} target="_blank" rel="noreferrer" className="underline">{credito.licenca}</a>
                  ) : (
                    credito.licenca
                  )}
                </figcaption>
              )}
            </figure>
          ) : (
            a.tipoSer === 'Pessoa' && <SilhuetaAmeaca nome={a.nome} className="h-36 w-36" />
          )}
        </div>
      </header>

      <div className="grid gap-x-8 gap-y-5 2xl:grid-cols-2">
        {/* Coluna esquerda: ficha de números, na ordem do livro. */}
        <div className="space-y-4">
          {presenca && (
            <section>
              <Etiqueta>Presença perturbadora</Etiqueta>
              <p className="text-[13px] text-foreground/85">{presenca.texto}</p>
            </section>
          )}

          <section>
            <Etiqueta>Sentidos</Etiqueta>
            <dl>
              <Linha rotulo="Percepção">
                <b className="tabular-nums">{a.sentidos.percepcao ?? '—'}</b>
                {a.sentidos.extra && <span className="ml-3 text-muted-foreground">{a.sentidos.extra}</span>}
              </Linha>
              <Linha rotulo="Iniciativa">
                <b className="tabular-nums">{a.sentidos.iniciativa ?? '—'}</b>
              </Linha>
            </dl>
          </section>

          <section className="flex items-start gap-4">
            <div>
              <Etiqueta>Defesa</Etiqueta>
              <p className="text-4xl font-extrabold leading-none tabular-nums text-foreground">{a.defesa ?? '—'}</p>
            </div>
            <dl className="min-w-0 flex-1 border-l border-border pl-4">
              <Linha rotulo="Fortitude">
                <b className="tabular-nums">{sal.fortitude ?? '—'}</b>
              </Linha>
              <Linha rotulo="Reflexos">
                <b className="tabular-nums">{sal.reflexos ?? '—'}</b>
              </Linha>
              <Linha rotulo="Vontade">
                <b className="tabular-nums">{sal.vontade ?? '—'}</b>
              </Linha>
            </dl>
          </section>

          <section>
            <Etiqueta>Pontos de vida</Etiqueta>
            <p className="flex items-baseline gap-3">
              <span className="text-4xl font-extrabold leading-none tabular-nums text-foreground">{a.pv ?? '—'}</span>
              {a.pvMachucado !== null && <span className="text-sm text-muted-foreground">| {a.pvMachucado} machucado</span>}
            </p>
            {(a.resistencias || a.vulnerabilidades || a.imunidades) && (
              <dl className="mt-2">
                {a.imunidades && <Linha rotulo="Imunidades">{a.imunidades}</Linha>}
                {a.resistencias && <Linha rotulo="Resistências">{a.resistencias}</Linha>}
                {a.vulnerabilidades && <Linha rotulo="Vulnerab.">{a.vulnerabilidades}</Linha>}
              </dl>
            )}
          </section>

          {at && (
            <section>
              <Etiqueta>Atributos</Etiqueta>
              <div className="flex flex-wrap gap-4">
                <Atributo rotulo="Agi" valor={at.agi} />
                <Atributo rotulo="For" valor={at.for} />
                <Atributo rotulo="Int" valor={at.int} />
                <Atributo rotulo="Pre" valor={at.pre} />
                <Atributo rotulo="Vig" valor={at.vig} />
              </div>
            </section>
          )}

          {a.pericias.length > 0 && (
            <section>
              <Etiqueta>Perícias</Etiqueta>
              <p className="text-[13px] text-foreground/90">
                {a.pericias.map((p, i) => (
                  <span key={p.nome}>
                    {i > 0 && ', '}
                    {p.nome} <b className="tabular-nums">{p.valor}</b>
                  </span>
                ))}
              </p>
            </section>
          )}

          <section>
            <Etiqueta>Deslocamento</Etiqueta>
            <p className="text-[13px] font-semibold text-foreground">{a.deslocamento ?? '—'}</p>
          </section>

          {passivas.map((h, i) => (
            <section key={`${h.nome}-${i}`}>
              <Etiqueta>{h.nome}</Etiqueta>
              <p className="whitespace-pre-line text-[13px] leading-relaxed text-foreground/80">{h.texto}</p>
            </section>
          ))}
        </div>

        {/* Coluna direita: o que a criatura faz no turno. */}
        <div className="space-y-4">
          <section>
            <Etiqueta>Ações</Etiqueta>
            {a.acoes.length === 0 && <p className="text-[13px] text-muted-foreground">Sem ações listadas.</p>}
            <div className="space-y-3">
              {a.acoes.map((ac, i) => (
                <div key={`${ac.nome}-${i}`}>
                  <p className="text-[13px] font-bold uppercase tracking-wide text-foreground">
                    <span className="mr-2 font-semibold normal-case text-muted-foreground">{ac.custo} ◆</span>
                    {ac.nome}
                  </p>
                  {ac.ataques.map((t, j) => (
                    <div key={`${t.nome}-${j}`} className="ml-4 mt-1 text-[13px]">
                      <p className="font-bold text-foreground">
                        {t.nome} <span className="font-normal italic text-muted-foreground">{t.tipo}{t.detalhe ? ` ${t.detalhe}` : ''}</span>
                      </p>
                      <p className="text-foreground/85">
                        <span className="text-[11px] font-bold uppercase text-muted-foreground">Teste</span> <b className="tabular-nums">{t.teste}</b>
                        {t.critico && <span className="text-muted-foreground">, crítico {t.critico}</span>}
                        <span className="mx-2 text-border">|</span>
                        <span className="text-[11px] font-bold uppercase text-muted-foreground">Dano</span> <b className="tabular-nums">{t.dano}</b>
                      </p>
                    </div>
                  ))}
                  {ac.texto && <p className="ml-4 mt-1 whitespace-pre-line text-[13px] leading-relaxed text-foreground/80">{ac.texto}</p>}
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {enigma && (
        <section className="rounded-lg border border-border/60 bg-white/[0.02] p-4">
          <Etiqueta>Enigma de Medo</Etiqueta>
          <p className="whitespace-pre-line text-[13px] leading-relaxed text-foreground/80">{enigma.texto}</p>
        </section>
      )}

      {a.descricao && (
        <details className="rounded-lg border border-border/60 p-3">
          <summary className="cursor-pointer text-sm font-semibold text-foreground">Descrição</summary>
          <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-foreground/80">{a.descricao}</p>
        </details>
      )}
    </article>
  )
}

function Esqueleto() {
  return (
    <div className="animate-pulse space-y-5 motion-reduce:animate-none" aria-hidden="true">
      {/* Cartão: nome à esquerda, VD e arte à direita. */}
      <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border p-4">
        <div className="min-w-0 flex-1 basis-60 space-y-2">
          <Osso className="h-8 w-64 max-w-full" />
          <Osso className="h-3 w-40" />
        </div>
        <Osso className="h-16 w-16" />
        <Osso className="h-36 w-36" />
      </div>
      <div className="grid gap-x-8 gap-y-5 2xl:grid-cols-2">
        <div className="space-y-4">
          <Osso className="h-4 w-24" />
          <Osso className="h-10 w-full" />
          <Osso className="h-4 w-20" />
          <Osso className="h-20 w-full" />
          <div className="flex gap-3">
            {Array.from({ length: 5 }, (_, i) => (
              <Osso key={i} className="h-11 w-12" />
            ))}
          </div>
        </div>
        <div className="space-y-3">
          <Osso className="h-4 w-20" />
          <Osso className="h-3 w-full" />
          <Osso className="h-3 w-5/6" />
          <Osso className="h-3 w-2/3" />
        </div>
      </div>
    </div>
  )
}

export function AmeacasClient({ ameacas, inicial }: { ameacas: AmeacaResumo[]; inicial: EstadoInicialAmeacas }) {
  const [busca, setBusca] = useState(inicial.busca)
  const [categoria, setCategoria] = useState<Categoria>((CATEGORIAS as readonly string[]).includes(inicial.categoria) ? (inicial.categoria as Categoria) : 'todas')
  const [elementos, setElementos] = useState<string[]>(soValidos(inicial.elementos, ELEMENTOS))
  const [tamanhos, setTamanhos] = useState<string[]>(soValidos(inicial.tamanhos, TAMANHOS))
  const [tipos, setTipos] = useState<string[]>(soValidos(inicial.tipos, [...TIPOS, 'Outro']))
  const [vdMin, setVdMin] = useState(inicial.vdMin)
  const [vdMax, setVdMax] = useState(inicial.vdMax)
  const [comArte, setComArte] = useState(inicial.comArte)
  const [ordem, setOrdem] = useState<Ordem>((ORDENS as readonly string[]).includes(inicial.ordem) ? (inicial.ordem as Ordem) : 'vd-asc')
  const [agentes, setAgentes] = useState('4')
  const [nex, setNex] = useState('10')
  const [carregado, setCarregado] = useState<{ slug: string; ameaca: Ameaca | null; erro: string | null } | null>(null)
  const itens = useRef(new Map<string, HTMLButtonElement>())
  const detalheRef = useRef<HTMLElement>(null)
  const listaRef = useRef<HTMLDivElement>(null)

  const minimo = numero(vdMin)
  const maximo = numero(vdMax)
  const tipoDe = (a: AmeacaResumo) => a.tipoSer ?? 'Outro'

  const filtradas = useMemo(() => {
    const lista = ameacas.filter(
      (a) =>
        (categoria === 'todas' || a.categoria === categoria) &&
        (elementos.length === 0 || (a.elemento !== null && elementos.includes(a.elemento))) &&
        (tamanhos.length === 0 || (a.tamanho !== null && tamanhos.includes(a.tamanho))) &&
        (tipos.length === 0 || tipos.includes(tipoDe(a))) &&
        (minimo === null || (a.vd !== null && a.vd >= minimo)) &&
        (maximo === null || (a.vd !== null && a.vd <= maximo)) &&
        (!comArte || a.temImagem) &&
        combina([a.nome, ...a.descritores], busca),
    )
    const porNome = (a: AmeacaResumo, b: AmeacaResumo) => a.nome.localeCompare(b.nome, 'pt-BR')
    const vd = (a: AmeacaResumo) => a.vd ?? Number.MAX_SAFE_INTEGER
    const ordenada = [...lista].sort((a, b) => {
      switch (ordem) {
        case 'nome': return porNome(a, b)
        case 'nome-desc': return porNome(b, a)
        case 'vd-desc': return vd(b) - vd(a) || porNome(a, b)
        case 'pv-desc': return (b.pv ?? -1) - (a.pv ?? -1) || porNome(a, b)
        case 'pv-asc': return (a.pv ?? Number.MAX_SAFE_INTEGER) - (b.pv ?? Number.MAX_SAFE_INTEGER) || porNome(a, b)
        case 'def-desc': return (b.defesa ?? -1) - (a.defesa ?? -1) || porNome(a, b)
        case 'def-asc': return (a.defesa ?? Number.MAX_SAFE_INTEGER) - (b.defesa ?? Number.MAX_SAFE_INTEGER) || porNome(a, b)
        default: return vd(a) - vd(b) || porNome(a, b)
      }
    })
    return nomePrimeiro(ordenada, busca, (a) => a.nome)
  }, [ameacas, busca, categoria, elementos, tamanhos, tipos, minimo, maximo, comArte, ordem])

  const temFiltro =
    busca.trim() !== '' || categoria !== 'todas' || comArte || minimo !== null || maximo !== null || [elementos, tamanhos, tipos].some((l) => l.length > 0)

  function limparFiltros() {
    setBusca(''); setCategoria('todas'); setElementos([]); setTamanhos([]); setTipos([]); setVdMin(''); setVdMax(''); setComArte(false)
  }

  // O endereço guarda filtros e ameaça aberta: dá para compartilhar o link e o botão "voltar" não perde o contexto.
  const { escolhida, aberto, abrir, destacar, fechar } = useItemNoEndereco({
    parametro: 'ameaca',
    inicial: inicial.ameaca,
    filtros: {
      q: busca.trim(),
      categoria: categoria !== 'todas' ? categoria : undefined,
      elementos: elementos.join(','),
      tamanhos: tamanhos.join(','),
      tipos: tipos.join(','),
      vdmin: minimo !== null ? String(minimo) : undefined,
      vdmax: maximo !== null ? String(maximo) : undefined,
      arte: comArte ? '1' : undefined,
      ordem: ordem !== 'vd-asc' ? ordem : undefined,
    },
    visivel: (slug) => filtradas.some((a) => a.slug === slug),
    limparFiltros,
    buscar: setBusca,
    detalhe: detalheRef,
    linha: (slug) => itens.current.get(slug),
    aoChegar: (slug) => {
      // Rola só a lista (scrollIntoView puxaria a página inteira).
      const el = itens.current.get(slug)
      const lista = listaRef.current
      if (el && lista) lista.scrollTop += el.getBoundingClientRect().top - lista.getBoundingClientRect().top - lista.clientHeight / 2
    },
  })
  /** Só no celular: lista e ficha não cabem juntas, então uma de cada vez. */
  const painelMovel = aberto ? 'detalhe' : 'lista'
  const slugAtual = escolhida && filtradas.some((a) => a.slug === escolhida) ? escolhida : (filtradas[0]?.slug ?? null)

  useEffect(() => {
    if (!slugAtual) return
    let vivo = true
    void carregarAmeaca(slugAtual).then((r) => {
      if (vivo) setCarregado(r.ok ? { slug: slugAtual, ameaca: r.data, erro: null } : { slug: slugAtual, ameaca: null, erro: r.error })
    })
    return () => { vivo = false }
  }, [slugAtual])

  function abrirDaLista(slug: string) {
    abrir(slug)
    // Na tela larga a ficha já está ao lado. No celular ela ainda está escondida: quem rola é o useItemNoEndereco.
    detalheRef.current?.scrollIntoView({ block: 'start' })
  }

  /** Regra do livro: some o NEX do grupo; VD ≈ metade é fácil, ≈ igual é equilibrado, ≈ uma vez e meia é difícil. */
  function faixaDeEncontro(nivel: 'facil' | 'equilibrado' | 'dificil') {
    const total = (numero(agentes) ?? 0) * (numero(nex) ?? 0)
    const [a, b] = nivel === 'facil' ? [0.35, 0.65] : nivel === 'equilibrado' ? [0.8, 1.2] : [1.3, 1.7]
    setVdMin(String(Math.round(total * a)))
    setVdMax(String(Math.round(total * b)))
  }

  function teclaLista(e: React.KeyboardEvent) {
    const i = filtradas.findIndex((a) => a.slug === slugAtual)
    let alvo = -1
    if (e.key === 'ArrowDown') alvo = Math.min(filtradas.length - 1, i + 1)
    else if (e.key === 'ArrowUp') alvo = Math.max(0, i - 1)
    else if (e.key === 'Home') alvo = 0
    else if (e.key === 'End') alvo = filtradas.length - 1
    if (alvo < 0 || !filtradas[alvo]) return
    e.preventDefault()
    const slug = filtradas[alvo].slug
    destacar(slug)
    itens.current.get(slug)?.focus()
  }

  // k avança e j volta (esquerda/direita no teclado), passando de ameaça em qualquer lugar da página, menos enquanto se digita.
  useEffect(() => {
    function tecla(e: KeyboardEvent) {
      if ((e.key !== 'j' && e.key !== 'k') || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable="true"]')) return
      const i = filtradas.findIndex((a) => a.slug === slugAtual)
      const alvo = filtradas[e.key === 'k' ? i + 1 : i - 1]
      if (!alvo) return
      e.preventDefault()
      destacar(alvo.slug)
      itens.current.get(alvo.slug)?.focus()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
    // `destacar` só usa setState.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtradas, slugAtual])

  const contar = (fn: (a: AmeacaResumo) => boolean) => ameacas.filter((a) => (categoria === 'todas' || a.categoria === categoria) && fn(a)).length
  const tiposPresentes = [...TIPOS, ...(ameacas.some((a) => !a.tipoSer) ? (['Outro'] as const) : [])]

  const gruposBusca: GrupoBusca[] = [
    {
      rotulo: 'Categoria',
      opcoes: CATEGORIAS.filter((c) => c !== 'todas').map((c) => ({ valor: c, contagem: ameacas.filter((a) => a.categoria === c).length })),
      selecionados: categoria === 'todas' ? [] : [categoria],
      onAlternar: (v) => setCategoria((atual) => (atual === v ? 'todas' : (v as Categoria))),
    },
    {
      rotulo: 'Elemento',
      opcoes: ELEMENTOS.map((e) => ({ valor: e, contagem: contar((a) => a.elemento === e), classeInativa: getElementStyle(e).filter, classeAtiva: getElementStyle(e).active })),
      selecionados: elementos,
      onAlternar: (v) => setElementos((l) => alternar(l, v)),
    },
    {
      rotulo: 'Tipo',
      titulo: 'Tipo de ser',
      opcoes: tiposPresentes.map((t) => ({ valor: t, contagem: contar((a) => tipoDe(a) === t) })),
      selecionados: tipos,
      onAlternar: (v) => setTipos((l) => alternar(l, v)),
    },
    {
      rotulo: 'Tamanho',
      opcoes: TAMANHOS.map((t) => ({ valor: t, contagem: contar((a) => a.tamanho === t) })),
      selecionados: tamanhos,
      onAlternar: (v) => setTamanhos((l) => alternar(l, v)),
    },
  ]
  const faixaVd = minimo !== null || maximo !== null ? [`${minimo ?? 0}–${maximo ?? '∞'}`] : []

  const barraFiltros = (
    <BarraFiltros
      busca={{ valor: busca, onChange: setBusca, placeholder: 'Buscar por nome ou descritor…', rotulo: 'Buscar ameaça' }}
      grupos={gruposBusca}
      temFiltro={temFiltro}
      onLimpar={limparFiltros}
      className={cn(painelMovel === 'detalhe' && 'max-lg:hidden')}
    >
        <MenuFiltro rotulo="VD" total={faixaVd.length} escolhidos={faixaVd}>
          <div className="flex items-center gap-2">
            <input type="number" min={0} inputMode="numeric" value={vdMin} onChange={(e) => setVdMin(e.target.value)} placeholder="mín." aria-label="VD mínimo" className="h-9 w-full rounded border border-border bg-background px-2 text-sm" />
            <span className="text-muted-foreground">–</span>
            <input type="number" min={0} inputMode="numeric" value={vdMax} onChange={(e) => setVdMax(e.target.value)} placeholder="máx." aria-label="VD máximo" className="h-9 w-full rounded border border-border bg-background px-2 text-sm" />
          </div>
          <div className="rounded border border-dashed border-border p-2.5">
            <p className="mb-1.5 text-[11px] text-muted-foreground">Encontro para o grupo (regra do livro: VD ≈ soma dos NEX)</p>
            <div className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              <input type="number" min={1} max={12} value={agentes} onChange={(e) => setAgentes(e.target.value)} aria-label="Número de agentes" className="h-8 w-14 rounded border border-border bg-background px-2 text-sm text-foreground" />
              agentes de NEX
              <input type="number" min={5} max={99} value={nex} onChange={(e) => setNex(e.target.value)} aria-label="NEX dos agentes (%)" className="h-8 w-14 rounded border border-border bg-background px-2 text-sm text-foreground" />
              %
            </div>
            <div className="flex gap-1">
              {(['facil', 'equilibrado', 'dificil'] as const).map((n) => (
                <button key={n} type="button" onClick={() => faixaDeEncontro(n)} className={cn(chip(false), 'flex-1 px-1')}>
                  {n === 'facil' ? 'Fácil' : n === 'equilibrado' ? 'Equilibrado' : 'Difícil'}
                </button>
              ))}
            </div>
          </div>
        </MenuFiltro>
      <button type="button" onClick={() => setComArte((v) => !v)} aria-pressed={comArte} className={cn(chip(comArte), 'h-10 border-dashed xl:h-9')}>
        Só com arte
      </button>
    </BarraFiltros>
  )

  return (
    <div className="mx-auto max-w-[1840px] space-y-3 px-4 py-6 sm:px-6">
      <h1 className="sr-only">Ameaças</h1>
      {barraFiltros}

      <div className="grid items-start gap-4 lg:grid-cols-[26rem_minmax(0,1fr)] xl:grid-cols-[32rem_minmax(0,1fr)]">
        <div className={cn('flex max-h-[70vh] flex-col overflow-hidden rounded-lg border border-border bg-card lg:max-h-[calc(100vh-12rem)]', painelMovel === 'detalhe' && 'max-lg:hidden')}>
        <div ref={listaRef} className="min-h-0 overflow-y-auto">
          <table className="w-full table-fixed border-collapse text-[13px]" onKeyDown={teclaLista}>
            <thead className="sticky top-0 z-10 bg-card">
              <tr className="border-b border-border">
                {COLUNAS.map((c) => {
                  const ativa = c.ordens?.includes(ordem) ?? false
                  return (
                    <th key={c.rotulo} scope="col" aria-sort={ativa ? (crescente(ordem) ? 'ascending' : 'descending') : undefined} className={cn('px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground', c.className)}>
                      {c.ordens ? (
                        <button type="button" onClick={() => setOrdem(ordem === c.ordens![0] ? c.ordens![1] : c.ordens![0])} aria-label={`Ordenar por ${c.rotulo}`} className={cn('inline-flex min-h-8 items-center gap-0.5 uppercase hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', ativa && 'text-foreground')}>
                          {c.rotulo}
                          {ativa && <span aria-hidden="true">{crescente(ordem) ? '▲' : '▼'}</span>}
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
                  <td colSpan={COLUNAS.length} className="p-4 text-sm text-muted-foreground">
                    Nenhuma ameaça com esses filtros.{' '}
                    <button type="button" onClick={limparFiltros} className="text-primary hover:underline">Limpar filtros</button>
                  </td>
                </tr>
              )}
              {filtradas.map((a) => {
                const ativa = a.slug === slugAtual
                return (
                  <tr key={a.slug} onClick={() => abrirDaLista(a.slug)} className={cn('cursor-pointer border-b border-border/50 transition-colors', ativa ? 'bg-primary/15' : 'hover:bg-accent/40')}>
                    <td className="px-2">
                      <button
                        type="button"
                        aria-current={ativa ? 'true' : undefined}
                        tabIndex={ativa ? 0 : -1}
                        ref={(el) => { if (el) itens.current.set(a.slug, el); else itens.current.delete(a.slug) }}
                        className={cn('flex min-h-9 w-full scroll-mt-10 items-center truncate rounded text-left font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', ativa ? 'text-primary' : 'text-foreground')}
                      >
                        <span className="truncate">{a.nome}</span>
                      </button>
                    </td>
                    <td className="px-2 max-sm:hidden">{a.elemento ? <ElementoTag nome={a.elemento} /> : <span className="text-muted-foreground">—</span>}</td>
                    <td className="px-2 text-right font-semibold tabular-nums text-foreground">{a.vd ?? '—'}</td>
                    <td className="px-2 text-right tabular-nums text-muted-foreground">{a.pv ?? '—'}</td>
                    <td className="px-2 text-right tabular-nums text-muted-foreground">{a.defesa ?? '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
          <p role="status" className="shrink-0 border-t border-border px-3 py-2 text-xs text-muted-foreground">{filtradas.length} de {ameacas.length} ameaças</p>
        </div>

        <section
          ref={detalheRef}
          aria-label="Ficha da ameaça"
          aria-live="polite"
          aria-busy={!carregado || carregado.slug !== slugAtual}
          className={cn('min-h-[24rem] scroll-mt-[68px] rounded-lg lg:scroll-mt-4 border border-border bg-card p-4 sm:p-6 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto', painelMovel === 'lista' && 'hidden lg:block')}
        >
          <button type="button" onClick={fechar} className={cn(chip(false), "mb-3 flex h-10 items-center gap-1.5 lg:hidden")}>
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Voltar à lista
          </button>
          {!slugAtual ? (
            <p className="text-sm text-muted-foreground">Selecione uma ameaça.</p>
          ) : carregado?.slug === slugAtual && carregado.ameaca ? (
            <FichaAmeaca a={carregado.ameaca} />
          ) : carregado?.slug === slugAtual ? (
            <p className="text-sm text-destructive">{carregado.erro ?? 'Ameaça indisponível'}</p>
          ) : (
            <Esqueleto />
          )}
        </section>
      </div>
    </div>
  )
}
