'use client'

import { createContext, useCallback, useContext, useState } from 'react'
import { useModoJogo } from './JogoContext'

interface EdicaoValue {
  /** true = lápis ligado: os valores dos atributos e o atributo de cada perícia podem ser alterados. */
  editando: boolean
  alternar: () => void
}

const EdicaoContext = createContext<EdicaoValue>({ editando: false, alternar: () => {} })

export function useEdicao(): EdicaoValue {
  return useContext(EdicaoContext)
}

/** Edição dos atributos e do atributo-base das perícias. Desliga sozinha no modo de jogo e ao recarregar. */
export function EdicaoProvider({ children }: { children: React.ReactNode }) {
  const { jogo } = useModoJogo()
  const [ligado, setLigado] = useState(false)
  const alternar = useCallback(() => setLigado((v) => !v), [])
  return <EdicaoContext.Provider value={{ editando: ligado && !jogo, alternar }}>{children}</EdicaoContext.Provider>
}
