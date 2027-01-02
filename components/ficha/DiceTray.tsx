'use client'

import { useRef, useState } from 'react'
import { NoPeDaTela } from '@/components/pe-da-tela'
import { LADOS_DOS_BOTOES, MAX_DADOS_NO_MONTE, type GrupoDeDados, type ModoMonte } from '@/lib/dice'
import IconeD20 from './IconeD20'
import IconeDado from './IconeDado'
import { useRoll } from './RollContext'

/** Dois cliques no mesmo dado mais juntos que isto são um toque só, repetido pelo aparelho: a mão não é tão rápida. */
const INTERVALO_MINIMO_MS = 100

/** Monta a rolagem com botões de dados. O resultado aparece em toast e o histórico fica no botão de resultados. */
function Conteudo({ comTitulo, emColuna = false }: { comTitulo: boolean; emColuna?: boolean }) {
  const { rolarMonte } = useRoll()
  // Monte montado pelos botões, na ordem em que os dados foram clicados.
  const [monte, setMonte] = useState<number[]>([])
  const [bonus, setBonus] = useState('0')
  const [perguntando, setPerguntando] = useState(false)
  const ultimoToque = useRef({ lados: 0, quando: 0 })

  const grupos: GrupoDeDados[] = LADOS_DOS_BOTOES.map((lados) => ({ lados, quantidade: monte.filter((l) => l === lados).length })).filter(
    (g) => g.quantidade > 0,
  )
  const bonusNumero = Math.max(-9999, Math.min(9999, Math.trunc(Number(bonus)) || 0))

  function adicionarDado(lados: number, quando: number) {
    const repetido = ultimoToque.current.lados === lados && quando - ultimoToque.current.quando < INTERVALO_MINIMO_MS
    if (repetido) return
    ultimoToque.current = { lados, quando }
    setPerguntando(false)
    setMonte((m) => (m.length >= MAX_DADOS_NO_MONTE ? m : [...m, lados]))
  }

  function rolar() {
    if (monte.length === 0) return
    // "Pegar o maior" só vale para dados do mesmo tipo (dados diferentes sempre se somam).
    // Sem nenhum tipo repetido não há o que escolher: rola somando.
    if (grupos.every((g) => g.quantidade === 1)) rolarMonte(grupos, bonusNumero, 'somar')
    else setPerguntando(true)
  }

  function escolher(modo: ModoMonte) {
    rolarMonte(grupos, bonusNumero, modo)
    setPerguntando(false)
  }

  return (
    <div>
      {comTitulo && <h2 className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">Rolar dados</h2>}
      <div className="space-y-2" role="group" aria-label="Montar rolagem">
        {/* No painel em coluna é uma linha só: os dados se espalham e encolhem se faltar espaço. */}
        <div className={`flex items-center gap-1 ${emColuna ? 'justify-between max-sm:flex-wrap' : 'flex-wrap'}`}>
          {LADOS_DOS_BOTOES.map((lados) => {
            const qtd = monte.filter((l) => l === lados).length
            return (
              <button
                key={lados}
                type="button"
                onClick={(e) => adicionarDado(lados, e.timeStamp)}
                title={`Adicionar d${lados}`}
                aria-label={`Adicionar d${lados}${qtd ? ` (já tem ${qtd})` : ''}`}
                className={`relative flex touch-manipulation select-none ${emColuna ? 'aspect-square min-w-0 max-w-14 flex-1 p-0.5 max-sm:min-w-11' : 'h-12 w-12'} items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  qtd ? 'bg-primary/15 text-primary-forte' : 'text-foreground hover:bg-accent hover:text-primary'
                }`}
              >
                <IconeDado lados={lados} size={emColuna ? '100%' : 42} />
                {qtd > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground">
                    {qtd}
                  </span>
                )}
              </button>
            )
          })}
          <div className={`flex shrink-0 items-center ${emColuna ? 'gap-1' : 'ml-auto gap-2'}`}>
            <button
              type="button"
              onClick={() => {
                setMonte([])
                setPerguntando(false)
              }}
              disabled={monte.length === 0}
              title="Limpar os dados escolhidos"
              aria-label="Limpar os dados escolhidos"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-border text-foreground hover:bg-accent disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={rolar}
              disabled={monte.length === 0 || perguntando}
              className={`${emColuna ? 'px-3' : 'px-5'} h-9 rounded bg-primary text-xs font-bold uppercase tracking-wider text-primary-foreground hover:opacity-90 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
            >
              Rolar
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <p className="min-h-6 min-w-0 flex-1 truncate text-sm text-foreground" aria-live="polite">
            {grupos.length ? grupos.map((g) => `${g.quantidade}d${g.lados}`).join(' + ') : <span className="text-muted-foreground">Toque nos dados para montar a rolagem</span>}
          </p>
          <label className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
            Bônus
            <input
              type="number"
              value={bonus}
              onChange={(e) => setBonus(e.target.value)}
              aria-label="Bônus da rolagem"
              className="w-14 border-0 border-b border-muted-foreground/60 bg-transparent py-0.5 text-center text-sm text-foreground focus:border-primary focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            />
          </label>
        </div>

        {perguntando && (
          <div role="group" aria-label="Como combinar os dados" className="space-y-2 rounded border border-primary/60 bg-primary/10 p-2">
            <div>
              <p className="text-sm font-semibold text-foreground">Somar os dados ou pegar o maior?</p>
              <p className="text-xs text-muted-foreground">O maior vale para dados iguais; dados diferentes sempre somam.</p>
            </div>
            <div className="flex gap-2">
              <button type="button" autoFocus onClick={() => escolher('somar')} className="min-h-10 flex-1 rounded bg-primary px-3 text-sm font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                Somar
              </button>
              <button type="button" onClick={() => escolher('maior')} className="min-h-10 flex-1 rounded bg-primary px-3 text-sm font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                Pegar o maior
              </button>
              <button type="button" onClick={() => setPerguntando(false)} className="min-h-10 rounded border border-border px-3 text-sm text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/** Versão em painel (coluna direita, telas largas). */
export function DicePanel() {
  return (
    <section aria-label="Dados">
      <Conteudo comTitulo={false} emColuna />
    </section>
  )
}

/** Bandeja flutuante para telas abaixo de 1280 px, onde o painel fixo não aparece. */
export default function DiceTray() {
  const { historico } = useRoll()
  const [aberto, setAberto] = useState(false)
  const ultimo = historico[0]

  return (
    <NoPeDaTela lugar="dados">
      <div className="xl:hidden">
        {aberto && (
          <div className="mb-2 w-72 rounded-lg border border-border bg-background/95 p-3 shadow-xl backdrop-blur">
            <Conteudo comTitulo={false} />
          </div>
        )}
        <button
          type="button"
          onClick={() => setAberto((v) => !v)}
          aria-expanded={aberto}
          className="ml-auto flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm font-medium text-foreground shadow-lg hover:bg-accent"
        >
          <IconeD20 size={24} />
          Dados
          {ultimo && <span className="rounded bg-muted px-1.5 text-xs">{ultimo.total}</span>}
        </button>
      </div>
    </NoPeDaTela>
  )
}
