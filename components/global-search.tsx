'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { usePathname, useRouter } from 'next/navigation'
import { Activity, Backpack, BookOpen, ChevronRight, Route, ScrollText, Search, Skull, Sword, Users, Wrench, X } from 'lucide-react'
import { GiUpgrade } from '@/components/desenhos-comuns'
import { PainelDeConsulta } from '@/components/painel-de-consulta'
import { combina, nomePrimeiro, normalizar } from '@/lib/busca'
import type { TabelaDeRegra } from '@/lib/regras-rapidas'
import { cn } from '@/lib/utils'

type ItemType = 'ritual' | 'poder' | 'origem' | 'trilha' | 'arma' | 'equipamento' | 'modificacao' | 'ameaca' | 'condicao' | 'regra'

interface SearchItem {
  type: ItemType
  nome: string
  slug: string
  fonte: string
  elementos?: string[]
  tipo?: string
  pericias?: string[]
  /** Destino exato: abre já na ficha do resultado. Ausente quando o texto abre na própria busca. */
  href?: string
  /** Condições e regras não têm página: o texto aparece embaixo do resultado. */
  texto?: string
}

type Registro = Omit<SearchItem, 'type' | 'texto'>

interface SearchData {
  rituais: Registro[]
  poderes: Registro[]
  origens: Registro[]
  trilhas: Registro[]
  armas: Registro[]
  equipamentos: Registro[]
  modificacoes: Registro[]
  ameacas: Registro[]
  condicoes: (Registro & { descricao: string })[]
}

const TYPE_CONFIG: Record<ItemType, { label: string; href?: string; Icon: React.ElementType; color: string }> = {
  ritual: { label: 'Rituais', href: '/rituais', Icon: BookOpen, color: 'text-blue-600 dark:text-blue-400' },
  poder: { label: 'Poderes', href: '/poderes', Icon: GiUpgrade, color: 'text-amber-600 dark:text-amber-400' },
  origem: { label: 'Origens', href: '/origens', Icon: Users, color: 'text-primary' },
  trilha: { label: 'Trilhas', href: '/trilhas', Icon: Route, color: 'text-primary' },
  arma: { label: 'Armas', href: '/armas', Icon: Sword, color: 'text-red-600 dark:text-red-400' },
  equipamento: { label: 'Equipamentos', href: '/equipamentos', Icon: Backpack, color: 'text-red-600 dark:text-red-400' },
  modificacao: { label: 'Modificações e Maldições', href: '/modificacoes', Icon: Wrench, color: 'text-red-600 dark:text-red-400' },
  ameaca: { label: 'Ameaças', href: '/ameacas', Icon: Skull, color: 'text-rose-600 dark:text-rose-400' },
  condicao: { label: 'Condições', Icon: Activity, color: 'text-primary' },
  regra: { label: 'Regras rápidas', Icon: ScrollText, color: 'text-primary' },
}

const ORDER: ItemType[] = ['ritual', 'poder', 'origem', 'trilha', 'arma', 'equipamento', 'modificacao', 'ameaca', 'condicao', 'regra']
/** Máximo de resultados por grupo: a lista não pode ser dominada por um só. */
const LIMITE_POR_GRUPO = 5

/** Ficha ou campanha aberta: o resultado aparece por cima, sem sair da tela. "/fichas/nova" conta. */
const CONSULTA_POR_CIMA = /^\/(fichas|campanhas)\/[^/]+/

/** Evento do botão de busca do cabeçalho (celular). */
export const ABRIR_BUSCA = 'abrir-busca'

/** Cada tabela vira um resultado inteiro e um por linha ("Agarrar", "Porta de madeira"). */
function regrasParaBusca(tabelas: readonly TabelaDeRegra[]): SearchItem[] {
  return tabelas.flatMap((t) => {
    // Na tabela de medo a 1ª coluna é o resultado do dado; o nome vem na 2ª.
    const iNome = /^\d/.test(t.linhas[0]?.[0] ?? '') ? 1 : 0
    const detalhes = (linha: readonly string[]) => t.colunas.map((c, i) => ({ c, v: linha[i], i })).filter((x) => x.i !== iNome)
    const fonte = t.fonte ?? 'Livro básico'
    const tabela: SearchItem = {
      type: 'regra',
      nome: t.titulo,
      slug: t.id,
      fonte,
      tipo: 'Tabela',
      texto: [
        ...t.linhas.map((l) => `${l[iNome]}: ${detalhes(l).map((x) => (/^[\d—]/.test(x.v) ? `${x.c} ${x.v}` : x.v)).join(' · ')}`),
        ...(t.notas ?? []),
      ].join('\n'),
    }
    const linhas = t.linhas.map((l, n): SearchItem => ({
      type: 'regra',
      nome: l[iNome],
      slug: `${t.id}-${n}`,
      fonte,
      // "Caído" existe para o atacante e para o alvo: sem isto os dois resultados ficam iguais.
      tipo: t.linhas.filter((o) => o[iNome] === l[iNome]).length > 1 ? `${t.titulo} · ${detalhes(l)[0].v}` : t.titulo,
      texto: detalhes(l).map((x) => `${x.c}: ${x.v}`).join('\n'),
    }))
    return [tabela, ...linhas]
  })
}

function ItemMeta({ item }: { item: SearchItem }) {
  const extra = item.elementos?.join(', ') || item.tipo || item.pericias?.join(', ')
  return (
    <span className="mt-[1px] flex items-center gap-1.5 text-xs text-muted-foreground">
      {extra && <span className="truncate">{extra}</span>}
      {extra && item.fonte && <span aria-hidden="true">·</span>}
      <span className="shrink-0 font-medium">{item.fonte}</span>
    </span>
  )
}

/** Linha da lista por onde o teclado anda: um resultado ou o "ver todos" do grupo. */
type Linha = { id: string; item: SearchItem } | { id: string; verTodos: ItemType; total: number }

export function GlobalSearch({ fullWidth = false }: { fullWidth?: boolean }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [allItems, setAllItems] = useState<SearchItem[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [focused, setFocused] = useState(false)
  const [activeIdx, setActiveIdx] = useState(0)
  /** Condição ou regra com o texto aberto. */
  const [expandido, setExpandido] = useState<string | null>(null)
  /** Condições e regras não têm página: "ver todos" solta o limite aqui mesmo. */
  const [semLimite, setSemLimite] = useState<ItemType[]>([])
  /** No celular, aberta: o campo aparece logo abaixo do cabeçalho. */
  const [flutua, setFlutua] = useState(false)
  const [consulta, setConsulta] = useState<{ nome: string; href: string } | null>(null)

  const router = useRouter()
  const pathname = usePathname()
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  /** Quem tinha o foco antes do atalho: o Esc devolve. */
  const voltarPara = useRef<HTMLElement | null>(null)
  const idLista = useId()

  const load = useCallback(async () => {
    if (allItems || loading) return
    setLoading(true)
    setErro(null)
    try {
      // As regras só entram no pacote da página quando alguém usa a busca.
      const [res, { REGRAS_RAPIDAS }] = await Promise.all([fetch('/api/search'), import('@/lib/regras-rapidas')])
      if (res.status === 401) {
        setErro('Entre na sua conta para buscar no acervo.')
        return
      }
      if (!res.ok) throw new Error(`/api/search retornou ${res.status}`)
      const data = (await res.json()) as SearchData
      const comTipo = (type: ItemType, lista: Registro[]): SearchItem[] => lista.map((r) => ({ ...r, type }))
      setAllItems([
        ...comTipo('ritual', data.rituais),
        ...comTipo('poder', data.poderes),
        ...comTipo('origem', data.origens),
        ...comTipo('trilha', data.trilhas),
        ...comTipo('arma', data.armas),
        ...comTipo('equipamento', data.equipamentos),
        ...comTipo('modificacao', data.modificacoes),
        ...comTipo('ameaca', data.ameacas),
        ...data.condicoes.map(({ descricao, ...c }): SearchItem => ({ ...c, type: 'condicao', texto: descricao })),
        ...regrasParaBusca(REGRAS_RAPIDAS),
      ])
    } catch (err) {
      console.error('[GlobalSearch] falha ao carregar dados de busca:', err)
      setErro('Não foi possível carregar a busca.')
    } finally {
      setLoading(false)
    }
  }, [allItems, loading])

  const trimmed = query.trim()
  const buscando = trimmed.length > 1
  const comeca = (i: SearchItem) => normalizar(i.nome).startsWith(normalizar(trimmed))
  const grupos = (buscando && allItems ? ORDER : []).flatMap((type) => {
    const achados = nomePrimeiro(
      allItems!.filter((i) => i.type === type && combina(i.texto ? [i.nome, i.tipo ?? '', i.texto] : [i.nome], trimmed)),
      trimmed,
      (i) => i.nome,
    )
    if (achados.length === 0) return []
    const ordenados = [...achados.filter(comeca), ...achados.filter((i) => !comeca(i))]
    const visiveis = semLimite.includes(type) ? ordenados : ordenados.slice(0, LIMITE_POR_GRUPO)
    const linhas: Linha[] = visiveis.map((item) => ({ id: `${type}-${item.href ?? item.slug}`, item }))
    if (visiveis.length < ordenados.length) linhas.push({ id: `${type}-todos`, verTodos: type, total: ordenados.length })
    return [{ type, total: ordenados.length, linhas }]
  })
  // Ordem visual = ordem dos grupos: é nela que as setas do teclado andam.
  const linhas = grupos.flatMap((g) => g.linhas)
  const ativa = Math.min(activeIdx, linhas.length - 1)
  const idOpcao = (i: number) => `${idLista}-${i}`

  function escrever(novo: string) {
    setQuery(novo)
    setOpen(true)
    setActiveIdx(0)
    setExpandido(null)
    setSemLimite([])
  }

  function fechar() {
    setOpen(false)
    setFlutua(false)
    voltarPara.current = null
  }

  function irPara(href: string) {
    setQuery('')
    fechar()
    inputRef.current?.blur()
    // Na mesma página, quem leva até o item é o catálogo; rolar ao topo atrapalharia.
    router.push(href, { scroll: !href.startsWith(`${pathname}?`) })
  }

  function consultar(nome: string, href: string) {
    const anterior = voltarPara.current
    setQuery('')
    fechar()
    inputRef.current?.blur()
    voltarPara.current = anterior
    window.history.pushState({ ...window.history.state }, '')
    setConsulta({ nome, href })
  }

  function fecharConsulta() {
    setConsulta(null)
    voltarPara.current?.focus({ preventScroll: true })
    voltarPara.current = null
  }

  function escolher(linha: Linha) {
    if ('verTodos' in linha) {
      const { href } = TYPE_CONFIG[linha.verTodos]
      if (href) irPara(`${href}?q=${encodeURIComponent(trimmed)}`)
      else setSemLimite((l) => [...l, linha.verTodos])
    } else if (linha.item.href && CONSULTA_POR_CIMA.test(pathname)) consultar(linha.item.nome, linha.item.href)
    else if (linha.item.href) irPara(linha.item.href)
    else setExpandido((atual) => (atual === linha.id ? null : linha.id))
  }

  function mover(para: number) {
    setActiveIdx(para)
    document.getElementById(idOpcao(para))?.scrollIntoView({ block: 'nearest' })
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      const anterior = voltarPara.current
      fechar()
      inputRef.current?.blur()
      anterior?.focus({ preventScroll: true })
      return
    }
    if (e.key === 'Enter' && erro) {
      e.preventDefault()
      void load()
      return
    }
    if (!open || linhas.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      mover(Math.min(ativa + 1, linhas.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      mover(Math.max(ativa - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      escolher(linhas[ativa])
    }
  }

  useEffect(() => {
    const fora = (e: PointerEvent) => { if (!containerRef.current?.contains(e.target as Node)) fechar() }
    document.addEventListener('pointerdown', fora)
    return () => document.removeEventListener('pointerdown', fora)
    // `fechar` só usa setState e ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Atalhos e botão do cabeçalho. Há uma busca para o celular e outra para tela larga: responde a que está visível.
  useEffect(() => {
    function focar(): boolean {
      const caixa = containerRef.current
      const campo = inputRef.current
      if (!caixa || !campo || !caixa.parentElement?.getClientRects().length) return false
      if (document.activeElement !== campo) voltarPara.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      // Na mesma hora: o celular só abre o teclado se o foco vier dentro do toque.
      if (fullWidth) flushSync(() => setFlutua(true))
      campo.focus({ preventScroll: true })
      campo.select()
      return true
    }
    function tecla(e: KeyboardEvent) {
      if (e.altKey || (e.shiftKey && e.key !== '/')) return
      const comando = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k'
      const barra = e.key === '/' && !e.ctrlKey && !e.metaKey
      if (!comando && !barra) return
      const digitando = e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')
      if (barra && digitando) return
      // Com uma janela aberta por cima, a busca ficaria atrás dela.
      if (document.querySelector('dialog[open], [aria-modal="true"]')) return
      if (focar()) e.preventDefault()
    }
    document.addEventListener('keydown', tecla)
    window.addEventListener(ABRIR_BUSCA, focar)
    return () => {
      document.removeEventListener('keydown', tecla)
      window.removeEventListener(ABRIR_BUSCA, focar)
    }
  }, [fullWidth])

  const showDropdown = open && buscando
  const textoAberto = linhas.find((l) => l.id === expandido)
  const aviso = !showDropdown || erro || !allItems ? '' : textoAberto && 'item' in textoAberto ? `${textoAberto.item.nome}. ${textoAberto.item.texto}` : linhas.length === 0 ? 'Nenhum resultado' : `${grupos.reduce((n, g) => n + g.total, 0)} resultados`

  return (
    <>
      <div
        ref={containerRef}
        // Sem destino (o teclado do celular fechou), os resultados ficam; o toque fora fecha.
        onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) fechar() }}
        className={cn(
          flutua ? 'fixed inset-x-0 top-[52px] z-40 border-b border-border bg-card px-3 py-2 shadow-lg' : 'relative',
          !flutua && fullWidth && 'hidden',
        )}
      >
        <div
          className={cn(
            'flex items-center gap-1.5 px-2 rounded border transition-all duration-200',
            fullWidth ? 'h-10 w-full' : 'h-8 w-[140px] lg:w-[200px]',
            focused
              ? 'border-primary/50 bg-background/80 ring-1 ring-primary/20'
              : 'border-border bg-background/20 hover:border-muted-foreground/60',
          )}
        >
          <Search aria-hidden="true" className={cn('h-3 w-3 shrink-0 transition-colors', focused ? 'text-primary' : 'text-muted-foreground')} />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            value={query}
            onChange={(e) => escrever(e.target.value)}
            onFocus={() => { setFocused(true); setOpen(true); void load() }}
            onBlur={() => setFocused(false)}
            onKeyDown={handleKeyDown}
            placeholder="Buscar acervo..."
            aria-label="Buscar no acervo"
            aria-keyshortcuts="/ Control+K Meta+K"
            aria-autocomplete="list"
            aria-expanded={showDropdown && linhas.length > 0}
            aria-controls={idLista}
            aria-activedescendant={showDropdown && linhas.length > 0 ? idOpcao(ativa) : undefined}
            autoComplete="off"
            enterKeyHint="search"
            className={cn('flex-1 min-w-0 bg-transparent text-foreground placeholder:text-muted-foreground outline-none', fullWidth ? 'text-base' : 'text-xs')}
          />
          {!fullWidth && !query && (
            <kbd title="Atalho: / ou Ctrl+K" className="shrink-0 rounded border border-border px-1.5 font-mono text-xs leading-4 text-muted-foreground">/</kbd>
          )}
          {query && (
            <button
              type="button"
              aria-label="Limpar busca"
              // Sem isto o campo perde o foco antes do clique.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { escrever(''); inputRef.current?.focus({ preventScroll: true }) }}
              className={cn('-mr-1.5 flex shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', fullWidth ? 'h-9 w-9' : 'h-6 w-6')}
            >
              <X aria-hidden="true" className={fullWidth ? 'h-4 w-4' : 'h-3 w-3'} />
            </button>
          )}
        </div>

        <span role="status" className="sr-only">{aviso}</span>

        {showDropdown && (
          <div
            className={cn(
              'absolute z-[100] overflow-hidden rounded-lg border border-border bg-popover shadow-xl',
              flutua ? 'top-[calc(100%+2px)]' : 'top-[calc(100%+6px)]',
              fullWidth ? (flutua ? 'inset-x-3' : 'inset-x-0') : 'right-0 w-[420px]',
            )}
          >
            {erro && !loading ? (
              <div role="alert" className="flex flex-col items-center gap-2 px-4 py-3 text-center text-xs text-foreground">
                {erro}
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => void load()}
                  className="min-h-9 rounded border border-border px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Tentar novamente
                </button>
              </div>
            ) : !allItems ? (
              <div className="px-4 py-3 text-center text-xs text-muted-foreground">Carregando...</div>
            ) : linhas.length === 0 ? (
              <div className="px-4 py-3 text-center text-xs text-muted-foreground">Nenhum resultado para “{trimmed}”.</div>
            ) : (
              <div id={idLista} role="listbox" aria-label="Resultados da busca" className="max-h-[min(480px,60vh)] overflow-y-auto overscroll-contain py-1">
                {grupos.map(({ type, total, linhas: doGrupo }) => {
                  const { label, Icon, color, href } = TYPE_CONFIG[type]
                  return (
                    <div key={type} role="group" aria-label={label}>
                      <div aria-hidden="true" className="flex items-center gap-1.5 px-3 pt-2 pb-1 text-xs text-muted-foreground">
                        <Icon className={cn('h-3 w-3', color)} />
                        <span className="font-semibold uppercase tracking-wider">{label}</span>
                        <span className="ml-auto tabular-nums">{total}</span>
                      </div>
                      {doGrupo.map((linha) => {
                        const i = linhas.indexOf(linha)
                        const isActive = i === ativa
                        const aberto = linha.id === expandido
                        return (
                          <div
                            key={linha.id}
                            id={idOpcao(i)}
                            role="option"
                            aria-selected={isActive}
                            onMouseDown={(e) => e.preventDefault()}
                            onMouseEnter={() => setActiveIdx(i)}
                            onClick={() => escolher(linha)}
                            className={cn('cursor-pointer px-4 py-[5px] max-sm:py-2', isActive && 'bg-primary/10')}
                          >
                            {'verTodos' in linha ? (
                              <span className="text-xs font-medium text-primary">{href ? 'Ver todos em' : 'Mostrar todos em'} {label} ({linha.total})</span>
                            ) : (
                              <>
                                <span className="flex items-center gap-1.5 text-[13px] leading-tight text-foreground">
                                  {linha.item.texto && <ChevronRight aria-hidden="true" className={cn('h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform', aberto && 'rotate-90')} />}
                                  <span className="truncate">{linha.item.nome}</span>
                                  {linha.item.texto && !aberto && <span className="sr-only">(mostra o texto aqui)</span>}
                                </span>
                                <ItemMeta item={linha.item} />
                                {aberto && <span className="mt-1.5 block whitespace-pre-line pb-1 text-[13px] leading-relaxed text-foreground">{linha.item.texto}</span>}
                              </>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>
      {consulta && <PainelDeConsulta key={consulta.href} {...consulta} onFechar={fecharConsulta} />}
    </>
  )
}
