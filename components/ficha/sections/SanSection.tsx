'use client'

import { useFicha } from '../FichaContext'

export default function SanSection() {
  const { ficha, update } = useFicha()
  const { sanMax, sanPerdida, transtornos } = ficha

  function toggle(i: number) {
    // i = 1-based index. Clicking box toggles sanPerdida
    const newPerdida = i <= sanPerdida ? i - 1 : i
    update({ sanPerdida: Math.max(0, Math.min(newPerdida, sanMax)) })
  }

  return (
    <section className="rounded border border-zinc-800 bg-zinc-900/50 p-4">
      <h2 className="mb-1 text-xs font-semibold uppercase tracking-wider text-zinc-500">
        Sanidade — {sanMax - sanPerdida} / {sanMax}
      </h2>

      <div className="mb-4 flex flex-wrap gap-1.5">
        {Array.from({ length: sanMax }, (_, i) => {
          const idx = i + 1
          const lost = idx <= sanPerdida
          return (
            <button
              key={idx}
              onClick={() => toggle(idx)}
              title={`SAN ${idx}`}
              className={`h-6 w-6 rounded border transition-colors ${
                lost
                  ? 'border-red-800 bg-red-900'
                  : 'border-zinc-600 bg-zinc-800 hover:border-zinc-400'
              }`}
            />
          )
        })}
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-xs text-zinc-500">Transtornos</span>
        <textarea
          value={transtornos ?? ''}
          onChange={(e) => update({ transtornos: e.target.value || null })}
          rows={4}
          placeholder="Liste os transtornos do personagem…"
          className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-zinc-500"
        />
      </label>
    </section>
  )
}
