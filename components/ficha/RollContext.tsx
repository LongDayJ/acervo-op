'use client'

import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { rolarFormula, rolarMonte, rolarPericia, type GrupoDeDados, type ModoMonte, type Resultado, type ResultadoPericia } from '@/lib/dice'

const MAX_HISTORICO = 20

interface RollContextValue {
  historico: Resultado[]
  rolarPericia: (nome: string, atributo: number, bonus: number) => void
  /** Retorna false se a fórmula for inválida. */
  rolarFormula: (texto: string) => boolean
  /** Rola dados montados por botões. Retorna false se o monte estiver vazio. */
  rolarMonte: (monte: GrupoDeDados[], bonus: number, modo: ModoMonte) => boolean
  /** Coloca no histórico uma rolagem feita fora da ficha (ex.: iniciativa rolada no combate). */
  registrarPericia: (r: ResultadoPericia, hora?: string) => void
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

export function RollProvider({ children }: { children: React.ReactNode }) {
  const [historico, setHistorico] = useState<Resultado[]>([])
  const proximoId = useRef(1)

  const adicionar = useCallback((r: Omit<Resultado, 'id' | 'hora'> & Partial<Pick<Resultado, 'id' | 'hora'>>) => {
    const entrada = { ...r, id: proximoId.current++, hora: r.hora ?? agora() } as Resultado
    setHistorico((anterior) => [entrada, ...anterior].slice(0, MAX_HISTORICO))
  }, [])

  const rolarPericiaCb = useCallback(
    (nome: string, atributo: number, bonus: number) => {
      adicionar(rolarPericia(nome, atributo, bonus))
    },
    [adicionar],
  )

  const rolarFormulaCb = useCallback(
    (texto: string) => {
      const r = rolarFormula(texto)
      if (!r) return false
      adicionar(r)
      return true
    },
    [adicionar],
  )

  const rolarMonteCb = useCallback(
    (monte: GrupoDeDados[], bonus: number, modo: ModoMonte) => {
      const r = rolarMonte(monte, bonus, modo)
      if (!r) return false
      adicionar(r)
      return true
    },
    [adicionar],
  )

  const registrarPericia = useCallback(
    (r: ResultadoPericia, hora?: string) => adicionar({ ...r, ...(hora ? { hora } : {}) }),
    [adicionar],
  )

  const limpar = useCallback(() => setHistorico([]), [])

  return (
    <RollContext.Provider value={{ historico, rolarPericia: rolarPericiaCb, rolarFormula: rolarFormulaCb, rolarMonte: rolarMonteCb, registrarPericia, limpar }}>
      {children}
    </RollContext.Provider>
  )
}
