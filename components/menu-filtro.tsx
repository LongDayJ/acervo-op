'use client'

import { useEffect, useRef, useState } from 'react'
import { CirclePlus } from 'lucide-react'
import { cn } from '@/lib/utils'

export const chip = (ativo: boolean) =>
  cn(
    'h-8 rounded border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring max-xl:h-10',
    ativo ? 'border-primary bg-primary/15 text-primary-forte' : 'border-border bg-background text-muted-foreground hover:text-foreground',
  )

interface MenuFiltroProps {
  rotulo: string
  total: number
  /** Barra solta: botão tracejado que mostra o que foi escolhido, com o painel embaixo dele. */
  escolhidos?: string[]
  children: React.ReactNode
}

/** Menu suspenso de filtro. O pai precisa ser `relative`: no celular (e sem `escolhidos`) o painel se ancora nele. */
export function MenuFiltro({ rotulo, total, escolhidos, children }: MenuFiltroProps) {
  const solto = escolhidos !== undefined
  const [aberto, setAberto] = useState(false)
  const caixa = useRef<HTMLDivElement>(null)
  const botao = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!aberto) return
    const fora = (e: PointerEvent) => { if (!caixa.current?.contains(e.target as Node)) setAberto(false) }
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setAberto(false)
      botao.current?.focus()
    }
    document.addEventListener('pointerdown', fora)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', fora)
      document.removeEventListener('keydown', esc)
    }
  }, [aberto])

  return (
    <div ref={caixa} className={cn(solto && 'sm:relative')}>
      <button
        ref={botao}
        type="button"
        onClick={() => setAberto((v) => !v)}
        aria-expanded={aberto}
        className={cn(chip(total > 0), 'flex h-10 items-center gap-1.5 xl:h-9', solto && 'border-dashed')}
      >
        {solto && <CirclePlus aria-hidden="true" className="h-3.5 w-3.5" />}
        {rotulo}
        {solto ? (
          total > 0 && <span className="rounded bg-primary/20 px-1.5 py-0.5">{total > 2 ? `${total} marcados` : escolhidos.join(', ')}</span>
        ) : (
          <>
            {total > 0 && <span className="rounded bg-primary/20 px-1.5">{total}</span>}
            <span aria-hidden="true">▾</span>
          </>
        )}
      </button>
      {aberto && (
        <div role="group" aria-label={rotulo} className={cn('absolute left-0 right-0 top-full z-30 mt-1 max-h-96 overflow-y-auto space-y-3 rounded-lg border border-border bg-card p-3 shadow-lg sm:w-80', solto ? 'sm:right-auto' : 'sm:left-auto')}>
          {children}
        </div>
      )}
    </div>
  )
}
