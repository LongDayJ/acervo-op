'use client'

import { createContext, useCallback, useContext, useEffect, useState } from 'react'

const CHAVE = 'ficha-modo-foco'
const CHAVE_COLUNAS = 'ficha-colunas'
const CHAVE_PERICIAS = 'ficha-pericias-detalhadas'

interface FocoValue {
  /** true = "modo foco": menos coisa na tela. Só muda o desenho, não trava nada (isso é o modo de jogo). */
  foco: boolean
  alternar: () => void
  /** Colunas do modo normal. No foco são sempre três. */
  colunas: 3 | 4
  mudarColunas: (n: 3 | 4) => void
  /** Perícias com as colunas de treino e outros. O padrão é a visão simples. */
  periciasDetalhadas: boolean
  alternarPericias: () => void
}

const FocoContext = createContext<FocoValue>({ foco: false, alternar: () => {}, colunas: 4, mudarColunas: () => {}, periciasDetalhadas: false, alternarPericias: () => {} })

export function useModoFoco(): FocoValue {
  return useContext(FocoContext)
}

/** Preferência guardada neste navegador. Lê após montar para não divergir do HTML do servidor. */
export function ModoFocoProvider({ children }: { children: React.ReactNode }) {
  const [foco, setFoco] = useState(false)
  const [colunas, setColunas] = useState<3 | 4>(4)
  const [periciasDetalhadas, setPericiasDetalhadas] = useState(false)

  useEffect(() => {
    try {
      setFoco(localStorage.getItem(CHAVE) === '1')
      if (localStorage.getItem(CHAVE_COLUNAS) === '3') setColunas(3)
      setPericiasDetalhadas(localStorage.getItem(CHAVE_PERICIAS) === '1')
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

  const mudarColunas = useCallback((n: 3 | 4) => {
    setColunas(n)
    try {
      localStorage.setItem(CHAVE_COLUNAS, String(n))
    } catch {
      /* ignora */
    }
  }, [])

  const alternarPericias = useCallback(() => {
    setPericiasDetalhadas((atual) => {
      try {
        localStorage.setItem(CHAVE_PERICIAS, atual ? '0' : '1')
      } catch {
        /* ignora */
      }
      return !atual
    })
  }, [])

  return (
    <FocoContext.Provider value={{ foco, alternar, colunas, mudarColunas, periciasDetalhadas, alternarPericias }}>{children}
    </FocoContext.Provider>
  )
}
