'use client'

import { createContext, useCallback, useContext, useEffect, useState } from 'react'

const CHAVE = 'ficha-modo-jogo'

interface JogoValue {
  /** true = "modo de jogo": trava a construção do personagem e deixa só o que se usa na mesa. */
  jogo: boolean
  alternar: () => void
}

const JogoContext = createContext<JogoValue>({ jogo: false, alternar: () => {} })

export function useModoJogo(): JogoValue {
  return useContext(JogoContext)
}

/** Preferência guardada neste navegador. Lê após montar para não divergir do HTML do servidor. */
export function ModoJogoProvider({ children }: { children: React.ReactNode }) {
  const [jogo, setJogo] = useState(false)

  useEffect(() => {
    try {
      setJogo(localStorage.getItem(CHAVE) === '1')
    } catch {
      /* armazenamento indisponível: segue em modo de edição */
    }
  }, [])

  const alternar = useCallback(() => {
    setJogo((atual) => {
      const novo = !atual
      try {
        localStorage.setItem(CHAVE, novo ? '1' : '0')
      } catch {
        /* ignora */
      }
      return novo
    })
  }, [])

  return <JogoContext.Provider value={{ jogo, alternar }}>{children}</JogoContext.Provider>
}
