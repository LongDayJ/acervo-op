'use client'

import { useState } from 'react'
import { usaDeterminacao, valorDoRecurso } from '@/lib/ficha-rules'
import { useFicha } from './FichaContext'
import { BarraDoRecurso, COR_DO_RECURSO, nomeDoRecurso, type Recurso } from './sections/StatsSection'

/** Vida, Determinação (ou Esforço e Sanidade) no topo da ficha no celular, em todas as abas. Tocar abre a barra completa. */
export default function FaixaDeRecursos() {
  const { ficha, podeEditar } = useFicha()
  const [aberto, setAberto] = useState<Recurso | null>(null)
  const recursos: Recurso[] = usaDeterminacao(ficha) ? ['pv', 'pe'] : ['pv', 'pe', 'san']

  return (
    <div className="px-2 pb-1.5">
      <div className="flex gap-2 max-[359px]:gap-1">
        {recursos.map((r) => {
          const atual = valorDoRecurso(ficha, r)
          const max = { pv: ficha.pvMax, pe: ficha.peMax, san: ficha.sanMax }[r]
          const nome = nomeDoRecurso(ficha, r)
          return (
            <button
              key={r}
              type="button"
              disabled={!podeEditar}
              onClick={() => setAberto((a) => (a === r ? null : r))}
              aria-expanded={aberto === r}
              aria-label={`${nome}: ${atual} de ${max}`}
              className={`min-h-11 min-w-0 flex-1 rounded px-1.5 pt-1 max-[359px]:px-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${aberto === r ? 'bg-accent' : ''}`}
            >
              <span className="flex items-baseline justify-between gap-1">
                <span className="truncate text-xs font-semibold text-muted-foreground max-[359px]:text-[11px]">{nome}</span>
                <span className="shrink-0 text-base font-bold leading-6 tabular-nums text-foreground">
                  {atual}
                  <span className="text-xs font-medium text-muted-foreground">/{max}</span>
                </span>
              </span>
              <span className="mt-0.5 block h-1.5 overflow-hidden rounded-full bg-muted">
                <span className={`block h-full transition-[width] motion-reduce:transition-none ${COR_DO_RECURSO[r]}`} style={{ width: `${max > 0 ? Math.min(100, Math.max(0, (atual / max) * 100)) : 0}%` }} />
              </span>
            </button>
          )
        })}
      </div>
      {aberto && recursos.includes(aberto) && (
        <div className="px-1 pb-1 pt-2">
          <BarraDoRecurso key={aberto} recurso={aberto} />
        </div>
      )}
    </div>
  )
}
