'use client'

import { useState, useMemo } from 'react'
import { cn } from '@/lib/utils'
import { RitualTable } from '@/components/ritual-table'
import { RitualDetail } from '@/components/ritual-detail'
import type { Ritual } from '@/lib/types'

// ── Element pill colors (filter bar) ──────────────────────────────────────────

const EL: Record<string, { text: string; bg: string; border: string; activeBg: string; activeBorder: string }> = {
  Morte:         { text: '#a1a1aa', bg: 'transparent',              border: '#3f3f46', activeBg: 'rgba(115,115,115,0.2)', activeBorder: '#737373' },
  Medo:          { text: '#a1a1aa', bg: 'transparent',              border: '#3f3f46', activeBg: 'rgba(113,113,122,0.2)', activeBorder: '#71717a' },
  Sangue:        { text: '#f87171', bg: 'transparent',              border: '#3f3f46', activeBg: 'rgba(239,68,68,0.15)',  activeBorder: '#ef4444' },
  Conhecimento:  { text: '#facc15', bg: 'transparent',              border: '#3f3f46', activeBg: 'rgba(234,179,8,0.15)',  activeBorder: '#eab308' },
  Energia:       { text: '#c084fc', bg: 'transparent',              border: '#3f3f46', activeBg: 'rgba(168,85,247,0.15)', activeBorder: '#a855f7' },
  'Morto-Vivo':  { text: '#a78bfa', bg: 'transparent',              border: '#3f3f46', activeBg: 'rgba(124,58,237,0.15)', activeBorder: '#7c3aed' },
}

const DEFAULT_EL = { text: '#a1a1aa', bg: 'transparent', border: '#3f3f46', activeBg: 'rgba(82,82,91,0.2)', activeBorder: '#52525b' }

// ── Props ──────────────────────────────────────────────────────────────────────

interface RituaisClientProps {
  rituais: Ritual[]
  circles: string[]
  elementos: string[]
  initialSearch?: string
}

// ── Component ──────────────────────────────────────────────────────────────────

export function RituaisClient({
  rituais,
  circles,
  elementos,
  initialSearch = '',
}: RituaisClientProps) {
  const [search, setSearch] = useState(initialSearch)
  const [selectedCircles, setSelectedCircles] = useState<string[]>([])
  const [selectedElementos, setSelectedElementos] = useState<string[]>([])
  const [selectedSlug, setSelectedSlug] = useState<string | null>(
    rituais[0]?.slug ?? null
  )

  const filtered = useMemo(() => {
    return rituais
      .filter((r) => {
        const matchSearch = r.nome.toLowerCase().includes(search.toLowerCase())
        const matchCircle =
          selectedCircles.length === 0 || selectedCircles.includes(String(r.circulo))
        const matchEl =
          selectedElementos.length === 0 ||
          r.elementos.some((e) => selectedElementos.includes(e))
        return matchSearch && matchCircle && matchEl
      })
      .sort((a, b) => {
        const fonteA = a.fonte?.id ?? 0
        const fonteB = b.fonte?.id ?? 0
        if (fonteA !== fonteB) return fonteA - fonteB
        return a.id - b.id
      })
  }, [rituais, search, selectedCircles, selectedElementos])

  const effectiveSelected = useMemo(() => {
    const inFiltered = filtered.find((r) => r.slug === selectedSlug)
    if (inFiltered) return inFiltered
    return filtered[0] ?? null
  }, [filtered, selectedSlug])

  const toggleCircle = (c: string) =>
    setSelectedCircles((prev) =>
      prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]
    )

  const toggleElemento = (e: string) =>
    setSelectedElementos((prev) =>
      prev.includes(e) ? prev.filter((x) => x !== e) : [...prev, e]
    )

  const hasFilters = selectedCircles.length > 0 || selectedElementos.length > 0

  return (
    <div className="flex" style={{ height: 'calc(100vh - 52px)' }}>
      {/* ── Left panel ── */}
      <div className="w-1/2 flex flex-col border-r border-border/60 min-w-0">
        {/* Header: search + filters */}
        <div className="flex-shrink-0 px-4 pt-4 pb-3 border-b border-border/60 space-y-3 bg-background/80 backdrop-blur-sm">
          {/* Title + count */}
          <div className="flex items-baseline justify-between">
            <h1 className="text-sm font-semibold text-foreground">Rituais</h1>
            <span className="text-xs text-muted-foreground/60">
              {filtered.length} / {rituais.length}
            </span>
          </div>

          {/* Search */}
          <div className="relative">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground/40 pointer-events-none"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar ritual..."
              className={cn(
                'w-full pl-8 pr-3 py-1.5 rounded-md text-xs',
                'bg-white/[0.04] border border-border/60',
                'text-foreground placeholder:text-muted-foreground/40',
                'focus:outline-none focus:border-border focus:bg-white/[0.06]',
                'transition-colors'
              )}
            />
          </div>

          {/* Circle pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {circles.map((c) => {
              const active = selectedCircles.includes(c)
              return (
                <button
                  key={c}
                  onClick={() => toggleCircle(c)}
                  className={cn(
                    'px-2.5 py-0.5 rounded-full text-[11px] font-medium border transition-colors',
                    active
                      ? 'bg-white/[0.12] border-white/30 text-foreground'
                      : 'bg-transparent border-border/60 text-muted-foreground hover:border-border hover:text-foreground/80'
                  )}
                >
                  {c}°
                </button>
              )
            })}

            {/* Element pills */}
            {elementos.map((el) => {
              const active = selectedElementos.includes(el)
              const c = EL[el] ?? DEFAULT_EL
              return (
                <button
                  key={el}
                  onClick={() => toggleElemento(el)}
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-medium border transition-colors"
                  style={
                    active
                      ? { background: c.activeBg, borderColor: c.activeBorder, color: c.text }
                      : { background: 'transparent', borderColor: c.border, color: c.text + '99' }
                  }
                >
                  {el}
                </button>
              )
            })}

            {hasFilters && (
              <button
                onClick={() => {
                  setSelectedCircles([])
                  setSelectedElementos([])
                }}
                className="px-2 py-0.5 rounded-full text-[10px] border border-border/40 text-muted-foreground/50 hover:text-muted-foreground transition-colors"
              >
                limpar
              </button>
            )}
          </div>
        </div>

        {/* Card grid — scrollable */}
        <div className="flex-1 overflow-y-auto px-4 pt-3">
          <RitualTable
            rituais={filtered}
            selectedId={effectiveSelected?.slug ?? null}
            onSelect={setSelectedSlug}
          />
        </div>
      </div>

      {/* ── Right panel ── */}
      <div className="w-1/2 min-w-0 overflow-hidden bg-[#0e0e10]">
        {effectiveSelected ? (
          <RitualDetail ritual={effectiveSelected} />
        ) : (
          <div className="flex items-center justify-center h-full">
            <p className="text-xs text-muted-foreground">
              Selecione um ritual
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
