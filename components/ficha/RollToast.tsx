'use client'

import { useEffect, useRef, useState } from 'react'
import { NoPeDaTela } from '@/components/pe-da-tela'
import type { Resultado, ResultadoFormula, ResultadoPericia } from '@/lib/dice'
import { useRoll } from './RollContext'
import Dado3D from './Dado3D'

const TEMPO_DO_TOAST_MS = 6000
const DURACAO_DA_ROLAGEM_MS = 1100
const TROCA_DE_NUMERO_MS = 60

type Rolagem = ResultadoPericia | ResultadoFormula

export function titulo(r: Rolagem): string {
  return r.tipo === 'pericia' ? r.nome : (r.rotulo ?? r.formula)
}

/** "[20, 14d, 7d]+5": os dados descartados levam "d" (só o maior vale, ou o menor com atributo 0). */
export function detalhe(r: Rolagem): string {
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
  // Com título próprio, a fórmula aparece aqui.
  const formula = r.tipo === 'formula' && r.rotulo ? `${r.formula} · ` : ''
  return `${formula}[${itens.join(', ')}]${bonus}`
}

type Critico = 'acerto' | 'falha' | null

/** 20 ou 1 natural de um teste de perícia. */
export function critico(r: Rolagem): Critico {
  if (r.tipo !== 'pericia') return null
  if (r.escolhido === 20) return 'acerto'
  if (r.escolhido === 1) return 'falha'
  return null
}

const COR_DO_TOTAL = { acerto: 'text-emerald-500', falha: 'text-red-500' } as const
const BORDA_DO_CRITICO = { acerto: 'border-emerald-500', falha: 'border-red-500' } as const
const COR_DO_DADO = { acerto: 'border-white text-emerald-600', falha: 'border-white text-red-600' } as const

/** Número só de enfeite enquanto o dado gira; o resultado já foi sorteado em lib/dice. */
function numeroDeEnfeite(r: Resultado): number {
  const teto = r.tipo === 'pericia' ? 20 : Math.max(20, r.total)
  return Math.floor(Math.random() * teto) + 1
}

/** Quando cada resultado começou a rolar. */
const inicios = new WeakMap<Resultado, number>()

/**
 * Devolve o número a mostrar enquanto o dado "rola", ou null quando já parou.
 * Quem pede menos movimento no sistema vê o resultado direto.
 */
function useRolagem(r: Resultado, animar: boolean): number | null {
  const [numero, setNumero] = useState<number | null>(() =>
    animar && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? numeroDeEnfeite(r) : null,
  )
  const rolando = numero !== null

  useEffect(() => {
    if (!rolando) return
    const troca = setInterval(() => setNumero(numeroDeEnfeite(r)), TROCA_DE_NUMERO_MS)
    // O fim conta do primeiro início: se o efeito rodar de novo, a rolagem não recomeça.
    const inicio = inicios.get(r) ?? Date.now()
    inicios.set(r, inicio)
    const fim = setTimeout(() => setNumero(null), Math.max(0, inicio + DURACAO_DA_ROLAGEM_MS - Date.now()))
    return () => {
      clearInterval(troca)
      clearTimeout(fim)
    }
  }, [r, rolando])

  return numero
}

function Hexagono({ girando }: { girando: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="60" height="44" aria-hidden="true" className={`shrink-0 text-primary ${girando ? 'animate-dado-girando' : ''}`}>
      <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" fill="currentColor" />
    </svg>
  )
}

function Cartao({ r, onFechar, animar = false }: { r: Resultado; onFechar?: () => void; animar?: boolean }) {
  const enfeite = useRolagem(r, animar)
  const rolando = enfeite !== null
  const tipoDeCritico = rolando ? null : critico(r)
  const borda = tipoDeCritico ? BORDA_DO_CRITICO[tipoDeCritico] : 'border-primary'
  const cor = rolando ? 'text-muted-foreground' : tipoDeCritico ? COR_DO_TOTAL[tipoDeCritico] : 'text-foreground'

  return (
    <div aria-busy={rolando} className={`relative flex items-center gap-3 border ${borda} bg-card py-3 pl-3 shadow-xl ${onFechar ? 'pr-9 max-sm:pr-11' : 'pr-3'}`}>
      {r.tipo === 'pericia' ? (
        // Teste de d20: o dado mostra o que valeu; os descartados seguem no texto.
        <Dado3D
          numero={r.escolhido}
          rolando={rolando}
          duracaoMs={DURACAO_DA_ROLAGEM_MS}
          className={tipoDeCritico ? COR_DO_DADO[tipoDeCritico] : 'border-primary-foreground text-primary'}
        />
      ) : (
        <Hexagono girando={rolando} />
      )}
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 break-words text-base font-bold leading-snug text-foreground">{titulo(r)}</p>
        <p className={`mt-1 break-words text-xs font-semibold text-muted-foreground ${rolando ? 'invisible' : ''}`}>{detalhe(r)}</p>
      </div>
      <p className="flex shrink-0 items-baseline gap-2">
        <span aria-hidden="true" className="text-xs text-muted-foreground">=</span>
        <span
          className={`inline-block min-w-[2ch] text-center text-3xl font-black tabular-nums leading-none ${cor} ${animar && !rolando ? 'animate-dado-parou motion-reduce:animate-none' : ''}`}
          aria-label={rolando ? 'Rolando' : `Total ${r.total}`}
        >
          {enfeite ?? r.total}
        </span>
      </p>
      {onFechar && (
        <button
          type="button"
          onClick={onFechar}
          aria-label="Fechar resultado"
          className="absolute right-1 top-1 flex h-8 w-8 max-sm:right-0 max-sm:top-0 max-sm:h-11 max-sm:w-11 items-center justify-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          ✕
        </button>
      )}
    </div>
  )
}

/** Mostra as rolagens recém-feitas por alguns segundos; ataque e dano chegam juntos. */
export function RollToast() {
  const { historico } = useRoll()
  const ultimo = historico[0]
  const vistoRef = useRef<number | null>(ultimo?.id ?? null)
  const [mostrando, setMostrando] = useState<Resultado[]>([])
  const [anunciados, setAnunciados] = useState<Resultado[]>([])

  useEffect(() => {
    if (!ultimo || ultimo.id === vistoRef.current) return
    const visto = vistoRef.current ?? 0
    vistoRef.current = ultimo.id
    // O histórico vem do mais novo para o mais antigo: inverte para ler na ordem em que rolou.
    const novos = historico.filter((r) => r.id > visto).reverse()
    setMostrando(novos)
    const fim = setTimeout(() => setMostrando([]), TEMPO_DO_TOAST_MS)
    // O leitor de tela só ouve o total, quando o dado para.
    const anuncio = setTimeout(() => setAnunciados(novos), DURACAO_DA_ROLAGEM_MS)
    return () => {
      clearTimeout(fim)
      clearTimeout(anuncio)
    }
    // Só uma rolagem nova reabre o aviso; o resto do histórico não importa aqui.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ultimo])

  return (
    <>
      {/* Sempre montada: região criada junto com o texto costuma não ser lida. */}
      <div role="status" aria-live="polite" className="sr-only">
        {anunciados.map((r) => (
          <p key={r.id}>
            {titulo(r)}: {r.total}
          </p>
        ))}
      </div>
      {mostrando.length > 0 && (
        <NoPeDaTela lugar="rolagem">
          <div className="w-full max-w-104 space-y-2">
            {mostrando.map((r) => (
              <Cartao key={r.id} r={r} animar onFechar={() => setMostrando((atual) => atual.filter((x) => x.id !== r.id))} />
            ))}
          </div>
        </NoPeDaTela>
      )}
    </>
  )
}

/** Botão de resultados, para a linha de ações da ficha. */
export function BotaoHistorico({ aberto, onAlternar, className, rotulo }: { aberto: boolean; onAlternar: () => void; className: string; rotulo?: string }) {
  const { historico } = useRoll()
  return (
    <button
      type="button"
      onClick={onAlternar}
      aria-expanded={aberto}
      aria-label={`Resultados das rolagens${historico.length ? ` (${historico.length})` : ''}`}
      title="Resultados das rolagens"
      className={`${className} ${aberto || historico.length > 0 ? 'text-primary' : ''}`}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 4h16v12H8l-4 4z" />
        <path d="M8 9h8M8 12h5" />
      </svg>
      {rotulo}
    </button>
  )
}

/** Painel com todas as rolagens da sessão; fica no canto inferior direito, cresce para cima e cobre o aviso da rolagem, que ele já mostra. */
export function PainelHistorico({ aberto, onFechar, podeLimpar = true, aviso }: { aberto: boolean; onFechar: () => void; podeLimpar?: boolean; aviso?: string }) {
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
      className="fixed bottom-[calc(4rem+var(--pe))] right-2 z-[51] flex max-h-[min(75vh,calc(100dvh-8rem-var(--pe)))] w-[min(22rem,calc(100vw-1rem))] flex-col border border-border bg-card shadow-2xl print:hidden xl:bottom-4"
    >
      <header className="flex items-center justify-between border-b border-border px-3 py-2">
        <h2 className="text-sm font-bold text-foreground">Resultados</h2>
        <button
          type="button"
          onClick={onFechar}
          aria-label="Fechar resultados"
          className="toque flex h-8 w-8 items-center justify-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
      {aviso && <p className="border-t border-border px-3 py-2 text-xs text-muted-foreground">{aviso}</p>}
      {podeLimpar && historico.length > 0 && (
        <footer className="border-t border-border px-3 py-2">
          <button type="button" onClick={limpar} className="min-h-8 text-xs text-muted-foreground hover:text-foreground">
            Limpar histórico
          </button>
        </footer>
      )}
    </section>
  )
}
