'use client'

import { Crosshair, Hourglass, type LucideIcon, Ruler, Scan, Shield, Sparkles, Zap, Lock } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn, getElementStyle } from '@/lib/utils'
import { Etiqueta } from '@/components/catalogo/catalogo-base'
import type { Ritual } from '@/lib/types'
import { FundoDoElemento, texturaDoElemento } from '@/components/ficha/texturas-de-ritual'

// ── Pentagrama (fallback quando o ritual não tem símbolo oficial) ──────────────

const COR_ELEMENTO: Record<string, string> = {
  Morte: '#737373', Medo: '#71717a', Sangue: '#ef4444', Conhecimento: '#eab308', Energia: '#a855f7', 'Morto-Vivo': '#7c3aed',
}

function PentagramSymbol({ color, size }: { color: string; size: number }) {
  const path = 'M100,10 L120.6,71.7 L185.6,72.2 L133.3,110.8 L152.9,172.8 L100,135 L47.1,172.8 L66.7,110.8 L14.4,72.2 L79.4,71.7 Z'
  return (
    <div className="flex flex-shrink-0 items-center justify-center rounded-xl border border-white/10 bg-black/80 dark:bg-black/25" style={{ width: size, height: size }}>
      <svg width={size * 0.7} height={size * 0.7} viewBox="0 0 200 200" aria-hidden="true">
        <path d={path} fill="none" stroke={color} strokeWidth="12" strokeOpacity="0.15" />
        <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeOpacity="0.6" />
        <g stroke={color} strokeWidth="1.2" strokeOpacity="0.25">
          <line x1="100" y1="10" x2="152.9" y2="172.8" />
          <line x1="185.6" y1="72.2" x2="47.1" y2="172.8" />
          <line x1="14.4" y1="72.2" x2="152.9" y2="172.8" />
          <line x1="100" y1="10" x2="47.1" y2="172.8" />
          <line x1="185.6" y1="72.2" x2="14.4" y2="72.2" />
        </g>
        <circle cx="100" cy="100" r="4" fill={color} opacity="0.5" />
      </svg>
    </div>
  )
}

/** Fica verdadeiro quando o elemento chega perto da tela. Imagem de máscara não tem loading="lazy". */
function useJaApareceu<T extends Element>() {
  const ref = useRef<T>(null)
  const [visivel, setVisivel] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (!entrada.isIntersecting) return
        setVisivel(true)
        observador.disconnect()
      },
      { rootMargin: '200px' },
    )
    observador.observe(el)
    return () => observador.disconnect()
  }, [])
  return { ref, visivel }
}

/** Símbolo oficial (imagem usada como máscara) na cor do texto, sem caixa. Clicar abre ampliado, em branco no preto. */
export function RitualSymbol({ slug, variante, size, className }: { slug: string; variante: string; size: number; className?: string }) {
  const [ampliado, setAmpliado] = useState(false)
  const { ref, visivel } = useJaApareceu<HTMLButtonElement>()
  const url = `/api/rituais/${slug}/simbolo${variante ? `?variante=${encodeURIComponent(variante)}` : ''}`
  const mask = `url("${url}") center / contain no-repeat`
  const desenho = { background: '#fafafa', mask, WebkitMask: mask }
  return (
    <>
      <button
        ref={ref}
        type="button"
        // O símbolo pode estar sobre uma área que também reage ao clique (cartão do catálogo).
        onClick={(e) => {
          e.stopPropagation()
          setAmpliado(true)
        }}
        aria-label="Ampliar o símbolo do ritual"
        aria-haspopup="dialog"
        className={cn(
          'flex flex-shrink-0 cursor-zoom-in items-center justify-center rounded-xl text-foreground transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-slate-100',
          className,
        )}
        style={{ width: size, height: size }}
      >
        <span className="block" style={{ width: size * 0.8, height: size * 0.8, ...(visivel ? { ...desenho, background: 'currentColor' } : undefined) }} />
      </button>
      {ampliado && (
        <dialog
          // showModal deixa acima até do modal do catálogo; Esc fecha só este.
          ref={(el) => {
            if (el && !el.open) el.showModal()
          }}
          // O React propaga close/cancel pela árvore: sem parar aqui, o modal de fora fecharia junto.
          onClose={(e) => {
            e.stopPropagation()
            setAmpliado(false)
          }}
          onCancel={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation()
            e.currentTarget.close()
          }}
          aria-label="Símbolo do ritual ampliado"
          className="m-auto cursor-zoom-out rounded-2xl border border-white/10 bg-black p-6 backdrop:bg-black/80 backdrop:backdrop-blur-sm"
        >
          <div role="img" aria-label="Símbolo do ritual" className="h-[min(70vw,70dvh,32rem)] w-[min(70vw,70dvh,32rem)]" style={desenho} />
        </dialog>
      )}
    </>
  )
}

/** Variante padrão ('') ou a do primeiro elemento do ritual (ex.: Amaldiçoar Arma, que tem um símbolo por elemento). */
function varianteDoSimbolo(ritual: Ritual): string | null {
  const vs = (ritual.simbolos ?? []).map((s) => s.variante)
  if (vs.length === 0) return null
  if (vs.includes('')) return ''
  return ritual.elementos.find((e) => vs.includes(e)) ?? vs[0]
}

const MOD_LABEL: Record<string, string> = { discente: 'Discente', Discente: 'Discente', verdadeiro: 'Verdadeiro', Verdadeiro: 'Verdadeiro' }
const MOD_COR: Record<string, string> = {
  Discente: 'border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-400/30 dark:bg-indigo-400/10 dark:text-indigo-300',
  Verdadeiro: 'border-purple-300 bg-purple-50 text-purple-800 dark:border-purple-400/30 dark:bg-purple-400/10 dark:text-purple-300',
}

export const CAMPOS: { rotulo: string; chave: keyof Ritual; Icone: LucideIcon }[] = [
  { rotulo: 'Execução', chave: 'execucao', Icone: Zap },
  { rotulo: 'Alcance', chave: 'alcance', Icone: Ruler },
  { rotulo: 'Alvo', chave: 'alvo', Icone: Crosshair },
  { rotulo: 'Área', chave: 'area', Icone: Scan },
  { rotulo: 'Efeito', chave: 'efeito', Icone: Sparkles },
  { rotulo: 'Duração', chave: 'duracao', Icone: Hourglass },
  { rotulo: 'Resistência', chave: 'resistencia', Icone: Shield },
]

/** Discente e Verdadeiro, nesta ordem. */
export function ModificacoesRitual({ modificacoes }: { modificacoes: NonNullable<Ritual['modificacoes']> }) {
  const ordem: Record<string, number> = { Discente: 0, discente: 0, Verdadeiro: 1, verdadeiro: 1 }
  return (
    <div className="space-y-2">
      {[...modificacoes]
        .sort((a, b) => (ordem[a.tipo] ?? 2) - (ordem[b.tipo] ?? 2))
        .map((mod, i) => {
          const rotulo = MOD_LABEL[mod.tipo] ?? mod.tipo
          return (
            <div key={i} className={cn('space-y-1 rounded-lg border p-3', MOD_COR[rotulo] ?? 'border-border bg-white/5 text-muted-foreground')}>
              <p className="flex flex-wrap items-center gap-2 text-xs font-bold">
                {rotulo}
                {mod.custo_pe > 0 && <span className="font-medium text-foreground dark:text-slate-100">{mod.custo_pe} PE</span>}
                {mod.requisitos && mod.requisitos.length > 0 && <span className="font-medium text-foreground dark:text-slate-100">· {mod.requisitos.join(', ')}</span>}
              </p>
              <p className="text-[13px] leading-relaxed text-foreground dark:text-slate-100">{mod.descricao}</p>
            </div>
          )
        })}
    </div>
  )
}

/** Caixa escura que separa o texto da textura do elemento. 60% mantém o branco legível até no Medo. */
const CAIXA_SOBRE_FUNDO = 'rounded-md border border-white/20 bg-black/60'

export function DescricaoSobreFundo({ texto, resumida = false }: { texto: string; resumida?: boolean }) {
  return (
    <section>
      <Etiqueta>Descrição</Etiqueta>
      {/* A margem interna fica na caixa: no parágrafo cortado, ela deixaria vazar a linha seguinte. */}
      <div className={`${CAIXA_SOBRE_FUNDO} p-2.5`}>
        <p className={`break-words text-sm leading-relaxed text-white ${resumida ? 'line-clamp-3' : 'whitespace-pre-line'}`}>{texto}</p>
      </div>
    </section>
  )
}

/** Discente e Verdadeiro, uma caixa cada, para ler sobre a textura do elemento. */
export function ModificacoesSobreFundo({ modificacoes }: { modificacoes: NonNullable<Ritual['modificacoes']> }) {
  return (
    <section className="space-y-2">
      <Etiqueta>Modificações</Etiqueta>
      {[...modificacoes]
        .sort((a, b) => Number(a.tipo === 'verdadeiro') - Number(b.tipo === 'verdadeiro'))
        .map((m) => (
          <div key={m.tipo} className={`${CAIXA_SOBRE_FUNDO} overflow-hidden text-white`}>
            <p className="flex items-center justify-between gap-2 bg-white/15 px-2.5 py-1.5">
              <strong className="text-xs uppercase tracking-[0.12em]">{m.tipo}</strong>
              {m.custo_pe > 0 && <span className="shrink-0 rounded bg-white px-1.5 text-xs font-extrabold text-black">+{m.custo_pe} PE</span>}
            </p>
            <div className="px-2.5 py-2">
              <p className="break-words text-sm leading-relaxed">{m.descricao}</p>
              {m.requisitos && m.requisitos.length > 0 && (
                <p className="mt-1.5 flex items-start gap-1 text-xs font-bold uppercase tracking-wide">
                  <Lock className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />
                  Requer {m.requisitos.join(', ')}
                </p>
              )}
            </div>
          </div>
        ))}
    </section>
  )
}

export const ROMANOS = ['I', 'II', 'III', 'IV']

export function RitualDetail({ ritual }: { ritual: Ritual }) {
  const primario = ritual.elementos[0] ?? ''
  const variantes = (ritual.simbolos ?? []).map((s) => s.variante).filter(Boolean)
  const escolhivel = variantes.length > 1
  const [escolhida, setEscolhida] = useState<string | null>(null)
  useEffect(() => setEscolhida(null), [ritual.slug])
  const variante = escolhivel && escolhida && variantes.includes(escolhida) ? escolhida : varianteDoSimbolo(ritual)
  // O cabeçalho acompanha o elemento escolhido (ex.: Amaldiçoar Arma).
  const destaque = variante && ritual.elementos.includes(variante) ? variante : primario

  const campos = CAMPOS.filter(({ chave }) => ritual[chave] && ritual[chave] !== '-')
  const mods = ritual.modificacoes ?? []

  return (
    <article className="dark relative isolate overflow-hidden rounded-lg border border-white/20 text-white transition-colors" style={texturaDoElemento(destaque)}>
      <FundoDoElemento elemento={destaque} />

      <header className="flex flex-wrap items-center gap-4 p-4">
        {variante !== null ? (
          <RitualSymbol slug={ritual.slug} variante={variante} size={120} className="text-white dark:text-white" />
        ) : (
          <PentagramSymbol color="#ffffff" size={120} />
        )}
        <div className="min-w-48 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {ritual.elementos.map((el) => {
              const classe = cn('inline-block rounded px-2 py-[3px] text-[11px] font-extrabold uppercase leading-none tracking-[0.14em]', getElementStyle(el).pill)
              if (!escolhivel || !variantes.includes(el)) return <span key={el} className={classe}>{el}</span>
              const ativo = el === variante
              return (
                <button key={el} type="button" onClick={() => setEscolhida(el)} aria-pressed={ativo} title={`Ver símbolo de ${el}`} className={cn(classe, 'cursor-pointer transition-opacity', ativo ? 'ring-1 ring-white/60' : 'opacity-50 hover:opacity-100')}>
                  {el}
                </button>
              )
            })}
          </div>
          <div className="flex items-center gap-3">
            <span className="shrink-0 rounded bg-black/40 px-2.5 py-1 font-serif text-lg font-bold" aria-label={`${ritual.circulo}º círculo`}>
              {ROMANOS[ritual.circulo - 1] ?? ritual.circulo}
            </span>
            <h2 className="min-w-0 break-words font-serif text-3xl font-bold">{ritual.nome}</h2>
          </div>
          <p className="text-[11px] uppercase tracking-wider text-white/80">{ritual.fonte.abreviacao ?? ritual.fonte.nome}</p>
        </div>
      </header>

      <div className="grid gap-x-8 gap-y-4 px-4 pb-4 2xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <section className="border-t border-white/25 pt-3">
          <Etiqueta>Conjuração</Etiqueta>
          {campos.length === 0 ? (
            <p className="text-sm">Sem dados de conjuração.</p>
          ) : (
            <dl>
              {campos.map(({ rotulo, chave, Icone }) => (
                <div key={chave} className="flex gap-3 py-[3px] text-[13px]">
                  <dt className="flex h-5 w-28 shrink-0 items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide">
                    <Icone className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    {rotulo}
                  </dt>
                  <dd className="min-w-0 flex-1 font-medium leading-5 first-letter:uppercase">{String(ritual[chave])}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>

        <div className="space-y-4">
          <DescricaoSobreFundo texto={ritual.descricao} />

          {mods.length > 0 && <ModificacoesSobreFundo modificacoes={mods} />}
        </div>
      </div>
    </article>
  )
}
