'use client'

import { Shield } from 'lucide-react'
import { PiHandPalm, PiSneakerMove } from '@/components/desenhos-comuns'
import { useModoJogo } from '../JogoContext'
import { useEdicao } from '../EdicaoContext'
import SimboloAtributos from '../SimboloAtributos'
import CampoTexto from '../CampoTexto'
import { useEffect, useRef, useState, type ElementType } from 'react'
import {
  ATRIBUTO_NOME,
  calcularDefesa,
  defesaAtual,
  penalidadeDeDefesa,
  deslocamentoAtual,
  estadoDaFicha,
  PATENTES,
  indiceDaPatente,
  lerValorDigitado,
  patenteDaFicha,
  usaDeterminacao,
  limitar,
  limiteDeGasto,
  sanidadeDeTranscender,
  sugerirRecursos,
  ehSobrevivente,
  semTreinamento,
  nivelDaFicha,
  valorBloqueio,
  valorDoRecurso,
  valorEsquiva,
  type Atributo,
} from '@/lib/ficha-rules'
import type { FichaPersonagem } from '@/lib/types'
import { useFicha } from '../FichaContext'
import { useDesfazer } from '../DesfazerContext'
import { useRoll } from '../RollContext'
import JanelaDeNivel from '../JanelaDeNivel'
import { btnGhost, btnPrimary } from '@/components/ui-classes'
import { bonusParaConferir } from '@/lib/bonus-de-recursos'
import { proximaSubida } from '@/lib/subir-de-nivel'
import { useCondicoes } from '../CondicoesContext'
import { deslocamentoComCondicao } from '@/lib/condicoes-efeitos'

const CAMPO_ATRIBUTO: Record<Atributo, 'agi' | 'forAttr' | 'intAttr' | 'pre' | 'vig'> = {
  agi: 'agi',
  for: 'forAttr',
  int: 'intAttr',
  pre: 'pre',
  vig: 'vig',
}

const painel = 'py-1'
// ——— Símbolo dos atributos ———

const NOME_COMPLETO: Record<Atributo, string> = {
  agi: 'Agilidade',
  for: 'Força',
  int: 'Intelecto',
  pre: 'Presença',
  vig: 'Vigor',
}

interface HexagonoProps {
  atributo: Atributo
  valor: number
  /** Modo de jogo: o número não pode ser editado. */
  travado: boolean
  onValor: (novo: number) => void
  onRolar: () => void
}

/**
 * Um círculo de atributo. Normalmente, clicar rola o teste. Com o lápis ligado, o clique edita o número
 * (o círculo ganha um contorno) e rolar fica desligado até o lápis ser desligado de novo.
 */
function HexagonoAtributo({ atributo: a, valor, travado, onValor, onRolar }: HexagonoProps) {
  const { editando } = useEdicao()
  const edita = editando && !travado

  return (
    <>
      <button
        type="button"
        onClick={onRolar}
        disabled={edita}
        title={edita ? 'Desligue o lápis para rolar' : `Rolar teste de ${ATRIBUTO_NOME[a]}`}
        aria-label={`Rolar teste de ${NOME_COMPLETO[a]}`}
        className={`absolute inset-0 select-none rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          edita ? 'pointer-events-none ring-2 ring-primary/70' : 'hover:bg-primary/15'
        }`}
      />
      <CampoComRascunho
        valor={valor}
        ler={lerInteiro(0, 99)}
        onMudar={onValor}
        readOnly={!edita}
        tabIndex={edita ? 0 : -1}
        rotulo={`Valor de ${ATRIBUTO_NOME[a]}`}
        className={`relative z-10 w-3/4 bg-transparent p-0 text-center text-[clamp(1.2rem,5vw,1.9rem)]! font-bold leading-none text-foreground focus:outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring dark:text-white [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${
          edita ? 'rounded max-sm:h-11 bg-primary/20 ring-1 ring-primary' : 'pointer-events-none select-none'
        }`}
      />
    </>
  )
}

export function AtributosCard() {
  const { ficha, update } = useFicha()
  const { jogo } = useModoJogo()
  const { rolarPericia } = useRoll()
  const { efeitos } = useCondicoes()

  return (
    <section className={painel} aria-label="Atributos">
      <SimboloAtributos
        largura="max-w-[22rem]"
        hexagono={(a) => {
          const campo = CAMPO_ATRIBUTO[a]
          const valor = ficha[campo]
          return (
            <HexagonoAtributo
              atributo={a}
              valor={valor}
              travado={jogo}
              onRolar={() => {
                const condicao = efeitos.dados({ atributo: a })
                const aviso = condicao.valor ? ` −${condicao.valor}d20 ${condicao.causa}` : ''
                rolarPericia(`Teste de ${ATRIBUTO_NOME[a]}${aviso}`, valor, 0, condicao.valor)
              }}
              onValor={(novo) =>
                update({
                  [campo]: novo,
                  // A Defesa total depende de AGI: grava junto para a API ficar coerente.
                  ...(a === 'agi' ? { defesa: calcularDefesa({ agi: novo, defesaEquip: ficha.defesaEquip, defesaOutros: ficha.defesaOutros }) } : {}),
                } as Partial<FichaPersonagem>)
              }
            />
          )
        }}
      />
    </section>
  )
}

// ——— Nível, NEX e recursos ———

function Caixa({ rotulo, children }: { rotulo?: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-1">
      <div className="flex h-9 max-sm:h-11 w-full min-w-0 items-center justify-center border border-muted-foreground/60 px-1.5 text-sm font-semibold">{children}</div>
      {rotulo && <span className="text-center text-xs font-semibold uppercase leading-tight tracking-wider text-foreground dark:text-slate-100">{rotulo}</span>}
    </div>
  )
}

interface CampoComRascunhoProps {
  valor: number
  /** Lê o texto digitado; nulo = não muda nada. */
  ler: (texto: string) => number | null
  onMudar: (v: number) => void
  readOnly?: boolean
  rotulo: string
  dica?: string
  className: string
  tabIndex?: number
}

/** Só vale no Enter ou ao sair do campo: digitar "45" não pode passar pelo 4. Esc cancela. */
export function CampoComRascunho({ valor, ler, onMudar, readOnly, rotulo, dica, className, tabIndex }: CampoComRascunhoProps) {
  // Nulo enquanto nada foi digitado: sair do campo sem mexer não desfaz o que o mestre mudou.
  const [rascunho, setRascunho] = useState<string | null>(null)
  const cancelado = useRef(false)

  function confirmar() {
    const novo = rascunho === null || cancelado.current ? null : ler(rascunho)
    cancelado.current = false
    setRascunho(null)
    if (novo !== null && novo !== valor) onMudar(novo)
  }

  return (
    <input
      type="text"
      inputMode="numeric"
      enterKeyHint="done"
      autoComplete="off"
      maxLength={6}
      value={rascunho ?? valor}
      readOnly={readOnly}
      onChange={(e) => setRascunho(e.target.value)}
      onFocus={(e) => e.target.select()}
      onClick={(e) => {
        if (rascunho === null) e.currentTarget.select()
      }}
      onBlur={confirmar}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' && e.key !== 'Escape') return
        cancelado.current = e.key === 'Escape'
        e.currentTarget.blur()
      }}
      aria-label={rotulo}
      title={dica}
      tabIndex={tabIndex}
      className={className}
    />
  )
}

/** Inteiro sem sinal dentro dos limites; vazio ou texto não muda nada. */
export const lerInteiro = (min: number, max: number) => (texto: string): number | null =>
  /^\s*\d+\s*$/.test(texto) ? limitar(Number(texto), min, max) : null

const lerMaximo = (texto: string): number | null => (/^\s*\d{1,4}\s*$/.test(texto) ? Number(texto) : null)

interface BarraProps {
  rotulo: string
  /** Classe da cor sólida do preenchimento da barra. */
  cor: { fundo: string }
  atual: number
  max: number
  /** Verbos de tirar e de devolver uma quantidade. */
  acoes: readonly [string, string]
  /** `emSequencia`: veio das setas, e toques seguidos contam como uma mudança só. */
  onAtual: (v: number, emSequencia?: boolean) => void
  onMax: (v: number) => void
  /** Modo de jogo: o máximo não muda, só o valor atual. */
  travarMax?: boolean
  /** Barra de Vida a 0 PV: troca as setas por "Curar" e pelas marcas de turnos morrendo. */
  marcasMorrendo?: React.ReactNode
}

function Barra({ rotulo, cor, atual, max, acoes, onAtual, onMax, travarMax, marcasMorrendo }: BarraProps) {
  const { podeEditar } = useFicha()
  const [quantidade, setQuantidade] = useState<string | null>(null)
  const botaoDeQuantidade = useRef<HTMLButtonElement>(null)
  const pct = max > 0 ? limitar((atual / max) * 100, 0, 100) : 0
  const passo = (n: number) => onAtual(limitar(atual + n, 0, max), true)

  function fecharQuantidade() {
    setQuantidade(null)
    botaoDeQuantidade.current?.focus()
  }

  function aplicar(sinal: 1 | -1) {
    const n = Number(quantidade)
    if (!n) return
    onAtual(limitar(atual + sinal * n, 0, max))
    fecharQuantidade()
  }

  const botaoDeAplicar = 'min-h-9 flex-1 rounded border px-2 text-xs font-bold uppercase tracking-wider text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 dark:text-slate-100'
  const btn = 'relative z-10 flex w-9 shrink-0 items-center justify-center text-xl text-white hover:bg-black/20'

  return (
    <div>
      <div className="relative mb-1 text-center">
        <span className="text-xs font-bold uppercase tracking-wider text-foreground dark:text-slate-100">{rotulo}</span>
        {podeEditar && (
          // Sobe pelo espaço entre as barras: alvo de 32px sem aumentar a linha.
          <button
            ref={botaoDeQuantidade}
            type="button"
            onClick={() => setQuantidade((q) => (q === null ? '' : null))}
            aria-expanded={quantidade !== null}
            aria-label={`${rotulo}: ${acoes[0]} ou ${acoes[1]} uma quantidade`}
            title={`${acoes[0]} ou ${acoes[1]} uma quantidade`}
            className="absolute bottom-0 right-0 flex h-8 items-end rounded px-1 max-sm:min-w-11 max-sm:justify-end text-xs font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            ± {acoes[0]}
          </button>
        )}
      </div>
      {/* Números e setas são brancos: no tema claro o trilho também é escuro, senão somem com o recurso baixo. */}
      <div className="relative flex h-9 max-sm:h-11 overflow-hidden border border-border bg-slate-700 dark:bg-muted">
        {/* Preenchimento sólido, como na ficha de referência */}
        <div className={`absolute inset-y-0 left-0 transition-[width] ${cor.fundo}`} style={{ width: `${pct}%` }} />
        {marcasMorrendo ? (
          <button
            type="button"
            onClick={() => onAtual(limitar(1, 0, max))}
            className="relative z-10 flex shrink-0 items-center gap-1 px-3 text-xs font-bold uppercase tracking-wider text-emerald-400 hover:bg-black/20"
            aria-label="Curar: voltar a 1 PV"
            title="Curar: voltar a 1 PV (acorda, mas continua morrendo até ser estabilizado)"
          >
            <span aria-hidden="true" className="text-base leading-none">+</span> Curar
          </button>
        ) : (
          <>
            <button type="button" onClick={() => passo(-5)} className={btn} aria-label={`${rotulo} −5`}><Seta d="duplo-esq" /></button>
            <button type="button" onClick={() => passo(-1)} className={btn} aria-label={`${rotulo} −1`}><Seta d="esq" /></button>
          </>
        )}
        <div className="relative z-10 flex flex-1 items-center justify-center gap-1 text-sm font-semibold text-white">
          <CampoComRascunho
            valor={atual}
            ler={(texto) => lerValorDigitado(texto, atual, max)}
            onMudar={(v) => onAtual(v)}
            rotulo={`${rotulo}: atual`}
            dica="Digite o novo valor, ou −7 e +5 para tirar e somar"
            className="h-full w-10 bg-transparent focus:outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white text-right"
          />
          <span>/</span>
          <CampoComRascunho
            valor={max}
            ler={lerMaximo}
            onMudar={onMax}
            readOnly={travarMax}
            rotulo={`${rotulo}: máximo`}
            dica={travarMax ? 'Máximo travado no modo de jogo' : 'Máximo'}
            className="h-full w-10 bg-transparent focus:outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white text-left"
          />
        </div>
        {marcasMorrendo ? (
          <div className="relative z-10 flex shrink-0 items-center px-2">{marcasMorrendo}</div>
        ) : (
          <>
            <button type="button" onClick={() => passo(1)} className={btn} aria-label={`${rotulo} +1`}><Seta d="dir" /></button>
            <button type="button" onClick={() => passo(5)} className={btn} aria-label={`${rotulo} +5`}><Seta d="duplo-dir" /></button>
          </>
        )}
      </div>
      {quantidade !== null && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            aplicar(-1)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') fecharQuantidade()
          }}
          className="mt-1.5 flex items-center gap-1.5"
        >
          <input
            type="text"
            inputMode="numeric"
            autoFocus
            autoComplete="off"
            maxLength={4}
            value={quantidade}
            onChange={(e) => setQuantidade(e.target.value.replace(/\D/g, ''))}
            placeholder="Quanto?"
            aria-label={`${rotulo}: quantidade`}
            className="h-9 w-24 min-w-0 rounded border border-border bg-background px-2 text-center text-base text-foreground focus:outline-none focus:ring-1 focus:ring-ring sm:text-sm"
          />
          <button type="submit" disabled={!Number(quantidade)} className={`${botaoDeAplicar} border-red-500/60 hover:bg-red-500/10`}>
            {acoes[0]}
          </button>
          <button type="button" onClick={() => aplicar(1)} disabled={!Number(quantidade)} className={`${botaoDeAplicar} border-emerald-500/60 hover:bg-emerald-500/10`}>
            {acoes[1]}
          </button>
        </form>
      )}
    </div>
  )
}

/** NEX padrão: 0%, 5%, 10% ... 95%, 99%. Um valor fora da lista (ficha antiga) continua selecionável. */
function opcoesNex(atual: number | null): number[] {
  const base = [0, ...Array.from({ length: 19 }, (_, i) => (i + 1) * 5), 99]
  return atual !== null && !base.includes(atual) ? [...base, atual].sort((a, b) => a - b) : base
}

const TURNOS_PARA_MORRER = 3

/** O que o estágio dá além de PV, PE e SAN: o jogador anota na ficha. */
const GANHOS_DO_ESTAGIO: Record<number, string> = {
  2: 'Estágio 2: escolha a trilha e anote o primeiro poder.',
  3: 'Estágio 3: aumente um atributo em +1 (máximo 3).',
  4: 'Estágio 4: anote o segundo poder da trilha.',
  5: 'Estágio 5: você recebe Cicatrizado.',
}

function Caveira() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
      <path d="M12 2C7.6 2 4 5.3 4 9.5c0 2.4 1.1 4.5 3 5.9V19a1 1 0 0 0 1 1h1.5v-2h1v2h1v-2h1v2h1v-2h1v2H15a1 1 0 0 0 1-1v-3.6c1.9-1.4 3-3.5 3-5.9C19 5.3 15.4 2 12 2zM8.5 11.5a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6zm7 0a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6zM12 12.5l1.2 2.2h-2.4L12 12.5z" />
    </svg>
  )
}

/** Fora de "morrendo": lembra as marcas da cena, que voltam se o personagem cair de novo. */
function MarcasDaCena() {
  const { ficha, update, podeEditar } = useFicha()
  const turnos = ficha.turnosMorrendo
  if (turnos === 0) return null
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 text-xs text-muted-foreground">
      <span title="Três turnos iniciados morrendo na mesma cena, mesmo com cura no meio, matam">
        <strong className="text-red-700 dark:text-red-300">
          {turnos} de {TURNOS_PARA_MORRER}
        </strong>{' '}
        turnos morrendo nesta cena
      </span>
      {podeEditar && (
        <button
          type="button"
          onClick={() => update({ turnosMorrendo: 0 })}
          className="min-h-9 rounded px-2 font-semibold text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          A cena acabou: zerar
        </button>
      )}
    </div>
  )
}

/** Regra: quem inicia três turnos morrendo na mesma cena, seguidos ou não, morre. Curar não zera a contagem. */
function TurnosMorrendo() {
  const { ficha, update, podeEditar } = useFicha()
  const turnos = ficha.turnosMorrendo
  const morreu = turnos >= TURNOS_PARA_MORRER
  return (
    <div
      className="flex items-center gap-1"
      role="group"
      aria-label={morreu ? 'Morreu: três turnos morrendo na cena' : 'Turnos iniciados morrendo nesta cena'}
      title={morreu ? 'Morreu: três turnos morrendo na cena' : 'Turnos iniciados morrendo nesta cena (3 = morte)'}
    >
      {Array.from({ length: TURNOS_PARA_MORRER }, (_, i) => {
        const marcado = i < turnos
        return (
          <button
            key={i}
            type="button"
            aria-pressed={marcado}
            aria-label={`Turno ${i + 1} morrendo`}
            disabled={!podeEditar}
            onClick={() => update({ turnosMorrendo: marcado && i === turnos - 1 ? i : i + 1 })}
            className={`flex h-8 w-7 items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              marcado ? 'text-red-500' : 'text-muted-foreground/50 hover:text-muted-foreground'
            }`}
          >
            <Caveira />
          </button>
        )
      })}
    </div>
  )
}

/** Curar PV acorda; "morrendo" só termina aqui (Medicina DT 20 ou um efeito que diga isso). */
function Morrendo({ inconsciente, onEstabilizar, children }: { inconsciente: boolean; onEstabilizar: () => void; children?: React.ReactNode }) {
  const { podeEditar } = useFicha()
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 text-xs text-muted-foreground">
      <span>
        <strong className="text-red-700 dark:text-red-300">Morrendo</strong> {inconsciente ? 'e inconsciente' : 'mesmo acordado'}
      </span>
      {children}
      {podeEditar && (
        <button
          type="button"
          onClick={onEstabilizar}
          title={`Medicina (DT 20, +5 por vez já estabilizado na cena) ou efeito que encerre morrendo${inconsciente ? '. Fica com 1 PV' : ''}`}
          className="min-h-9 rounded px-2 font-semibold text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Estabilizar
        </button>
      )}
    </div>
  )
}

/** Evolução por patentes (SaH, p. 108): prestígio define a patente, o limite de PD e a recuperação. */
function PainelPatente() {
  const { ficha, update } = useFicha()
  const { jogo } = useModoJogo()
  const indice = indiceDaPatente(ficha.prestigio)
  const atual = PATENTES[indice]
  const proxima = PATENTES[indice + 1]

  return (
    <section className="space-y-2 border border-border bg-muted/40 p-2" aria-label="Patente">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-foreground dark:text-slate-100">{atual.nome}</h3>
        {ficha.patenteAutomatica !== false && (
          <label className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground">
            Prestígio
            <CampoComRascunho
              valor={ficha.prestigio}
              ler={lerInteiro(0, 99999)}
              onMudar={(prestigio) => update({ prestigio })}
              readOnly={jogo}
              rotulo="Pontos de prestígio"
              className="w-16 border-0 border-b border-muted-foreground/60 bg-transparent text-center text-sm text-foreground focus:border-primary focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            />
          </label>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        Limite de PD por turno <strong className="text-foreground">{atual.limitePd}</strong> · Recuperação{' '}
        <strong className="text-foreground">{atual.recuperacao}</strong> PV ao dormir ou PD ao relaxar
        {ficha.patenteAutomatica !== false && (proxima ? ` · Próxima patente (${proxima.nome}): ${proxima.prestigio} pontos` : ' · Patente máxima')}
      </p>
    </section>
  )
}

const SETAS = {
  esq: 'M14 6l-6 6 6 6',
  dir: 'M10 6l6 6-6 6',
  'duplo-esq': 'M12 6l-6 6 6 6M19 6l-6 6 6 6',
  'duplo-dir': 'M5 6l6 6-6 6M12 6l6 6-6 6',
} as const

/** Seta em SVG: os caracteres « ‹ › » variam de tamanho e alinhamento conforme a fonte. */
function Seta({ d }: { d: keyof typeof SETAS }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={SETAS[d]} />
    </svg>
  )
}

/** Valores de PV, PE e SAN pela classe e NEX, com o botão de recalcular. Vive nas Configurações. */
export function SugestaoDeRecursos() {
  const { ficha, update } = useFicha()
  const { jogo } = useModoJogo()
  const sugestao = sugerirRecursos(ficha)
  const usaPd = usaDeterminacao(ficha)
  const bonus = sugestao?.bonus.map((b) => b.nome).join(', ')
  const conferir = sugestao ? bonusParaConferir(ficha, sugestao.nivel) : null
  const permanente = ficha.sanPermanente ?? 0
  const transcendida = sanidadeDeTranscender(ficha.poderesParanormais)
  // Sobrevivente evolui por estágios, não por NEX.
  const porEstagio = !ficha.regraPatente && ehSobrevivente(ficha)
  const jaCalculado =
    sugestao !== null &&
    ficha.pvMax === sugestao.pvMax &&
    ficha.peMax === sugestao.peMax &&
    (usaPd || ficha.sanMax === sugestao.sanMax)

  function aplicarSugestao() {
    if (!sugestao) return
    update({
      pvMax: sugestao.pvMax,
      peMax: sugestao.peMax,
      // Com PD a Sanidade não é usada: não mexe nela.
      ...(usaPd ? {} : { sanMax: sugestao.sanMax, sanPerdida: Math.min(ficha.sanPerdida, sugestao.sanMax) }),
      pvAtual: ficha.pvAtual === null ? null : Math.min(ficha.pvAtual, sugestao.pvMax),
      peAtual: ficha.peAtual === null ? null : Math.min(ficha.peAtual, sugestao.peMax),
    })
  }

  if (jogo || ficha.regraPatente) return null

  return (
    <div className="border border-dashed border-border p-2 text-xs text-muted-foreground">
      {sugestao && jaCalculado ? (
        <span>
          {usaPd ? 'PV e PD' : 'PV, PE e SAN'} calculados pela classe, NEX, Vigor e Presença (PV {sugestao.pvMax}, {usaPd ? `PD ${sugestao.peMax}` : `PE ${sugestao.peMax}, SAN ${sugestao.sanMax}`}). Se você
          alterar um máximo à mão, ele deixa de ser recalculado.
        </span>
      ) : sugestao ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>
            Pela classe, NEX {ficha.nex}% e atributos: PV {sugestao.pvMax}, {usaPd ? `PD ${sugestao.peMax}` : `PE ${sugestao.peMax}, SAN ${sugestao.sanMax}`}.
          </span>
          <button type="button" onClick={aplicarSugestao} className="bg-muted px-2 py-1 text-foreground hover:bg-accent">
            Recalcular
          </button>
        </div>
      ) : usaPd && ficha.classe === 'Mundano' ? (
        <span>O livro não define PD para o Mundano: preencha à mão.</span>
      ) : (
        <span>Preencha Classe (Combatente, Especialista, Ocultista, Mundano ou Sobrevivente) e NEX para ver os valores sugeridos.</span>
      )}
      {!usaPd && permanente > 0 && (
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <span>Sanidade perdida para sempre: {permanente} (já fora do máximo).</span>
          <button type="button" onClick={() => update({ sanPermanente: permanente - 1, sanMax: ficha.sanMax + 1 })} className="bg-muted px-2 py-1 text-foreground hover:bg-accent">
            Devolver 1
          </button>
        </div>
      )}
      {!usaPd && transcendida > 0 && <p className="mt-1">Sanidade não recebida ao transcender: {transcendida} (já fora do máximo).</p>}
      {porEstagio && ficha.estagio > 1 && (
        <p className="mt-1">{GANHOS_DO_ESTAGIO[ficha.estagio]}</p>
      )}
      <p className="mt-1 text-xs text-muted-foreground">
        {bonus ? `Já soma: ${bonus}.` : 'Soma os bônus de origem, trilha e poderes, quando a ficha tem algum.'} Não inclui itens.
      </p>
      {conferir && <p className="mt-1 text-xs">{conferir}</p>}
    </div>
  )
}

export type Recurso = 'pv' | 'pe' | 'san'

export const COR_DO_RECURSO: Record<Recurso, string> = { pv: 'bg-red-600', pe: 'bg-orange-700', san: 'bg-sky-700' }

const ACOES_DO_RECURSO: Record<Recurso, readonly [string, string]> = {
  pv: ['Dano', 'Cura'],
  pe: ['Gastar', 'Recuperar'],
  san: ['Perder', 'Recuperar'],
}

export function nomeDoRecurso(ficha: FichaPersonagem, recurso: Recurso): string {
  if (recurso === 'pv') return 'Vida'
  if (recurso === 'san') return 'Sanidade'
  return usaDeterminacao(ficha) ? 'Determinação' : 'Esforço'
}

/** Barra de um recurso ligada à ficha: no quadro de recursos e na faixa do topo do celular. */
export function BarraDoRecurso({ recurso }: { recurso: Recurso }) {
  const { ficha, update } = useFicha()
  const { mudarRecurso } = useDesfazer()
  const { jogo } = useModoJogo()
  const nome = nomeDoRecurso(ficha, recurso)
  const atual = valorDoRecurso(ficha, recurso)
  const semPv = recurso === 'pv' && atual <= 0 && estadoDaFicha(ficha) === 'morrendo'

  function mudarMaximo(v: number) {
    if (recurso === 'pv') update({ pvMax: v, pvAtual: ficha.pvAtual === null ? null : Math.min(ficha.pvAtual, v) })
    else if (recurso === 'pe') update({ peMax: v, peAtual: ficha.peAtual === null ? null : Math.min(ficha.peAtual, v) })
    else update({ sanMax: v, sanPerdida: Math.min(ficha.sanPerdida, v) })
  }

  return (
    <Barra
      rotulo={nome}
      marcasMorrendo={semPv ? <TurnosMorrendo /> : undefined}
      cor={{ fundo: COR_DO_RECURSO[recurso] }}
      atual={atual}
      max={{ pv: ficha.pvMax, pe: ficha.peMax, san: ficha.sanMax }[recurso]}
      acoes={ACOES_DO_RECURSO[recurso]}
      onAtual={(v, emSequencia) => mudarRecurso(recurso, nome, v, emSequencia)}
      travarMax={jogo}
      onMax={mudarMaximo}
    />
  )
}

/** Só para quem sobe por nível. Em campanha, o jogador espera o mestre liberar. */
function SubirDeNivel() {
  const { ficha, podeEditar, subidaLivre } = useFicha()
  const { jogo } = useModoJogo()
  const [aberta, setAberta] = useState(false)
  const subida = proximaSubida(ficha)
  const liberadas = subidaLivre ? 0 : ficha.subidasLiberadas
  if (!podeEditar || !subida) return null
  if (!aberta && (subidaLivre ? jogo : liberadas <= 0)) return null

  return (
    <>
      <button type="button" onClick={() => setAberta(true)} className={`${subidaLivre ? btnGhost : btnPrimary} w-full`}>
        {subidaLivre ? 'Subir de nível' : `O mestre liberou ${liberadas === 1 ? 'um nível' : `${liberadas} níveis`}: subir`}
      </button>
      {aberta && <JanelaDeNivel subida={subida} onFechar={() => setAberta(false)} />}
    </>
  )
}

export function RecursosCard() {
  const { ficha, update, subidaLivre } = useFicha()
  const { mudar, mudarRecurso } = useDesfazer()
  const { jogo } = useModoJogo()
  /** Até onde a lista vai: em campanha, o nível atual mais o que o mestre liberou. Sem classe, a ficha ainda está sendo criada. */
  const nivelAlcancavel = subidaLivre || !ficha.classe ? 20 : (nivelDaFicha(ficha) ?? 0) + ficha.subidasLiberadas
  const pv = valorDoRecurso(ficha, 'pv')
  const morrendo = estadoDaFicha(ficha) === 'morrendo'
  const semPv = morrendo && pv <= 0

  function estabilizar() {
    if (semPv) mudarRecurso('pv', 'Vida', 1, false, { morrendo: false })
    else mudar('Estabilizado', { morrendo: false })
  }

  const usaPd = usaDeterminacao(ficha)
  const patente = ficha.regraPatente
  // Sobrevivente evolui por estágios, não por NEX (com patente ou NEX & Experiência, o seletor de NEX fica).
  const porEstagio = !patente && ehSobrevivente(ficha)
  const nivelMinimo = semTreinamento(ficha) ? 0 : 1
  const patenteAtual = patenteDaFicha(ficha.prestigio)

  // Cada quadrado do mapa tem 1,5 m: "9m" vira "6q".
  // Fora da edição o campo mostra o valor já com a carga; ao digitar, volta o valor gravado.
  const [editandoDeslocamento, setEditandoDeslocamento] = useState(false)
  const deslocamento = deslocamentoAtual(ficha)
  const condicaoDoPasso = useCondicoes().efeitos.deslocamento
  const naMesa = condicaoDoPasso ? deslocamentoComCondicao(deslocamento.texto, condicaoDoPasso.tipo) : deslocamento.texto
  const textoDeslocamento = editandoDeslocamento ? ficha.deslocamento : naMesa
  const metros = /(\d+(?:[.,]\d+)?)\s*m/i.exec(naMesa)
  const quadrados = metros ? Math.round(Number(metros[1].replace(',', '.')) / 1.5) : null

  return (
    <section className={`${painel} space-y-4`} aria-label="Recursos">
      {/* Caixas em colunas iguais que ocupam toda a largura: [Experiência] NEX | Patente, limite por turno e deslocamento. */}
      <div
        className="grid items-start gap-2"
        style={{ gridTemplateColumns: `repeat(${(patente ? 1 : 1 + Number(ficha.regraNexExperiencia) + Number(porEstagio)) + 2}, minmax(0, 1fr))` }}
      >
        {!patente && (
          <>
          {/* Regra padrão: só o NEX. O nível de experiência separado aparece apenas com a regra NEX & Experiência. */}
          {ficha.regraNexExperiencia && (
            <>
            <Caixa rotulo="Experiência">
              {/* Lista de níveis 1 a 20, como na ficha de referência */}
              <select
                value={limitar(ficha.nivelExperiencia, nivelMinimo, 20)}
                onChange={(e) => update({ nivelExperiencia: limitar(Number(e.target.value), nivelMinimo, 20) })}
                disabled={jogo}
                aria-label="Nível de experiência"
                title="Nível de experiência: no lugar do NEX para PV, PE, SAN, limite de PE e pré-requisitos. 1 nível = 5% de NEX."
                className="h-full w-full cursor-pointer appearance-none bg-transparent text-center focus:outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default"
              >
                {Array.from({ length: 21 - nivelMinimo }, (_, i) => i + nivelMinimo).map((n) => (
                  <option key={n} value={n} disabled={n > nivelAlcancavel} className="bg-card text-foreground">
                    {n}
                  </option>
                ))}
              </select>
            </Caixa>
            </>
          )}
          {porEstagio && (
            <Caixa rotulo="Estágio">
              <select
                value={ficha.estagio}
                onChange={(e) => update({ estagio: Number(e.target.value) })}
                disabled={jogo}
                aria-label="Estágio"
                className="h-full w-full cursor-pointer appearance-none bg-transparent text-center focus:outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n} className="bg-card text-foreground">
                    {n}
                  </option>
                ))}
              </select>
            </Caixa>
          )}
          <Caixa rotulo={ficha.regraNexExperiencia ? 'NEX (exposição)' : 'NEX'}>
            {ficha.regraNexExperiencia ? (
              // Com NEX & Experiência o NEX sobe de 1 em 1% por exposição: campo livre.
              <>
                <CampoComRascunho
                  valor={ficha.nex ?? 0}
                  ler={lerInteiro(0, 99)}
                  onMudar={(nex) => update({ nex })}
                  readOnly={jogo}
                  rotulo="NEX"
                  className="w-7 bg-transparent text-center focus:outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                />
                <span>%</span>
              </>
            ) : (
              // Regra padrão: o NEX avança de 5 em 5% (e termina em 99%), então é uma lista.
              <select
                value={ficha.nex ?? 0}
                onChange={(e) => update({ nex: Number(e.target.value) })}
                disabled={jogo}
                aria-label="NEX"
                className="h-full w-full cursor-pointer appearance-none bg-transparent text-center focus:outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default"
              >
                {opcoesNex(ficha.nex).map((n) => (
                  <option key={n} value={n} disabled={(n >= 99 ? 20 : Math.floor(n / 5)) > nivelAlcancavel} className="bg-card text-foreground">
                    {n}%
                  </option>
                ))}
              </select>
            )}
          </Caixa>
          </>
        )}
        {patente && (
          <>
            <Caixa rotulo="Patente">
              <span className="truncate text-xs" title={patenteAtual.nome}>{patenteAtual.nome}</span>
            </Caixa>
          </>
        )}
        <Caixa rotulo={usaPd ? 'PD / turno' : 'PE / turno'}>{limiteDeGasto(ficha)}</Caixa>
        <Caixa rotulo="Deslocamento">
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <input
              type="text"
              value={textoDeslocamento}
              maxLength={20}
              onChange={(e) => update({ deslocamento: e.target.value })}
              onFocus={() => setEditandoDeslocamento(!jogo)}
              onBlur={() => setEditandoDeslocamento(false)}
              readOnly={jogo}
              aria-label="Deslocamento"
              style={{ width: `${Math.max(3, textoDeslocamento.length + 1)}ch` }}
              className="bg-transparent text-center focus:outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring max-sm:h-9"
            />
            {quadrados !== null && (
              <>
                <span aria-hidden="true" className="text-muted-foreground">/</span>
                <span title="Quadrados do mapa (1,5 m cada)">{quadrados}q</span>
              </>
            )}
            {condicaoDoPasso && (
              <span className="text-xs font-bold text-amber-700 dark:text-amber-400">{condicaoDoPasso.causa}</span>
            )}
            {deslocamento.penalidade !== 0 && (
              <span className="text-xs font-bold text-amber-500" title="Carga acima do limite: −3 m">
                −3 carga
              </span>
            )}
          </span>
        </Caixa>
      </div>

      <SubirDeNivel />

      <BarraDoRecurso recurso="pv" />
      {morrendo ? (
        <Morrendo inconsciente={semPv} onEstabilizar={estabilizar}>
          {!semPv && <TurnosMorrendo />}
        </Morrendo>
      ) : (
        <MarcasDaCena />
      )}
      {!usaPd && <BarraDoRecurso recurso="san" />}
      <BarraDoRecurso recurso="pe" />

      {patente && <PainelPatente />}

    </section>
  )
}

// ——— Defesa ———

type CampoLinha = 'protecao' | 'resistencias' | 'proficiencias'

/** Campo de texto com o rótulo em caixa alta em cima e o valor sublinhado embaixo (igual ao cabeçalho do agente). */
function CampoLinha({ rotulo, campo, maxLength, className = '' }: { rotulo: string; campo: CampoLinha; maxLength: number; className?: string }) {
  const { ficha, update } = useFicha()
  return (
    <label className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <span className="text-xs font-semibold uppercase leading-none tracking-wider text-foreground dark:text-slate-100">{rotulo}</span>
      <input
        type="text"
        value={ficha[campo] ?? ''}
        maxLength={maxLength}
        onChange={(e) => update({ [campo]: e.target.value || null } as Partial<FichaPersonagem>)}
        className="h-6 max-sm:h-9 min-w-0 border-0 border-b border-muted-foreground/60 bg-transparent px-0 text-sm text-foreground focus:border-primary focus:outline-none"
      />
    </label>
  )
}

/** Proficiências como etiquetas; "Editar" volta ao texto livre, que é o que a ficha guarda. */
function Proficiencias() {
  const { ficha } = useFicha()
  const [editar, setEditar] = useState(false)
  // " e " só separa quando começa outro grupo: "armas táticas e proteções leves".
  const itens = (ficha.proficiencias ?? '')
    .split(/\s*[,;]\s*|\s+e\s+(?=armas|proteç)/i)
    .map((t) => t.trim().replace(/\.$/, ''))
    .filter(Boolean)
  const mostrarCampo = editar || itens.length === 0

  return (
    <div className="col-span-2 space-y-1">
      {mostrarCampo ? (
        <div onFocus={() => setEditar(true)}>
          <CampoLinha rotulo="Proficiências" campo="proficiencias" maxLength={2000} />
        </div>
      ) : (
        <p className="text-xs font-semibold uppercase leading-none tracking-wider text-foreground dark:text-slate-100">Proficiências</p>
      )}
      <div className="flex flex-wrap items-center gap-1">
        {!mostrarCampo &&
          itens.map((t) => (
            <span key={t} className="rounded border border-border bg-muted/60 px-1.5 py-0.5 text-xs font-semibold text-foreground first-letter:uppercase dark:text-slate-100">
              {t}
            </span>
          ))}
        {(editar || itens.length > 0) && (
          <button type="button" onClick={() => setEditar((v) => !v)} className="min-h-6 px-1 text-xs font-semibold text-primary hover:underline">
            {editar ? 'Concluir' : 'Editar'}
          </button>
        )}
      </div>
    </div>
  )
}

export function DefesaCard() {
  const { ficha, update } = useFicha()
  const { editando } = useEdicao()
  const condicao = useCondicoes().efeitos.defesa
  const total = defesaAtual(ficha) - condicao.valor
  const penalidade = penalidadeDeDefesa(ficha)
  const bloqueio = valorBloqueio(ficha)
  const semCondicao = valorEsquiva(ficha)
  const esquiva = semCondicao === null ? null : semCondicao - condicao.valor

  /** Grava o bônus e o total juntos, para a coluna "defesa" da API acompanhar. */
  function setBonus(campo: 'defesaEquip' | 'defesaOutros', valor: number) {
    const v = limitar(Math.trunc(valor) || 0, -99, 99)
    update({ [campo]: v, defesa: calcularDefesa({ ...ficha, [campo]: v }) } as Partial<FichaPersonagem>)
  }

  const bonusInput = (campo: 'defesaEquip' | 'defesaOutros', rotulo: string) => (
    <label className="flex items-center gap-1" title={editando ? undefined : 'Ligue o lápis para alterar'}>
      {rotulo}
      <input
        type="number"
        value={ficha[campo]}
        onChange={(e) => setBonus(campo, Number(e.target.value))}
        readOnly={!editando}
        tabIndex={editando ? 0 : -1}
        aria-label={`Defesa: ${rotulo}`}
        className={`h-6 w-9 max-sm:h-9 rounded border border-border bg-background text-center text-sm font-bold text-foreground focus:border-primary focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none ${
          editando ? '' : 'pointer-events-none select-none bg-transparent'
        }`}
      />
    </label>
  )

  /** Ícone grande: dá para achar a defesa sem ler o rótulo. */
  const bloco = (rotulo: string, Icone: ElementType, valor: number | string, dica: string) => (
    <div title={dica} className="flex min-w-0 items-center justify-center gap-2.5 rounded-md border border-border bg-muted/40 px-2 py-2 max-sm:gap-1.5 max-sm:px-1">
      <Icone className="h-8 w-8 shrink-0 text-primary max-sm:h-6 max-sm:w-6" aria-hidden="true" {...(Icone === Shield ? { strokeWidth: 2.25 } : {})} />
      <div className="min-w-0 space-y-1">
        <p className="text-xs font-extrabold uppercase leading-none tracking-wider text-foreground max-sm:tracking-normal dark:text-slate-100">{rotulo}</p>
        <p className="text-2xl font-extrabold leading-none tabular-nums text-foreground dark:text-slate-100">{valor}</p>
      </div>
    </div>
  )

  return (
    <section className={`${painel} space-y-2`} aria-label="Defesa">
      <div>
        <div className="grid grid-cols-3 gap-2">
          {bloco('Defesa', Shield, total, `10 + Agilidade + equipamento + outros${penalidade ? ` ${penalidade} de carga` : ''}`)}
          {bloco('Bloqueio', PiHandPalm, bloqueio ?? 0, 'RD igual ao bônus de Fortitude. Sem treino em Fortitude não há bloqueio (0).')}
          {bloco('Esquiva', PiSneakerMove, esquiva ?? '—', 'Defesa + bônus de Reflexos (exige treino em Reflexos)')}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-xs font-medium text-foreground dark:text-slate-100">
          <span>10 + AGI ({ficha.agi}) +</span>
          {bonusInput('defesaEquip', 'Equip.')}
          <span>+</span>
          {bonusInput('defesaOutros', 'Outros')}
          {penalidade !== 0 && <span className="font-bold text-amber-400">− {-penalidade} carga</span>}
          {condicao.valor !== 0 && (
            <span className="font-bold text-amber-700 dark:text-amber-400">
              − {condicao.valor} {condicao.causa}
            </span>
          )}
        </div>
      </div>

      {/* Informação de consulta rara: fica recolhida. */}
      <details className="group">
        <summary className="flex min-h-7 max-sm:min-h-11 cursor-pointer list-none items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground dark:text-slate-100">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-muted-foreground transition-transform group-open:rotate-90">
            <path d="M9 6l6 6-6 6" />
          </svg>
          Proteção, resistências e proficiências
        </summary>
        {/* Proteção e resistências são curtas e dividem a linha; proficiências, mais longa, ocupa a largura toda. */}
        <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-2">
          <CampoLinha rotulo="Proteção" campo="protecao" maxLength={255} />
          <CampoLinha rotulo="Resistências" campo="resistencias" maxLength={500} />
          <Proficiencias />
        </div>
      </details>
    </section>
  )
}

// ——— Notas e background ———

export function NotasCard() {
  const { ficha, update } = useFicha()
  return (
    <div className="space-y-4">
      <CampoTexto rotulo="Notas" valor={ficha.notas ?? ''} onChange={(v) => update({ notas: v || null })} linhas={4} />
      <CampoTexto rotulo="Background" valor={ficha.background ?? ''} onChange={(v) => update({ background: v || null })} linhas={5} />
    </div>
  )
}
