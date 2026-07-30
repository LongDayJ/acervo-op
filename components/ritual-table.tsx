'use client'

import { cn } from '@/lib/utils'
import type { Ritual } from '@/lib/types'

// ── Element config ────────────────────────────────────────────────────────────

const EL: Record<string, { dot: string; text: string; bg: string; border: string }> = {
  Morte:         { dot: '#737373', text: '#a1a1aa', bg: 'rgba(115,115,115,0.12)', border: 'rgba(115,115,115,0.35)' },
  Medo:          { dot: '#71717a', text: '#a1a1aa', bg: 'rgba(113,113,122,0.12)', border: 'rgba(113,113,122,0.35)' },
  Sangue:        { dot: '#ef4444', text: '#f87171', bg: 'rgba(239,68,68,0.12)',   border: 'rgba(239,68,68,0.35)'   },
  Conhecimento:  { dot: '#eab308', text: '#facc15', bg: 'rgba(234,179,8,0.12)',   border: 'rgba(234,179,8,0.35)'   },
  Energia:       { dot: '#a855f7', text: '#c084fc', bg: 'rgba(168,85,247,0.12)',  border: 'rgba(168,85,247,0.35)'  },
  'Morto-Vivo':  { dot: '#7c3aed', text: '#a78bfa', bg: 'rgba(124,58,237,0.12)', border: 'rgba(124,58,237,0.35)'  },
}

const DEFAULT_EL = { dot: '#52525b', text: '#a1a1aa', bg: 'rgba(82,82,91,0.12)', border: 'rgba(82,82,91,0.35)' }

function elConfig(elementos: string[]) {
  return EL[elementos[0]] ?? DEFAULT_EL
}

// ── Badge ─────────────────────────────────────────────────────────────────────

function ElBadge({ el }: { el: string }) {
  const c = EL[el] ?? DEFAULT_EL
  return (
    <span
      style={{ background: c.bg, color: c.text, border: `1px solid ${c.border}` }}
      className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold leading-none"
    >
      {el}
    </span>
  )
}

// ── Card ──────────────────────────────────────────────────────────────────────

interface RitualTableProps {
  rituais: Ritual[]
  selectedId: string | null
  onSelect: (slug: string) => void
}

export function RitualTable({ rituais, selectedId, onSelect }: RitualTableProps) {
  if (rituais.length === 0) {
    return (
      <div className="flex items-center justify-center h-20 text-xs text-muted-foreground">
        Nenhum ritual encontrado
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-2 pb-4">
      {rituais.map((ritual) => {
        const active = selectedId === ritual.slug
        const c = elConfig(ritual.elementos)

        return (
          <button
            key={ritual.slug}
            onClick={() => onSelect(ritual.slug)}
            className={cn(
              'text-left rounded flex flex-col gap-2.5 p-3.5 transition-colors cursor-pointer',
              'border',
              active
                ? 'bg-white/[0.07] border-white/[0.15]'
                : 'bg-[#141416] border-[#27272a] hover:bg-[#1a1a1c]',
            )}
            style={{ borderTop: `2px solid ${c.dot}` }}
          >
            {/* Name + circle */}
            <div className="flex items-start justify-between gap-2">
              <span
                className={cn(
                  'text-[13px] font-semibold leading-snug text-left',
                  active ? 'text-foreground' : 'text-foreground/85',
                )}
              >
                {ritual.nome}
              </span>
              <span className="flex-shrink-0 w-5 h-5 rounded-full border border-white/15 flex items-center justify-center text-[10px] font-semibold text-muted-foreground">
                {ritual.circulo}
              </span>
            </div>

            {/* Badges */}
            <div className="flex flex-wrap gap-1">
              {ritual.elementos.map((el) => (
                <ElBadge key={el} el={el} />
              ))}
              <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium leading-none bg-white/5 border border-white/10 text-muted-foreground">
                {ritual.circulo}º Círculo
              </span>
            </div>

            {/* Source */}
            <div className="flex items-center gap-1.5 mt-auto pt-2 border-t border-white/5">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-muted-foreground/40 shrink-0">
                <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
                <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
              </svg>
              <span className="text-[10px] text-muted-foreground/50 uppercase tracking-wide font-medium truncate">
                {ritual.fonte.abreviacao ?? ritual.fonte.nome}
              </span>
            </div>
          </button>
        )
      })}
    </div>
  )
}
