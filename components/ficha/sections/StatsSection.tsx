'use client'

import { useFicha } from '../FichaContext'
import type { FichaPersonagem } from '@/lib/types'

type NumField = keyof FichaPersonagem

function NumInput({ label, field, min }: { label: string; field: NumField; min?: number }) {
  const { ficha, update } = useFicha()
  const value = ficha[field] as number | null

  return (
    <label className="flex flex-col items-center gap-1">
      <span className="text-xs text-zinc-500">{label}</span>
      <input
        type="number"
        min={min ?? 0}
        value={value ?? ''}
        onChange={(e) =>
          update({ [field]: e.target.value ? Number(e.target.value) : null } as Partial<FichaPersonagem>)
        }
        className="w-16 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-center text-sm focus:outline-none focus:ring-1 focus:ring-zinc-500"
      />
    </label>
  )
}

function TextInput({ label, field }: { label: string; field: NumField }) {
  const { ficha, update } = useFicha()
  const value = ficha[field] as string | null

  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs text-zinc-500">{label}</span>
      <input
        type="text"
        value={value ?? ''}
        onChange={(e) => update({ [field]: e.target.value || null } as Partial<FichaPersonagem>)}
        className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-zinc-500"
      />
    </label>
  )
}

export default function StatsSection() {
  const { ficha, update } = useFicha()

  return (
    <div className="space-y-4">
      {/* Atributos */}
      <section className="rounded border border-zinc-800 bg-zinc-900/50 p-4">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">Atributos</h2>
        <div className="flex flex-wrap gap-4">
          <NumInput label="AGI" field="agi" />
          <NumInput label="FOR" field="forAttr" />
          <NumInput label="INT" field="intAttr" />
          <NumInput label="PRE" field="pre" />
          <NumInput label="VIG" field="vig" />
        </div>
      </section>

      {/* PV / PE / SAN */}
      <section className="rounded border border-zinc-800 bg-zinc-900/50 p-4">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">Pontos</h2>
        <div className="grid grid-cols-3 gap-6">
          <div>
            <p className="mb-2 text-center text-sm font-medium text-red-400">PV</p>
            <div className="flex items-center justify-center gap-2">
              <NumInput label="Atual" field="pvAtual" />
              <span className="mt-4 text-zinc-600">/</span>
              <NumInput label="Máx" field="pvMax" />
            </div>
          </div>
          <div>
            <p className="mb-2 text-center text-sm font-medium text-blue-400">PE</p>
            <div className="flex items-center justify-center gap-2">
              <NumInput label="Atual" field="peAtual" />
              <span className="mt-4 text-zinc-600">/</span>
              <NumInput label="Máx" field="peMax" />
            </div>
          </div>
          <div>
            <p className="mb-2 text-center text-sm font-medium text-purple-400">SAN</p>
            <div className="flex items-center justify-center gap-2">
              <NumInput label="Perdida" field="sanPerdida" />
              <span className="mt-4 text-zinc-600">/</span>
              <NumInput label="Máx" field="sanMax" />
            </div>
          </div>
        </div>
      </section>

      {/* Defesas */}
      <section className="rounded border border-zinc-800 bg-zinc-900/50 p-4">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">Defesas</h2>
        <div className="flex flex-wrap gap-4">
          <NumInput label="Defesa" field="defesa" />
          <NumInput label="Fortitude" field="fortitude" />
          <NumInput label="Reflexos" field="reflexos" />
          <NumInput label="Vontade" field="vontade" />
          <NumInput label="Iniciativa" field="iniciativa" />
          <label className="flex flex-col gap-1">
            <span className="text-xs text-zinc-500">Deslocamento</span>
            <input
              type="text"
              value={ficha.deslocamento}
              onChange={(e) => update({ deslocamento: e.target.value })}
              className="w-20 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-center text-sm focus:outline-none focus:ring-1 focus:ring-zinc-500"
            />
          </label>
        </div>
      </section>

      {/* Resistências / Notas */}
      <section className="rounded border border-zinc-800 bg-zinc-900/50 p-4">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">Notas & Background</h2>
        <div className="space-y-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs text-zinc-500">Resistências</span>
            <input
              type="text"
              value={ficha.resistencias ?? ''}
              onChange={(e) => update({ resistencias: e.target.value || null })}
              className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-zinc-500"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-zinc-500">Notas</span>
            <textarea
              value={ficha.notas ?? ''}
              onChange={(e) => update({ notas: e.target.value || null })}
              rows={3}
              className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-zinc-500"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-zinc-500">Background</span>
            <textarea
              value={ficha.background ?? ''}
              onChange={(e) => update({ background: e.target.value || null })}
              rows={4}
              className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-zinc-500"
            />
          </label>
        </div>
      </section>
    </div>
  )
}
