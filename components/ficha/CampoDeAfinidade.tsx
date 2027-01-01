'use client'

/** Elemento com que o personagem tem afinidade: dispensa componentes e libera formas de ritual. */

import { useId } from 'react'
import { ELEMENTOS_DE_COMPONENTE } from '@/lib/componentes'
import { useFicha } from './FichaContext'
import { useModoJogo } from './JogoContext'

export default function CampoDeAfinidade() {
  const { ficha, update, podeEditar } = useFicha()
  const { jogo } = useModoJogo()
  const ajuda = useId()
  const atual = ficha.afinidade ?? ''
  const fora = atual !== '' && !(ELEMENTOS_DE_COMPONENTE as readonly string[]).includes(atual)

  return (
    <div className="rounded border border-border bg-muted/20 px-3 py-2">
      <label className="flex items-center justify-between gap-3 text-[11px] font-extrabold uppercase tracking-wider text-foreground dark:text-slate-100">
        Afinidade
        <select
          value={atual}
          disabled={jogo || !podeEditar}
          onChange={(e) => update({ afinidade: e.target.value || null })}
          aria-describedby={ajuda}
          className="min-h-9 min-w-0 rounded border border-border bg-background px-2 text-sm font-semibold normal-case tracking-normal text-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-100"
        >
          <option value="">Nenhuma</option>
          {fora && <option value={atual}>{atual}</option>}
          {ELEMENTOS_DE_COMPONENTE.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </select>
      </label>
      <p id={ajuda} className="mt-1 text-xs text-muted-foreground">
        {atual ? `Rituais de ${atual} não pedem componentes.` : 'O elemento é escolhido em NEX 50%; a afinidade vem no poder paranormal seguinte.'}
      </p>
    </div>
  )
}
