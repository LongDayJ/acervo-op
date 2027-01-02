'use client'

import { ArrowLeft, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { BuscaInteligente, type GrupoBusca, type OpcaoFiltro } from '@/components/catalogo/busca-inteligente'
import { useItemNoEndereco } from '@/components/catalogo/usar-item-no-endereco'
import { MenuFiltro, chip } from '@/components/menu-filtro'
import { cn } from '@/lib/utils'

// ——— Peças de interface compartilhadas pelas páginas de catálogo ———

/** Etiqueta de seção, como as tarjas pretas do livro (invertida no tema escuro). */
export function Etiqueta({ children }: { children: React.ReactNode }) {
  return <h3 className="mb-1.5 inline-block bg-foreground px-2 py-[3px] text-xs font-extrabold uppercase tracking-[0.14em] text-background">{children}</h3>
}

export function GrupoFiltro({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-1.5">
      <legend className="mb-1 text-xs font-bold uppercase tracking-widest text-muted-foreground/70">{titulo}</legend>
      <div className="flex flex-wrap gap-1">{children}</div>
    </fieldset>
  )
}

/** Grupo de chips de seleção múltipla, com contagem opcional. */
function FiltroMulti({ titulo, opcoes, selecionados, onAlternar }: { titulo: string; opcoes: OpcaoFiltro[]; selecionados: string[]; onAlternar: (v: string) => void }) {
  if (opcoes.length === 0) return null
  return (
    <GrupoFiltro titulo={titulo}>
      {opcoes.map((o) => {
        const ativo = selecionados.includes(o.valor)
        return (
          <button
            key={o.valor}
            type="button"
            onClick={() => onAlternar(o.valor)}
            aria-pressed={ativo}
            className={o.classeAtiva ? cn('h-8 rounded border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring max-xl:h-10', ativo ? o.classeAtiva : o.classeInativa) : chip(ativo)}
          >
            {o.rotulo ?? o.valor}
            {o.contagem !== undefined && <span className="ml-1 opacity-60">{o.contagem}</span>}
          </button>
        )
      })}
    </GrupoFiltro>
  )
}

/** Botão da barra: abre as opções e mostra o que está marcado. */
function FiltroBarra({ rotulo, titulo = rotulo, opcoes, selecionados, onAlternar }: GrupoBusca) {
  if (opcoes.length === 0) return null
  return (
    <MenuFiltro rotulo={rotulo} total={selecionados.length} escolhidos={selecionados.map((v) => opcoes.find((o) => o.valor === v)?.rotulo ?? v)}>
      <FiltroMulti titulo={titulo} opcoes={opcoes} selecionados={selecionados} onAlternar={onAlternar} />
    </MenuFiltro>
  )
}

interface BarraFiltrosProps {
  busca: { valor: string; onChange: (v: string) => void; placeholder: string; rotulo: string }
  /** Cada grupo vira um botão na barra e uma sugestão na busca. */
  grupos: GrupoBusca[]
  /** Há busca ou filtro ligado: mostra o "Limpar". */
  temFiltro: boolean
  onLimpar: () => void
  className?: string | false
  /** Filtros que não são lista de opções (faixas, liga/desliga). */
  children?: React.ReactNode
}

export function BarraFiltros({ busca, grupos, temFiltro, onLimpar, className, children }: BarraFiltrosProps) {
  return (
    <div role="search" className={cn('relative flex flex-wrap items-center gap-2', className)}>
      <BuscaInteligente {...busca} grupos={grupos} />
      {grupos.filter((g) => !g.semBotao).map((g) => (
        <FiltroBarra key={g.rotulo} {...g} />
      ))}
      {children}
      {temFiltro && (
        <button type="button" onClick={onLimpar} className="flex h-10 items-center gap-1 px-2 text-xs text-muted-foreground hover:text-foreground xl:h-9">
          Limpar <X aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}

/** Cabeçalho que ordena: o 1º clique usa `asc`, o 2º `desc`. */
export function ordenacaoDe<O extends string>(ordem: O, setOrdem: (o: O) => void, asc: O, desc: O): ColunaCatalogo<never>['ordenacao'] {
  return {
    direcao: ordem === asc ? 'ascending' : ordem === desc ? 'descending' : undefined,
    alternar: () => setOrdem(ordem === asc ? desc : asc),
  }
}

// ——— Estrutura: filtros em cima, tabela | ficha ———

export interface ColunaCatalogo<T> {
  rotulo: string
  /** Classes do cabeçalho e das células (largura, o que esconder em tela estreita). */
  className?: string
  celula: (t: T) => React.ReactNode
  /** Ausente: a coluna não ordena. */
  ordenacao?: { direcao: 'ascending' | 'descending' | undefined; alternar: () => void }
}

interface CatalogoBaseProps<T> {
  /** A 1ª coluna é o nome. */
  colunas: ColunaCatalogo<T>[]
  titulo: string
  /** Itens já filtrados e ordenados pela página. */
  filtrados: T[]
  totalGeral: number
  chaveDe: (t: T) => string
  /** Item aberto ao chegar por link (vem do parâmetro `item` do endereço). */
  itemInicial: string | null
  renderFicha: (t: T) => React.ReactNode
  busca: { valor: string; onChange: (v: string) => void; placeholder: string; rotulo: string }
  /** Cada grupo vira um botão na barra e uma sugestão na busca. */
  grupos: GrupoBusca[]
  /** Há busca ou filtro ligado: mostra o "Limpar". */
  temFiltro: boolean
  onLimpar: () => void
  /** Filtros e ordem no endereço (sem o item, que a base acrescenta). Valores vazios saem do endereço. */
  params: Record<string, string | undefined>
  rotuloLista: string
  rotuloFicha: string
  textoVazio?: string
  /** Filtros que não são lista de opções (ver BarraFiltros). */
  filtrosExtras?: React.ReactNode
  /** Ocupa a janela: margens mínimas, lista e ficha com a mesma altura. */
  telaCheia?: boolean
}

export function CatalogoBase<T>({
  titulo, filtrados, totalGeral, chaveDe, itemInicial, renderFicha, busca, grupos, temFiltro, onLimpar, params,
  colunas, rotuloLista, rotuloFicha, textoVazio = 'Nada encontrado com esses filtros.', filtrosExtras, telaCheia,
}: CatalogoBaseProps<T>) {
  const itensRef = useRef(new Map<string, HTMLButtonElement>())
  const detalheRef = useRef<HTMLElement>(null)
  const tabelaRef = useRef<HTMLDivElement>(null)

  const { escolhida, aberto, abrir, destacar, fechar } = useItemNoEndereco({
    parametro: 'item',
    inicial: itemInicial,
    filtros: params,
    visivel: (chave) => filtrados.some((t) => chaveDe(t) === chave),
    limparFiltros: onLimpar,
    buscar: busca.onChange,
    detalhe: detalheRef,
    linha: (chave) => itensRef.current.get(chave),
    aoChegar: (chave) => {
      // Rola só a tabela (scrollIntoView puxaria a página inteira).
      const caixa = tabelaRef.current
      const linha = itensRef.current.get(chave)?.closest('tr')
      if (linha && caixa) caixa.scrollTop = Math.max(0, linha.offsetTop - caixa.clientHeight / 2)
    },
  })
  /** Só no celular: lista e ficha não cabem juntas, então uma de cada vez. */
  const painelMovel = aberto ? 'detalhe' : 'lista'

  const atual = escolhida && filtrados.some((t) => chaveDe(t) === escolhida) ? escolhida : (filtrados[0] ? chaveDe(filtrados[0]) : null)
  const itemAtual = filtrados.find((t) => chaveDe(t) === atual) ?? null

  // Mesmos atalhos de Ameaças: K avança, J volta.
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.key !== 'j' && e.key !== 'k') || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable="true"]')) return
      const i = filtrados.findIndex((t) => chaveDe(t) === atual)
      const alvo = filtrados[e.key === 'k' ? i + 1 : i - 1]
      if (!alvo) return
      e.preventDefault()
      const chave = chaveDe(alvo)
      destacar(chave)
      itensRef.current.get(chave)?.scrollIntoView({ block: 'nearest' })
    }
    document.addEventListener('keydown', tecla)
    return () => document.removeEventListener('keydown', tecla)
    // `destacar` só usa setState.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtrados, atual, chaveDe])

  function abrirDaLista(chave: string) {
    abrir(chave)
    // Na tela larga a ficha já está ao lado. No celular ela ainda está escondida: quem rola é o useItemNoEndereco.
    detalheRef.current?.scrollIntoView({ block: 'start' })
  }

  function teclaLista(e: React.KeyboardEvent) {
    const i = filtrados.findIndex((t) => chaveDe(t) === atual)
    let alvo = -1
    if (e.key === 'ArrowDown') alvo = Math.min(filtrados.length - 1, i + 1)
    else if (e.key === 'ArrowUp') alvo = Math.max(0, i - 1)
    else if (e.key === 'Home') alvo = 0
    else if (e.key === 'End') alvo = filtrados.length - 1
    if (alvo < 0 || !filtrados[alvo]) return
    e.preventDefault()
    const chave = chaveDe(filtrados[alvo])
    destacar(chave)
    itensRef.current.get(chave)?.focus()
  }

  const ficha = (
    <section
      ref={detalheRef}
      aria-label={rotuloFicha}
      aria-live="polite"
      className={cn('min-h-[24rem] scroll-mt-[68px] rounded-lg lg:scroll-mt-4 border border-border bg-card p-4 sm:p-6 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto', telaCheia && 'lg:h-[calc(100vh-8.5rem)] lg:max-h-none', painelMovel === 'lista' && 'hidden lg:block')}
    >
      <button type="button" onClick={fechar} className="mb-3 flex h-10 items-center gap-1.5 rounded border border-border bg-background px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden">
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Voltar à lista
      </button>
      {itemAtual ? renderFicha(itemAtual) : <p className="text-sm text-muted-foreground">Selecione um item.</p>}
    </section>
  )

  const escondida = painelMovel === 'detalhe' && 'hidden lg:flex'
  return (
    <div className={cn('space-y-3 px-4', telaCheia ? 'py-4' : 'mx-auto max-w-[1840px] py-6 sm:px-6 sm:py-8')}>
      <h1 className="sr-only">{titulo}</h1>
      <BarraFiltros busca={busca} grupos={grupos} temFiltro={temFiltro} onLimpar={onLimpar} className={escondida}>
        {filtrosExtras}
      </BarraFiltros>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[26rem_minmax(0,1fr)] xl:grid-cols-[minmax(0,44rem)_minmax(0,1fr)]">
        <div className={cn('flex max-h-[70vh] flex-col overflow-hidden rounded-lg border border-border bg-card lg:max-h-[calc(100vh-9.5rem)]', telaCheia && 'lg:h-[calc(100vh-8.5rem)] lg:max-h-none', painelMovel === 'detalhe' && 'hidden lg:flex')}>
          <div ref={tabelaRef} className="min-h-0 overflow-y-auto">
          <table aria-label={rotuloLista} className="w-full table-fixed border-collapse text-[13px]" onKeyDown={teclaLista}>
            <thead className="sticky top-0 z-10 bg-card">
              <tr className="border-b border-border">
                {colunas.map((c) => (
                  <th key={c.rotulo} scope="col" aria-sort={c.ordenacao?.direcao} className={cn('px-2 py-0.5 text-left text-xs font-bold uppercase tracking-wide text-muted-foreground dark:text-slate-100', c.className)}>
                    {c.ordenacao ? (
                      <button type="button" onClick={c.ordenacao.alternar} aria-label={`Ordenar por ${c.rotulo}`} className={cn('inline-flex min-h-8 max-sm:min-h-11 items-center gap-0.5 uppercase hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', c.ordenacao.direcao && 'text-foreground')}>
                        {c.rotulo}
                        {c.ordenacao.direcao && <span aria-hidden="true">{c.ordenacao.direcao === 'ascending' ? '▲' : '▼'}</span>}
                      </button>
                    ) : (
                      c.rotulo
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtrados.length === 0 && (
                <tr>
                  <td colSpan={colunas.length} className="p-4 text-sm text-muted-foreground dark:text-slate-100">
                    {textoVazio} <button type="button" onClick={onLimpar} className="text-primary hover:underline max-sm:min-h-11">Limpar filtros</button>
                  </td>
                </tr>
              )}
              {filtrados.map((t) => {
                const chave = chaveDe(t)
                const ativa = chave === atual
                return (
                  <tr key={chave} onClick={() => abrirDaLista(chave)} className={cn('cursor-pointer border-b border-border/50 transition-colors', ativa ? 'bg-primary/15' : 'hover:bg-accent/40')}>
                    {colunas.map((c, i) => (
                      <td key={c.rotulo} className={cn('px-2', c.className)}>
                        {i === 0 ? (
                          <button
                            type="button"
                            aria-current={ativa ? 'true' : undefined}
                            tabIndex={ativa ? 0 : -1}
                            ref={(el) => { if (el) itensRef.current.set(chave, el); else itensRef.current.delete(chave) }}
                            className={cn('flex min-h-9 w-full scroll-mt-10 items-center rounded text-left font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', ativa ? 'text-primary-forte' : 'text-foreground dark:text-slate-100')}
                          >
                            <span className="truncate">{c.celula(t)}</span>
                          </button>
                        ) : (
                          <div className="truncate text-muted-foreground dark:text-slate-100">{c.celula(t)}</div>
                        )}
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
          </div>
          <p role="status" aria-live="polite" className="shrink-0 border-t border-border px-3 py-2 text-xs text-muted-foreground dark:text-slate-100">
            {filtrados.length} de {totalGeral}
          </p>
        </div>
        {ficha}
      </div>
    </div>
  )
}
