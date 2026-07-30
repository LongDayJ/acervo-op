'use client'

import { cn } from '@/lib/utils'
import type { Ritual } from '@/lib/types'

// ── Element config ─────────────────────────────────────────────────────────────

const EL: Record<string, { dot: string; text: string; bg: string; border: string }> = {
  Morte:         { dot: '#737373', text: '#a1a1aa', bg: 'rgba(115,115,115,0.12)', border: 'rgba(115,115,115,0.35)' },
  Medo:          { dot: '#71717a', text: '#a1a1aa', bg: 'rgba(113,113,122,0.12)', border: 'rgba(113,113,122,0.35)' },
  Sangue:        { dot: '#ef4444', text: '#f87171', bg: 'rgba(239,68,68,0.12)',   border: 'rgba(239,68,68,0.35)'   },
  Conhecimento:  { dot: '#eab308', text: '#facc15', bg: 'rgba(234,179,8,0.12)',   border: 'rgba(234,179,8,0.35)'   },
  Energia:       { dot: '#a855f7', text: '#c084fc', bg: 'rgba(168,85,247,0.12)',  border: 'rgba(168,85,247,0.35)'  },
  'Morto-Vivo':  { dot: '#7c3aed', text: '#a78bfa', bg: 'rgba(124,58,237,0.12)', border: 'rgba(124,58,237,0.35)'  },
}

const DEFAULT_EL = { dot: '#52525b', text: '#a1a1aa', bg: 'rgba(82,82,91,0.12)', border: 'rgba(82,82,91,0.35)' }

// ── Pentagrama SVG ─────────────────────────────────────────────────────────────

function PentagramSymbol({ color, size = 200 }: { color: string; size?: number }) {
  // 5-pointed star: alternating outer (r=90) and inner (r=35) vertices
  const path =
    'M100,10 L120.6,71.7 L185.6,72.2 L133.3,110.8 L152.9,172.8 ' +
    'L100,135 L47.1,172.8 L66.7,110.8 L14.4,72.2 L79.4,71.7 Z'

  return (
    <div
      className="rounded-xl border border-white/10 flex items-center justify-center flex-shrink-0"
      style={{
        width: size,
        height: size,
        background: 'rgba(0,0,0,0.25)',
      }}
    >
      <svg width={size * 0.7} height={size * 0.7} viewBox="0 0 200 200">
        {/* outer glow */}
        <path d={path} fill="none" stroke={color} strokeWidth="12" strokeOpacity="0.15" />
        {/* outline */}
        <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeOpacity="0.6" />
        {/* internal pentagram lines */}
        <g stroke={color} strokeWidth="1.2" strokeOpacity="0.25">
          <line x1="100" y1="10"    x2="152.9" y2="172.8" />
          <line x1="185.6" y1="72.2" x2="47.1"  y2="172.8" />
          <line x1="14.4"  y1="72.2" x2="152.9" y2="172.8" />
          <line x1="100"   y1="10"   x2="47.1"  y2="172.8" />
          <line x1="185.6" y1="72.2" x2="14.4"  y2="72.2"  />
        </g>
        {/* center dot */}
        <circle cx="100" cy="100" r="4" fill={color} opacity="0.5" />
      </svg>
    </div>
  )
}

// ── Stat cell ──────────────────────────────────────────────────────────────────

function StatCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 p-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
      <span className="text-[9px] font-semibold text-muted-foreground/50 uppercase tracking-widest">
        {label}
      </span>
      <span className="text-xs text-foreground/90 font-medium leading-snug">{value}</span>
    </div>
  )
}

// ── Modification row ───────────────────────────────────────────────────────────

const MOD_LABEL: Record<string, string> = {
  discente: 'Discente',
  Discente: 'Discente',
  verdadeiro: 'Verdadeiro',
  Verdadeiro: 'Verdadeiro',
}

const MOD_COLOR: Record<string, { text: string; bg: string; border: string }> = {
  Discente:   { text: '#818cf8', bg: 'rgba(129,140,248,0.1)', border: 'rgba(129,140,248,0.25)' },
  Verdadeiro: { text: '#c084fc', bg: 'rgba(192,132,252,0.1)', border: 'rgba(192,132,252,0.25)' },
}

const DEFAULT_MOD = { text: '#a1a1aa', bg: 'rgba(161,161,170,0.1)', border: 'rgba(161,161,170,0.25)' }

// ── Main component ─────────────────────────────────────────────────────────────

interface RitualDetailProps {
  ritual: Ritual
}

export function RitualDetail({ ritual }: RitualDetailProps) {
  const primaryEl = ritual.elementos[0] ?? ''
  const elC = EL[primaryEl] ?? DEFAULT_EL

  const primaryStats: { label: string; key: keyof Ritual }[] = [
    { label: 'Execução',  key: 'execucao' },
    { label: 'Alcance',   key: 'alcance'  },
    { label: 'Alvo',      key: 'alvo'     },
    { label: 'Duração',   key: 'duracao'  },
  ]

  const secondaryStats: { label: string; key: keyof Ritual }[] = [
    { label: 'Área',       key: 'area'       },
    { label: 'Efeito',     key: 'efeito'     },
    { label: 'Resistência', key: 'resistencia' },
  ]

  const visiblePrimary = primaryStats.filter(
    ({ key }) => ritual[key] && ritual[key] !== '-'
  )

  const visibleSecondary = secondaryStats.filter(
    ({ key }) => ritual[key] && ritual[key] !== '-'
  )

  const hasMods = ritual.modificacoes && ritual.modificacoes.length > 0

  return (
    <div className="h-full overflow-y-auto">
      {/* ── Header ── */}
      <div className="relative px-5 pt-5 pb-4">
        {/* Symbol — absolute top-right */}
        <div className="absolute top-4 right-4">
          <PentagramSymbol color={elC.dot} size={200} />
        </div>

        {/* Badges row — leave room for symbol */}
        <div className="flex items-center gap-2 flex-wrap" style={{ marginRight: 216 }}>
          {ritual.elementos.map((el) => {
            const c = EL[el] ?? DEFAULT_EL
            return (
              <span
                key={el}
                style={{ background: c.bg, color: c.text, border: `1px solid ${c.border}` }}
                className="inline-block px-2 py-0.5 rounded text-[11px] font-semibold leading-none"
              >
                {el}
              </span>
            )
          })}

          <span className="inline-block px-2 py-0.5 rounded text-[11px] font-medium leading-none bg-white/5 border border-white/10 text-muted-foreground">
            {ritual.circulo}º Círculo
          </span>

          <span className="text-border/60">·</span>

          <span className="text-[11px] text-muted-foreground/60">
            {ritual.fonte.abreviacao ?? ritual.fonte.nome}
          </span>
        </div>

        {/* Title */}
        <h2
          className="text-xl font-bold tracking-tight text-foreground leading-tight mt-3"
          style={{ marginRight: 216 }}
        >
          {ritual.nome}
        </h2>
      </div>

      {/* ── Description ── */}
      <div className="px-5 pb-4">
        <p className="text-[13px] leading-relaxed text-foreground/80">
          {ritual.descricao}
        </p>
      </div>

      {/* ── Stats ── */}
      {visiblePrimary.length > 0 && (
        <div className="px-5 pb-4">
          <div className="h-px bg-border/40 mb-4" />
          <div className="grid grid-cols-4 gap-2">
            {visiblePrimary.map(({ label, key }) => (
              <StatCell key={key} label={label} value={String(ritual[key])} />
            ))}
          </div>

          {visibleSecondary.length > 0 && (
            <div
              className="grid gap-2 mt-2"
              style={{ gridTemplateColumns: `repeat(${visibleSecondary.length}, minmax(0, 1fr))` }}
            >
              {visibleSecondary.map(({ label, key }) => (
                <StatCell key={key} label={label} value={String(ritual[key])} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Modifications ── */}
      {hasMods && (
        <div className="px-5 pb-6">
          <div className="h-px bg-border/40 mb-4" />
          <h3 className="text-[10px] font-semibold text-muted-foreground/50 uppercase tracking-widest mb-2">
            Modificações
          </h3>
          <div className="space-y-1.5">
            {[...ritual.modificacoes!]
              .sort((a, b) => {
                const order: Record<string, number> = { Discente: 0, discente: 0, Verdadeiro: 1, verdadeiro: 1 }
                return (order[a.tipo] ?? 2) - (order[b.tipo] ?? 2)
              })
              .map((mod, i) => {
                const label = MOD_LABEL[mod.tipo] ?? mod.tipo
                const c = MOD_COLOR[label] ?? DEFAULT_MOD
                return (
                  <div
                    key={i}
                    className="rounded-lg border p-3 space-y-1.5"
                    style={{ borderColor: c.border, background: c.bg }}
                  >
                    {/* Mod header */}
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold" style={{ color: c.text }}>
                        {label}
                      </span>
                      {mod.custo_pe > 0 && (
                        <span className="text-[10px] text-muted-foreground/70">
                          {mod.custo_pe} PE
                        </span>
                      )}
                      {mod.requisitos && mod.requisitos.length > 0 && (
                        <span className="text-[10px] text-muted-foreground/50">
                          · {mod.requisitos.join(', ')}
                        </span>
                      )}
                    </div>
                    {/* Mod description */}
                    <p className="text-[12px] text-foreground/75 leading-relaxed">
                      {mod.descricao}
                    </p>
                  </div>
                )
              })}
          </div>
        </div>
      )}
    </div>
  )
}
