'use client'

import { Shield } from 'lucide-react'
import { PiHandPalm, PiSneakerMove } from 'react-icons/pi'
import { useModoJogo } from '../JogoContext'
import { useEdicao } from '../EdicaoContext'
import SimboloAtributos from '../SimboloAtributos'
import CampoTexto from '../CampoTexto'
import { useEffect, useState, type ElementType } from 'react'
import {
  ATRIBUTO_NOME,
  calcularDefesa,
  defesaAtual,
  penalidadeDeDefesa,
  deslocamentoAtual,
  estadoDaFicha,
  PATENTES,
  indiceDaPatente,
  patenteDaFicha,
  usaDeterminacao,
  limitar,
  limitePePorRodada,
  sugerirRecursos,
  ehSobrevivente,
  semTreinamento,
  valorBloqueio,
  valorEsquiva,
  type Atributo,
} from '@/lib/ficha-rules'
import type { FichaPersonagem } from '@/lib/types'
import { useFicha } from '../FichaContext'
import { useRoll } from '../RollContext'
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
      <input
        type="number"
        min={0}
        max={99}
        value={valor}
        onChange={(e) => onValor(limitar(Math.trunc(Number(e.target.value)) || 0, 0, 99))}
        readOnly={!edita}
        tabIndex={edita ? 0 : -1}
        aria-label={`Valor de ${ATRIBUTO_NOME[a]}`}
        className={`relative z-10 w-3/4 bg-transparent p-0 text-center text-[clamp(1.2rem,5vw,1.9rem)] font-bold leading-none text-foreground focus:outline-none dark:text-white [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${
          edita ? 'rounded bg-primary/20 ring-1 ring-primary' : 'pointer-events-none select-none'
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
      <div className="flex h-9 w-full min-w-0 items-center justify-center border border-muted-foreground/60 px-1.5 text-sm font-semibold">{children}</div>
      {rotulo && <span className="text-center text-[11px] font-semibold uppercase leading-tight tracking-wider text-foreground dark:text-slate-100">{rotulo}</span>}
    </div>
  )
}

interface BarraProps {
  rotulo: string
  /** Classe da cor sólida do preenchimento da barra. */
  cor: { fundo: string }
  atual: number
  max: number
  onAtual: (v: number) => void
  onMax: (v: number) => void
  /** Modo de jogo: o máximo não muda, só o valor atual. */
  travarMax?: boolean
  /** Barra de Vida a 0 PV: troca as setas por "Curar" e pelas marcas de turnos morrendo. */
  marcasMorrendo?: React.ReactNode
}

function Barra({ rotulo, cor, atual, max, onAtual, onMax, travarMax, marcasMorrendo }: BarraProps) {
  const pct = max > 0 ? limitar((atual / max) * 100, 0, 100) : 0
  const passo = (n: number) => onAtual(limitar(atual + n, 0, max))
  const btn = 'relative z-10 flex w-9 shrink-0 items-center justify-center text-xl text-white hover:bg-black/20'

  return (
    <div>
      <div className="mb-1 text-center">
        <span className="text-xs font-bold uppercase tracking-wider text-foreground dark:text-slate-100">{rotulo}</span>
      </div>
      <div className="relative flex h-9 overflow-hidden border border-border bg-muted">
        {/* Preenchimento sólido, como na ficha de referência */}
        <div className={`absolute inset-y-0 left-0 transition-[width] ${cor.fundo}`} style={{ width: `${pct}%` }} />
        {marcasMorrendo ? (
          <button
            type="button"
            onClick={() => onAtual(limitar(1, 0, max))}
            className="relative z-10 flex shrink-0 items-center gap-1 px-3 text-xs font-bold uppercase tracking-wider text-emerald-400 hover:bg-black/20"
            aria-label="Curar: voltar a 1 PV"
            title="Curar: voltar a 1 PV (encerra a condição inconsciente)"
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
          <input
            type="number"
            value={atual}
            onChange={(e) => onAtual(limitar(Math.trunc(Number(e.target.value)) || 0, 0, max))}
            aria-label={`${rotulo}: atual`}
            className="w-10 bg-transparent text-right focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <span className="text-white/80">/</span>
          <input
            type="number"
            min={0}
            value={max}
            onChange={(e) => onMax(Math.max(0, Math.trunc(Number(e.target.value)) || 0))}
            readOnly={travarMax}
            aria-label={`${rotulo}: máximo`}
            title={travarMax ? 'Máximo travado no modo de jogo' : 'Máximo'}
            className="w-10 bg-transparent text-left text-white/80 focus:text-white focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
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

/**
 * Regra: quem inicia três turnos morrendo na mesma cena (não necessariamente seguidos) morre.
 * A contagem vale só para a cena atual, então fica neste navegador (sem coluna no banco)
 * e some quando a ficha deixa de estar morrendo (PV > 0).
 */
function TurnosMorrendo({ fichaId }: { fichaId: number }) {
  const chave = `ficha-morrendo-${fichaId}`
  const [turnos, setTurnos] = useState(0)

  useEffect(() => {
    try {
      const n = Number(localStorage.getItem(chave))
      setTurnos(Number.isInteger(n) ? limitar(n, 0, TURNOS_PARA_MORRER) : 0)
    } catch {
      /* armazenamento indisponível: segue só em memória */
    }
  }, [chave])

  const definir = (n: number) => {
    setTurnos(n)
    try {
      localStorage.setItem(chave, String(n))
    } catch {
      /* ignore */
    }
  }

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
            onClick={() => definir(marcado && i === turnos - 1 ? i : i + 1)}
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
          <label className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
            Prestígio
            <input
              type="number"
              min={0}
              max={99999}
              value={ficha.prestigio}
              onChange={(e) => update({ prestigio: limitar(Math.trunc(Number(e.target.value)) || 0, 0, 99999) })}
              readOnly={jogo}
              aria-label="Pontos de prestígio"
              className="w-16 border-0 border-b border-muted-foreground/60 bg-transparent text-center text-sm text-foreground focus:border-primary focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            />
          </label>
        )}
      </div>
      <p className="text-[11px] text-muted-foreground">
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
      {porEstagio && ficha.estagio > 1 && (
        <p className="mt-1">{GANHOS_DO_ESTAGIO[ficha.estagio]}</p>
      )}
      <p className="mt-1 text-[11px] text-muted-foreground">{porEstagio
        ? 'Inclui os PV da trilha Durão. Não inclui bônus de origem, outras trilhas, poderes e itens.'
        : 'Não inclui bônus de origem, trilha, poderes e itens.'}</p>
    </div>
  )
}

export function RecursosCard() {
  const { ficha, update } = useFicha()
  const { jogo } = useModoJogo()
  const estado = estadoDaFicha(ficha)
  const usaPd = usaDeterminacao(ficha)
  const patente = ficha.regraPatente
  // Sobrevivente evolui por estágios, não por NEX (com patente ou NEX & Experiência, o seletor de NEX fica).
  const porEstagio = !patente && ehSobrevivente(ficha)
  const nivelMinimo = semTreinamento(ficha) ? 0 : 1
  const patenteAtual = patenteDaFicha(ficha.prestigio)

  // Curou (PV > 0): a contagem de turnos morrendo da cena termina.
  useEffect(() => {
    if (estado === 'morrendo') return
    try {
      localStorage.removeItem(`ficha-morrendo-${ficha.id}`)
    } catch {
      /* ignore */
    }
  }, [estado, ficha.id])

  // Cada quadrado do mapa tem 1,5 m: "9m" vira "6q".
  // Fora da edição o campo mostra o valor já com a carga; ao digitar, volta o valor gravado.
  const [editandoDeslocamento, setEditandoDeslocamento] = useState(false)
  const deslocamento = deslocamentoAtual(ficha)
  const condicaoDoPasso = useCondicoes().efeitos.deslocamento
  const naMesa = condicaoDoPasso ? deslocamentoComCondicao(deslocamento.texto, condicaoDoPasso.tipo) : deslocamento.texto
  const textoDeslocamento = editandoDeslocamento ? ficha.deslocamento : naMesa
  const metros = /(\d+(?:[.,]\d+)?)\s*m/i.exec(naMesa)
  const quadrados = metros ? Math.round(Number(metros[1].replace(',', '.')) / 1.5) : null

  const pvAtual = ficha.pvAtual ?? ficha.pvMax
  const peAtual = ficha.peAtual ?? ficha.peMax
  const sanAtual = ficha.sanMax - ficha.sanPerdida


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
                className="h-full w-full cursor-pointer appearance-none bg-transparent text-center focus:outline-none disabled:cursor-default"
              >
                {Array.from({ length: 21 - nivelMinimo }, (_, i) => i + nivelMinimo).map((n) => (
                  <option key={n} value={n} className="bg-card text-foreground">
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
                className="h-full w-full cursor-pointer appearance-none bg-transparent text-center focus:outline-none disabled:cursor-default"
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
                <input
                  type="number"
                  min={0}
                  max={99}
                  value={ficha.nex ?? ''}
                  placeholder="0"
                  onChange={(e) => update({ nex: e.target.value === '' ? null : limitar(Math.trunc(Number(e.target.value)) || 0, 0, 99) })}
                  readOnly={jogo}
                  aria-label="NEX"
                  className="w-7 bg-transparent text-center focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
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
                className="h-full w-full cursor-pointer appearance-none bg-transparent text-center focus:outline-none disabled:cursor-default"
              >
                {opcoesNex(ficha.nex).map((n) => (
                  <option key={n} value={n} className="bg-card text-foreground">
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
        <Caixa rotulo={usaPd ? 'PD / turno' : 'PE / turno'}>{patente ? patenteAtual.limitePd : limitePePorRodada(ficha)}</Caixa>
        <Caixa rotulo="Deslocamento">
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <input
              type="text"
              value={textoDeslocamento}
              onChange={(e) => update({ deslocamento: e.target.value })}
              onFocus={() => setEditandoDeslocamento(!jogo)}
              onBlur={() => setEditandoDeslocamento(false)}
              readOnly={jogo}
              aria-label="Deslocamento"
              style={{ width: `${Math.max(3, textoDeslocamento.length + 1)}ch` }}
              className="bg-transparent text-center focus:outline-none"
            />
            {quadrados !== null && (
              <>
                <span aria-hidden="true" className="text-muted-foreground">/</span>
                <span title="Quadrados do mapa (1,5 m cada)">{quadrados}q</span>
              </>
            )}
            {condicaoDoPasso && (
              <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400">{condicaoDoPasso.causa}</span>
            )}
            {deslocamento.penalidade !== 0 && (
              <span className="text-[10px] font-bold text-amber-500" title="Carga acima do limite: −3 m">
                −3 carga
              </span>
            )}
          </span>
        </Caixa>
      </div>

      <Barra
        rotulo="Vida"
        marcasMorrendo={estado === 'morrendo' ? <TurnosMorrendo fichaId={ficha.id} /> : undefined}
        cor={{ fundo: 'bg-red-600' }}
        atual={pvAtual}
        max={ficha.pvMax}
        onAtual={(v) => update({ pvAtual: v })}
        travarMax={jogo}
        onMax={(v) => update({ pvMax: v, pvAtual: ficha.pvAtual === null ? null : Math.min(ficha.pvAtual, v) })}
      />
      {!usaPd && (
      <Barra
        rotulo="Sanidade"
        cor={{ fundo: 'bg-sky-600' }}
        atual={sanAtual}
        max={ficha.sanMax}
        onAtual={(v) => update({ sanPerdida: ficha.sanMax - v })}
        travarMax={jogo}
        onMax={(v) => update({ sanMax: v, sanPerdida: Math.min(ficha.sanPerdida, v) })}
      />
      )}
      <Barra
        rotulo={usaPd ? 'Determinação' : 'Esforço'}
        cor={{ fundo: 'bg-orange-500' }}
        atual={peAtual}
        max={ficha.peMax}
        onAtual={(v) => update({ peAtual: v })}
        travarMax={jogo}
        onMax={(v) => update({ peMax: v, peAtual: ficha.peAtual === null ? null : Math.min(ficha.peAtual, v) })}
      />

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
      <span className="text-[11px] font-semibold uppercase leading-none tracking-wider text-foreground dark:text-slate-100">{rotulo}</span>
      <input
        type="text"
        value={ficha[campo] ?? ''}
        maxLength={maxLength}
        onChange={(e) => update({ [campo]: e.target.value || null } as Partial<FichaPersonagem>)}
        className="h-6 min-w-0 border-0 border-b border-muted-foreground/60 bg-transparent px-0 text-sm text-foreground focus:border-primary focus:outline-none"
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
        <p className="text-[11px] font-semibold uppercase leading-none tracking-wider text-foreground dark:text-slate-100">Proficiências</p>
      )}
      <div className="flex flex-wrap items-center gap-1">
        {!mostrarCampo &&
          itens.map((t) => (
            <span key={t} className="rounded border border-border bg-muted/60 px-1.5 py-0.5 text-[11px] font-semibold text-foreground first-letter:uppercase dark:text-slate-100">
              {t}
            </span>
          ))}
        {(editar || itens.length > 0) && (
          <button type="button" onClick={() => setEditar((v) => !v)} className="min-h-6 px-1 text-[11px] font-semibold text-primary hover:underline">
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
        className={`h-6 w-9 rounded border border-border bg-background text-center text-sm font-bold text-foreground focus:border-primary focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none ${
          editando ? '' : 'pointer-events-none select-none bg-transparent'
        }`}
      />
    </label>
  )

  /** Ícone grande: dá para achar a defesa sem ler o rótulo. */
  const bloco = (rotulo: string, Icone: ElementType, valor: number | string, dica: string) => (
    <div title={dica} className="flex min-w-0 items-center justify-center gap-2.5 rounded-md border border-border bg-muted/40 px-2 py-2">
      <Icone className="h-8 w-8 shrink-0 text-primary" aria-hidden="true" {...(Icone === Shield ? { strokeWidth: 2.25 } : {})} />
      <div className="min-w-0 space-y-1">
        <p className="text-[10px] font-extrabold uppercase leading-none tracking-wider text-foreground dark:text-slate-100">{rotulo}</p>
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
        <summary className="flex min-h-7 cursor-pointer list-none items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground dark:text-slate-100">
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
