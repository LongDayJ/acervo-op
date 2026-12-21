'use client'

import { useEffect, useRef, useState } from 'react'
import type { Resultado } from '@/lib/dice'
import { useRoll } from './RollContext'

const TEMPO_DO_TOAST_MS = 6000

function titulo(r: Resultado): string {
  return r.tipo === 'pericia' ? r.nome : r.formula
}

/** "[20, 14d, 7d]+5": os dados descartados levam "d" (só o maior vale, ou o menor com atributo 0). */
function detalhe(r: Resultado): string {
  let itens: string[]
  if (r.tipo === 'formula') {
    // Rolagem montada por botões: o resultado diz quais dados contaram.
    const mantidos = r.mantidos
    itens = r.dados.map((d, i) => (mantidos && !mantidos[i] ? `${d}d` : String(d)))
  } else {
    let achou = false
    itens = r.dados.map((d) => {
      if (!achou && d === r.escolhido) {
        achou = true
        return String(d)
      }
      return `${d}d`
    })
  }
  const bonus = r.bonus ? `${r.bonus > 0 ? '+' : '−'}${Math.abs(r.bonus)}` : ''
  return `[${itens.join(', ')}]${bonus}`
}

/** Verde no 20 natural e vermelho no 1 natural de um teste de perícia. */
function corDoTotal(r: Resultado): string {
  if (r.tipo !== 'pericia') return 'text-foreground'
  if (r.escolhido === 20) return 'text-emerald-500'
  if (r.escolhido === 1) return 'text-red-500'
  return 'text-foreground'
}

function Hexagono() {
  return (
    <svg viewBox="0 0 24 24" width="44" height="44" aria-hidden="true" className="shrink-0 text-primary">
      <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" fill="currentColor" />
    </svg>
  )
}

function Cartao({ r, onFechar }: { r: Resultado; onFechar?: () => void }) {
  return (
    <div className={`relative flex items-center gap-3 border border-primary bg-card py-3 pl-3 shadow-xl ${onFechar ? 'pr-9' : 'pr-3'}`}>
      <Hexagono />
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 break-words text-base font-bold leading-snug text-foreground">{titulo(r)}</p>
        <p className="mt-1 break-words text-xs font-semibold text-muted-foreground">{detalhe(r)}</p>
      </div>
      <p className="flex shrink-0 items-baseline gap-2">
        <span aria-hidden="true" className="text-xs text-muted-foreground">=</span>
        <span className={`text-3xl font-black leading-none ${corDoTotal(r)}`} aria-label={`Total ${r.total}`}>
          {r.total}
        </span>
      </p>
      {onFechar && (
        <button
          type="button"
          onClick={onFechar}
          aria-label="Fechar resultado"
          className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          ✕
        </button>
      )}
    </div>
  )
}

/** Mostra a rolagem mais recente por alguns segundos, no canto da tela. */
export function RollToast() {
  const { historico } = useRoll()
  const ultimo = historico[0]
  const vistoRef = useRef<number | null>(ultimo?.id ?? null)
  const [mostrando, setMostrando] = useState<Resultado | null>(null)

  useEffect(() => {
    if (!ultimo || ultimo.id === vistoRef.current) return
    vistoRef.current = ultimo.id
    setMostrando(ultimo)
    const t = setTimeout(() => setMostrando(null), TEMPO_DO_TOAST_MS)
    return () => clearTimeout(t)
  }, [ultimo])

  if (!mostrando) return null
  return (
    <div role="status" aria-live="polite" className="fixed bottom-4 left-1/2 z-50 w-[min(26rem,calc(100vw-2rem))] -translate-x-1/2 print:hidden">
      <Cartao key={mostrando.id} r={mostrando} onFechar={() => setMostrando(null)} />
    </div>
  )
}

/** Botão de resultados, para a linha de ações da ficha. */
export function BotaoHistorico({ aberto, onAlternar, className }: { aberto: boolean; onAlternar: () => void; className: string }) {
  const { historico } = useRoll()
  return (
    <button
      type="button"
      onClick={onAlternar}
      aria-expanded={aberto}
      aria-label={`Resultados das rolagens${historico.length ? ` (${historico.length})` : ''}`}
      title="Resultados das rolagens"
      className={`relative ${className} ${aberto ? 'text-primary' : ''}`}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 4h16v12H8l-4 4z" />
        <path d="M8 9h8M8 12h5" />
      </svg>
      {historico.length > 0 && (
        <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground">
          {historico.length}
        </span>
      )}
    </button>
  )
}

/** Painel com todas as rolagens da sessão; fica no canto inferior direito e cresce para cima. */
export function PainelHistorico({ aberto, onFechar }: { aberto: boolean; onFechar: () => void }) {
  const { historico, limpar } = useRoll()
  const listaRef = useRef<HTMLDivElement>(null)

  // Como num chat: a lista termina embaixo (a mais recente por último) e já abre rolada até o fim.
  useEffect(() => {
    const el = listaRef.current
    if (aberto && el) el.scrollTop = el.scrollHeight
  }, [aberto, historico.length])

  if (!aberto) return null
  const cronologico = [...historico].reverse()

  return (
    <section
      aria-label="Resultados"
      className="fixed bottom-16 right-2 z-40 flex max-h-[75vh] w-[min(22rem,calc(100vw-1rem))] flex-col border border-border bg-card shadow-2xl print:hidden xl:bottom-4"
    >
      <header className="flex items-center justify-between border-b border-border px-3 py-2">
        <h2 className="text-sm font-bold text-foreground">Resultados</h2>
        <button
          type="button"
          onClick={onFechar}
          aria-label="Fechar resultados"
          className="flex h-8 w-8 items-center justify-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          ✕
        </button>
      </header>
      <div ref={listaRef} className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className="mt-auto space-y-3 p-3">
          {cronologico.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma rolagem ainda.</p>}
          {cronologico.map((r) => (
            <div key={r.id}>
              <Cartao r={r} />
              <p className="mt-0.5 text-right text-xs text-muted-foreground">{r.hora}</p>
            </div>
          ))}
        </div>
      </div>
      {historico.length > 0 && (
        <footer className="border-t border-border px-3 py-2">
          <button type="button" onClick={limpar} className="text-xs text-muted-foreground hover:text-foreground">
            Limpar histórico
          </button>
        </footer>
      )}
    </section>
  )
}
