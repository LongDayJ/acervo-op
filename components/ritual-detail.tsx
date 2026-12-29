'use client'

import { Crosshair, Hourglass, type LucideIcon, Ruler, Scan, Shield, Sparkles, Zap } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn, getElementStyle } from '@/lib/utils'
import { Etiqueta } from '@/components/catalogo/catalogo-base'
import type { Ritual } from '@/lib/types'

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

/** Símbolo oficial em branco (imagem usada como máscara) sobre o fundo escuro. */
export function RitualSymbol({ slug, variante, size }: { slug: string; variante: string; size: number }) {
  const url = `/api/rituais/${slug}/simbolo${variante ? `?variante=${encodeURIComponent(variante)}` : ''}`
  const mask = `url("${url}") center / contain no-repeat`
  return (
    <div className="flex flex-shrink-0 items-center justify-center rounded-xl border border-white/10 bg-black/80 dark:bg-black/25" style={{ width: size, height: size }} role="img" aria-label="Símbolo do ritual">
      <div style={{ width: size * 0.8, height: size * 0.8, background: '#fafafa', mask, WebkitMask: mask }} />
    </div>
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
    <article className="space-y-5">
      <header className={cn('flex flex-wrap items-stretch gap-4 rounded-lg border p-4 transition-colors', destaque ? getElementStyle(destaque).pill : 'border-border bg-white/5')}>
        <div className="min-w-0 flex-1 space-y-2">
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
          <h2 className="text-3xl font-extrabold uppercase tracking-wide text-foreground dark:text-slate-100">{ritual.nome}</h2>
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground dark:text-slate-100">{ritual.fonte.abreviacao ?? ritual.fonte.nome}</p>
        </div>
        <div className="flex w-full shrink-0 items-center justify-between gap-4 sm:w-auto sm:justify-start">
          <div className="rounded bg-black/70 px-4 py-2 text-center text-white">
            <p className="text-[10px] font-bold uppercase tracking-widest opacity-70">Círculo</p>
            <p className="text-3xl font-extrabold leading-none">{ritual.circulo}º</p>
          </div>
          {variante !== null ? <RitualSymbol slug={ritual.slug} variante={variante} size={120} /> : <PentagramSymbol color={COR_ELEMENTO[primario] ?? '#52525b'} size={120} />}
        </div>
      </header>

      <div className="grid gap-x-8 gap-y-5 2xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <section>
          <Etiqueta>Conjuração</Etiqueta>
          {campos.length === 0 ? (
            <p className="text-sm text-foreground dark:text-slate-100">Sem dados de conjuração.</p>
          ) : (
            <dl>
              {campos.map(({ rotulo, chave, Icone }) => (
                <div key={chave} className="flex gap-3 py-[3px] text-[13px]">
                  <dt className="flex h-5 w-28 shrink-0 items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-foreground dark:text-slate-100">
                    <Icone className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    {rotulo}
                  </dt>
                  <dd className="min-w-0 flex-1 font-medium leading-5 text-foreground dark:text-slate-100">{String(ritual[chave])}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>

        <div className="space-y-5">
          <section>
            <Etiqueta>Descrição</Etiqueta>
            <p className="whitespace-pre-line text-[14px] leading-relaxed text-foreground dark:text-slate-100">{ritual.descricao}</p>
          </section>

          {mods.length > 0 && (
            <section>
              <Etiqueta>Modificações</Etiqueta>
              <ModificacoesRitual modificacoes={mods} />
            </section>
          )}
        </div>
      </div>
    </article>
  )
}
