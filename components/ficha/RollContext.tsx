'use client'

import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { rolarFormula, rolarMonte, rolarPericia, type GrupoDeDados, type ModoMonte, type Resultado, type ResultadoFormula, type ResultadoPericia } from '@/lib/dice'

const MAX_HISTORICO = 20

interface RollContextValue {
  historico: Resultado[]
  /** Devolve o resultado, para quem precisa saber o dado (crítico de ataque). */
  rolarPericia: (nome: string, atributo: number, bonus: number, penalidade?: number) => ResultadoPericia
  /** Retorna false se a fórmula for inválida. */
  rolarFormula: (texto: string, rotulo?: string) => boolean
  /** Rola dados montados por botões. Retorna false se o monte estiver vazio. */
  rolarMonte: (monte: GrupoDeDados[], bonus: number, modo: ModoMonte) => boolean
  /** Coloca no histórico uma rolagem feita pelo servidor (iniciativa do combate). `transmitir` = conta como feita aqui. */
  registrarPericia: (r: ResultadoPericia, opcoes?: { hora?: string; transmitir?: boolean }) => void
  limpar: () => void
}

const RollContext = createContext<RollContextValue | null>(null)

export function useRoll(): RollContextValue {
  const ctx = useContext(RollContext)
  if (!ctx) throw new Error('useRoll must be used inside RollProvider')
  return ctx
}

function agora(): string {
  return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

interface RollProviderProps {
  children: React.ReactNode
  /** Chamado a cada teste com d20 feito aqui. */
  aoTestar?: (r: ResultadoPericia) => void
  /** Chamado a cada rolagem feita aqui. As que vêm do servidor já estão guardadas lá. */
  aoRolar?: (r: ResultadoPericia | ResultadoFormula) => void
}

export function RollProvider({ children, aoTestar, aoRolar }: RollProviderProps) {
  const [historico, setHistorico] = useState<Resultado[]>([])
  const proximoId = useRef(1)

  const adicionar = useCallback((r: (ResultadoPericia | ResultadoFormula) & { hora?: string }) => {
    const entrada = { ...r, id: proximoId.current++, hora: r.hora ?? agora() } as Resultado
    setHistorico((anterior) => [entrada, ...anterior].slice(0, MAX_HISTORICO))
  }, [])

  const rolarPericiaCb = useCallback(
    (nome: string, atributo: number, bonus: number, penalidade?: number) => {
      const r = rolarPericia(nome, atributo, bonus, penalidade)
      adicionar(r)
      aoTestar?.(r)
      aoRolar?.(r)
      return r
    },
    [adicionar, aoTestar, aoRolar],
  )

  const rolarFormulaCb = useCallback(
    (texto: string, rotulo?: string) => {
      const r = rolarFormula(texto)
      if (!r) return false
      const comRotulo = { ...r, rotulo }
      adicionar(comRotulo)
      aoRolar?.(comRotulo)
      return true
    },
    [adicionar, aoRolar],
  )

  const rolarMonteCb = useCallback(
    (monte: GrupoDeDados[], bonus: number, modo: ModoMonte) => {
      const r = rolarMonte(monte, bonus, modo)
      if (!r) return false
      adicionar(r)
      aoRolar?.(r)
      return true
    },
    [adicionar, aoRolar],
  )

  const registrarPericia = useCallback(
    (r: ResultadoPericia, { hora, transmitir }: { hora?: string; transmitir?: boolean } = {}) => {
      adicionar({ ...r, ...(hora ? { hora } : {}) })
      if (transmitir) aoTestar?.(r)
    },
    [adicionar, aoTestar],
  )

  const limpar = useCallback(() => setHistorico([]), [])

  const valor = useMemo(
    () => ({ historico, rolarPericia: rolarPericiaCb, rolarFormula: rolarFormulaCb, rolarMonte: rolarMonteCb, registrarPericia, limpar }),
    [historico, rolarPericiaCb, rolarFormulaCb, rolarMonteCb, registrarPericia, limpar],
  )

  return <RollContext.Provider value={valor}>{children}</RollContext.Provider>
}
