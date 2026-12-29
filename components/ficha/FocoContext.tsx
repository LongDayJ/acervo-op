'use client'

import { createContext, useCallback, useContext, useEffect, useState } from 'react'

const CHAVE = 'ficha-modo-foco'

interface FocoValue {
  /** true = "modo foco": menos coisa na tela. Só muda o desenho, não trava nada (isso é o modo de jogo). */
  foco: boolean
  alternar: () => void
}

const FocoContext = createContext<FocoValue>({ foco: false, alternar: () => {} })

export function useModoFoco(): FocoValue {
  return useContext(FocoContext)
}

/** Preferência guardada neste navegador. Lê após montar para não divergir do HTML do servidor. */
export function ModoFocoProvider({ children }: { children: React.ReactNode }) {
  const [foco, setFoco] = useState(false)

  useEffect(() => {
    try {
      setFoco(localStorage.getItem(CHAVE) === '1')
    } catch {
      /* armazenamento indisponível: segue no modo normal */
    }
  }, [])

  const alternar = useCallback(() => {
    setFoco((atual) => {
      const novo = !atual
      try {
        localStorage.setItem(CHAVE, novo ? '1' : '0')
      } catch {
        /* ignora */
      }
      return novo
    })
  }, [])

  return <FocoContext.Provider value={{ foco, alternar }}>{children}</FocoContext.Provider>
}
