'use client'

import { useState, useMemo, useEffect, useRef } from 'react'
import { combina, nomePrimeiro } from '@/lib/busca'
import type { Poder, PoderTipo } from '@/lib/types'
import { cn, semMarkdown } from '@/lib/utils'

// ── Tipo colors ───────────────────────────────────────────────────────────────

const TIPO_COLOR: Record<string, { text: string; bg: string; border: string }> = {
  Combatente:   { text: '#60a5fa', bg: 'rgba(96,165,250,0.12)',  border: 'rgba(96,165,250,0.3)'  },
  Especialista: { text: '#34d399', bg: 'rgba(52,211,153,0.12)',  border: 'rgba(52,211,153,0.3)'  },
  Ocultista:    { text: '#c084fc', bg: 'rgba(192,132,252,0.12)', border: 'rgba(192,132,252,0.3)' },
  Paranormal:   { text: '#f472b6', bg: 'rgba(244,114,182,0.12)', border: 'rgba(244,114,182,0.3)' },
  Geral:        { text: '#a1a1aa', bg: 'rgba(161,161,170,0.12)', border: 'rgba(161,161,170,0.3)' },
}
const DEFAULT_TC = { text: '#a1a1aa', bg: 'rgba(161,161,170,0.12)', border: 'rgba(161,161,170,0.3)' }

// Tipos visíveis por classe no filtro
const CLASS_TIPOS: Record<string, PoderTipo[]> = {
  combatente:   ['Combatente', 'Geral'],
  especialista: ['Especialista', 'Geral'],
  ocultista:    ['Ocultista', 'Paranormal', 'Geral'],
}

// Tipo padrão selecionado ao abrir
function defaultActiveType(classeSlug: string): string | null {
  const tipos = CLASS_TIPOS[classeSlug] ?? []
  return tipos.find((t) => t !== 'Geral') ?? tipos[0] ?? null
}

// ── Props ──────────────────────────────────────────────────────────────────────

interface PoderSelectorModalProps {
  open: boolean
  classeSlug: string
  poderes: Poder[]
  selected: Poder | null
  onSelect: (poder: Poder) => void
  onClose: () => void
}

// ── Component ──────────────────────────────────────────────────────────────────

export function PoderSelectorModal({ open, ...props }: PoderSelectorModalProps) {
  // Monta a cada abertura: a busca e o tipo começam sempre do zero.
  return open ? <Dialogo {...props} /> : null
}

function Dialogo({
  classeSlug,
  poderes,
  selected,
  onSelect,
  onClose,
}: Omit<PoderSelectorModalProps, 'open'>) {
  const [search, setSearch] = useState('')
  const [activeTypes, setActiveTypes] = useState<Set<string>>(() => {
    const d = defaultActiveType(classeSlug)
    return d ? new Set([d]) : new Set()
  })
  const dialogRef = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const availableTypes = CLASS_TIPOS[classeSlug] ?? ['Geral']

  // <dialog> nativo: prende o foco, fecha no Esc e devolve o foco a quem abriu.
  useEffect(() => {
    const el = dialogRef.current
    if (el && !el.open) el.showModal()
    inputRef.current?.focus()
  }, [])

  const filtered = useMemo(() => {
    const achados = poderes.filter(
      (p) => (activeTypes.size === 0 || activeTypes.has(p.tipo)) && combina([p.nome, p.descricao, ...(p.requisitos ?? [])], search),
    )
    return nomePrimeiro(achados, search, (p) => p.nome)
  }, [poderes, search, activeTypes])

  function toggleType(tipo: string) {
    setActiveTypes((prev) => {
      const next = new Set(prev)
      if (next.has(tipo)) next.delete(tipo)
      else next.add(tipo)
      return next
    })
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        // clique no fundo escurecido fecha
        if (e.target === dialogRef.current) dialogRef.current?.close()
      }}
      aria-labelledby="poder-titulo"
      className="m-auto w-[min(36rem,calc(100vw-2rem))] rounded-xl border border-border bg-card p-0 text-foreground backdrop:bg-black/65 backdrop:backdrop-blur-sm"
    >
      <div className="flex max-h-[75vh] flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border/60 shrink-0">
          <h2 id="poder-titulo" className="text-sm font-semibold text-foreground">Escolher poder</h2>
          <button
            type="button"
            aria-label="Fechar"
            onClick={() => dialogRef.current?.close()}
            className="-mr-2 flex h-10 w-10 items-center justify-center rounded text-muted-foreground hover:text-foreground transition-colors"
          >
            <svg
              width="13"
              height="13"
              viewBox="0 0 14 14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <line x1="1" y1="1" x2="13" y2="13" />
              <line x1="13" y1="1" x2="1" y2="13" />
            </svg>
          </button>
        </div>

        {/* Search + Filters */}
        <div className="px-4 py-3 space-y-2.5 border-b border-border/40 shrink-0">
          {/* Search input */}
          <div className="flex items-center gap-2 rounded-lg border border-border bg-black/20 px-3 py-2">
            <svg
              width="13"
              height="13"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              className="text-muted-foreground shrink-0"
            >
              <circle cx="6.5" cy="6.5" r="5.5" />
              <line x1="11" y1="11" x2="15" y2="15" />
            </svg>
            <input
              ref={inputRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar poder..."
              aria-label="Buscar poder"
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
            />
            {search && (
              <button
                type="button"
                aria-label="Limpar busca"
                onClick={() => { setSearch(''); inputRef.current?.focus() }}
                className="flex h-6 w-6 items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
              >
                <svg
                  width="11"
                  height="11"
                  viewBox="0 0 14 14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <line x1="1" y1="1" x2="13" y2="13" />
                  <line x1="13" y1="1" x2="1" y2="13" />
                </svg>
              </button>
            )}
          </div>

          {/* Type filter pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {availableTypes.map((tipo) => {
              const active = activeTypes.has(tipo)
              const c = TIPO_COLOR[tipo] ?? DEFAULT_TC
              return (
                <button
                  key={tipo}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleType(tipo)}
                  className="px-2.5 py-1 rounded text-xs font-medium border transition-all"
                  style={
                    active
                      ? { color: c.text, background: c.bg, borderColor: c.border }
                      : {
                          color: 'var(--muted-foreground)',
                          background: 'transparent',
                          borderColor: 'var(--border)',
                        }
                  }
                >
                  {tipo}
                </button>
              )
            })}
            <span role="status" className="ml-auto text-xs text-muted-foreground tabular-nums">
              {filtered.length} resultado{filtered.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>

        {/* Power list */}
        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <p className="text-sm text-muted-foreground">Nenhum poder encontrado</p>
            </div>
          ) : (
            <div className="py-1">
              {filtered.map((poder) => {
                const isSelected = selected?.id === poder.id
                const c = TIPO_COLOR[poder.tipo] ?? DEFAULT_TC
                return (
                  <button
                    key={poder.id}
                    type="button"
                    aria-current={isSelected ? 'true' : undefined}
                    onClick={() => {
                      onSelect(poder)
                      dialogRef.current?.close()
                    }}
                    className={cn(
                      'w-full text-left px-4 py-2.5 transition-colors border-b border-border/15 last:border-0 space-y-0.5',
                      isSelected ? 'bg-primary/[0.08]' : 'hover:bg-white/[0.04]',
                    )}
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={cn(
                          'text-sm font-medium',
                          isSelected ? 'text-primary' : 'text-foreground',
                        )}
                      >
                        {poder.nome}
                      </span>
                      <span
                        className="text-xs font-semibold px-1.5 py-0.5 rounded border leading-none"
                        style={{ color: c.text, background: c.bg, borderColor: c.border }}
                      >
                        {poder.tipo}
                      </span>
                      {poder.requisitos && poder.requisitos.length > 0 && (
                        <span className="text-xs text-muted-foreground/40 ml-auto shrink-0">
                          Req: {poder.requisitos.join(', ')}
                        </span>
                      )}
                    </div>
                    {poder.descricao && (
                      <p className="text-[12px] text-muted-foreground/65 leading-snug line-clamp-2">
                        {semMarkdown(poder.descricao)}
                      </p>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </dialog>
  )
}
