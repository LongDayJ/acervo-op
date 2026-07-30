'use client'

import { useState, useMemo } from 'react'
import { cn } from '@/lib/utils'
import type { Arma, ArmaCategoria } from '@/lib/types'

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatCritico(margem: number, multi: number): string {
  const m = margem < 20 ? String(margem) : null
  const x = multi > 2 ? `x${multi}` : null
  if (m && x) return `${m}/x${multi}`
  if (m)      return m
  if (x)      return x
  return 'x2'
}

function formatDano(arma: Arma): string {
  if (arma.empunhadura === 'versatil') {
    const partes = [arma.danoUmaMao, arma.danoDuasMaos].filter(Boolean)
    return partes.join(' / ')
  }
  return arma.danoUmaMao ?? arma.danoDuasMaos ?? '—'
}

const PROFICIENCIA_LABEL: Record<string, string> = {
  simples: 'Simples',
  tatica:  'Tática',
  pesada:  'Pesada',
}

const TIPO_DANO_LABEL: Record<string, string> = {
  corte:      'C',
  impacto:    'I',
  perfuracao: 'P',
  balistico:  'B',
  fogo:       'Fogo',
}

const ALCANCE_LABEL: Record<string, string> = {
  curto:   'Curto',
  medio:   'Médio',
  longo:   'Longo',
  extremo: 'Extremo',
}

const TIPO_DANO_PILL: Record<string, string> = {
  corte:      'bg-red-100    text-red-700    dark:bg-red-950/60    dark:text-red-400',
  impacto:    'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-400',
  perfuracao: 'bg-blue-100   text-blue-700   dark:bg-blue-950/60   dark:text-blue-400',
  balistico:  'bg-zinc-100   text-zinc-700   dark:bg-zinc-800      dark:text-zinc-300',
  fogo:       'bg-amber-100  text-amber-700  dark:bg-amber-950/60  dark:text-amber-400',
}

const PROFICIENCIA_PILL: Record<string, string> = {
  simples: 'bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400',
  tatica:  'bg-yellow-100 text-yellow-700 dark:bg-yellow-950/60 dark:text-yellow-400',
  pesada:  'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400',
}

const CATEGORIAS: ArmaCategoria[] = ['0', 'I', 'II', 'III', 'IV']

const CATEGORIA_PILL: Record<string, string> = {
  '0':  'bg-zinc-100   text-zinc-600   dark:bg-zinc-800      dark:text-zinc-400',
  'I':  'bg-sky-100    text-sky-700    dark:bg-sky-950/60    dark:text-sky-400',
  'II': 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-400',
  'III':'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-400',
  'IV': 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-950/60 dark:text-fuchsia-400',
}

function Pill({ value, map }: { value: string; map: Record<string, string> }) {
  const cls = map[value] ?? 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
  return (
    <span className={cn('inline-block px-1.5 py-0.5 rounded text-[11px] font-medium', cls)}>
      {value}
    </span>
  )
}

// ── Component ─────────────────────────────────────────────────────────────────

const PROFICIENCIAS = ['simples', 'tatica', 'pesada'] as const
const TIPOS_DANO    = ['corte', 'impacto', 'perfuracao', 'balistico', 'fogo'] as const

export function ArmasClient({ armas }: { armas: Arma[] }) {
  const [search, setSearch]           = useState('')
  const [proficiencia, setProficiencia] = useState<string>('')
  const [tipoDano, setTipoDano]       = useState<string>('')
  const [categoria, setCategoria]     = useState<string>('')
  const [paranormal, setParanormal]   = useState<'todos' | 'sim' | 'nao'>('todos')

  const filtered = useMemo(() => {
    return armas.filter((a) => {
      if (search && !a.nome.toLowerCase().includes(search.toLowerCase())) return false
      if (proficiencia && a.proficiencia !== proficiencia) return false
      if (tipoDano && a.tipoDano !== tipoDano) return false
      if (categoria && a.categoria !== categoria) return false
      if (paranormal === 'sim' && !a.paranormal) return false
      if (paranormal === 'nao' && a.paranormal) return false
      return true
    })
  }, [armas, search, proficiencia, tipoDano, categoria, paranormal])

  return (
    <div className="max-w-[1100px] mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">Armas</h1>
        <p className="text-sm text-muted-foreground mt-1">{armas.length} arma(s) no compêndio</p>
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar..."
          className="h-8 px-3 rounded border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary/50 w-44"
        />

        <div className="flex gap-1">
          {PROFICIENCIAS.map((p) => (
            <button
              key={p}
              onClick={() => setProficiencia(proficiencia === p ? '' : p)}
              className={cn(
                'h-8 px-3 rounded border text-xs font-medium transition-colors',
                proficiencia === p
                  ? 'border-primary bg-primary/15 text-primary'
                  : 'border-border bg-background text-muted-foreground hover:text-foreground',
              )}
            >
              {PROFICIENCIA_LABEL[p]}
            </button>
          ))}
        </div>

        <div className="flex gap-1">
          {TIPOS_DANO.map((t) => (
            <button
              key={t}
              onClick={() => setTipoDano(tipoDano === t ? '' : t)}
              className={cn(
                'h-8 px-3 rounded border text-xs font-medium transition-colors',
                tipoDano === t
                  ? 'border-primary bg-primary/15 text-primary'
                  : 'border-border bg-background text-muted-foreground hover:text-foreground',
              )}
            >
              {TIPO_DANO_LABEL[t]}
            </button>
          ))}
        </div>

        <div className="flex gap-1">
          {CATEGORIAS.map((c) => (
            <button
              key={c}
              onClick={() => setCategoria(categoria === c ? '' : c)}
              className={cn(
                'h-8 px-3 rounded border text-xs font-medium transition-colors',
                categoria === c
                  ? 'border-primary bg-primary/15 text-primary'
                  : 'border-border bg-background text-muted-foreground hover:text-foreground',
              )}
            >
              Cat. {c}
            </button>
          ))}
        </div>

        <button
          onClick={() => setParanormal(paranormal === 'sim' ? 'todos' : 'sim')}
          className={cn(
            'h-8 px-3 rounded border text-xs font-medium transition-colors',
            paranormal === 'sim'
              ? 'border-violet-500 bg-violet-500/15 text-violet-600 dark:text-violet-300'
              : 'border-border bg-background text-muted-foreground hover:text-foreground',
          )}
        >
          Paranormal
        </button>
      </div>

      {/* Tabela */}
      <div className="rounded-lg border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              {['Arma', 'Cat.', 'Proficiência', 'Dano', 'Crítico', 'Alcance', 'Tipo', 'Espaços', 'Habilidades'].map((h) => (
                <th key={h} className="px-3 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-3 py-8 text-center text-sm text-muted-foreground">
                  Nenhuma arma encontrada
                </td>
              </tr>
            ) : filtered.map((arma, i) => (
              <tr
                key={arma.id}
                className={cn(
                  'border-b border-border/50 hover:bg-muted/10 transition-colors',
                  i === filtered.length - 1 && 'border-b-0',
                )}
              >
                <td className="px-3 py-2.5">
                  <div className="font-medium text-foreground">{arma.nome}</div>
                  {arma.paranormal && (
                    <span className="text-[10px] text-violet-500">paranormal</span>
                  )}
                </td>
                <td className="px-3 py-2.5">
                  <Pill value={arma.categoria} map={CATEGORIA_PILL} />
                </td>
                <td className="px-3 py-2.5">
                  <Pill value={arma.proficiencia} map={PROFICIENCIA_PILL} />
                </td>
                <td className="px-3 py-2.5 font-mono text-xs text-foreground/80">
                  {formatDano(arma)}
                </td>
                <td className="px-3 py-2.5 font-mono text-xs text-foreground/80">
                  {formatCritico(arma.criticoMargem, arma.criticoMulti)}
                </td>
                <td className="px-3 py-2.5 text-xs text-foreground/80">
                  {arma.alcance ? ALCANCE_LABEL[arma.alcance] : '—'}
                </td>
                <td className="px-3 py-2.5">
                  <Pill value={arma.tipoDano} map={TIPO_DANO_PILL} />
                </td>
                <td className="px-3 py-2.5 text-xs text-center text-foreground/80">
                  {arma.espacos}
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex gap-1 flex-wrap">
                    {arma.agil      && <span className="text-[10px] px-1 py-0.5 rounded bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-400">Ágil</span>}
                    {arma.automatica && <span className="text-[10px] px-1 py-0.5 rounded bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400">Automática</span>}
                    {arma.acoplavel && <span className="text-[10px] px-1 py-0.5 rounded bg-teal-100 text-teal-700 dark:bg-teal-950/50 dark:text-teal-400">Acoplável</span>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
