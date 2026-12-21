'use client'

import { createContext, useCallback, useContext, useState } from 'react'

interface AvatarContextValue {
  temAvatar: boolean
  /** Muda a cada envio/remoção, para forçar o navegador a buscar a imagem de novo. */
  versao: number
  setTemAvatar: (v: boolean) => void
}

const AvatarContext = createContext<AvatarContextValue | null>(null)

export function useAvatar(): AvatarContextValue {
  const ctx = useContext(AvatarContext)
  if (!ctx) throw new Error('useAvatar must be used inside AvatarProvider')
  return ctx
}

/** Estado do avatar compartilhado entre o cabeçalho da ficha e a aba Descrição. */
export function AvatarProvider({ temAvatarInicial, children }: { temAvatarInicial: boolean; children: React.ReactNode }) {
  const [temAvatar, setTem] = useState(temAvatarInicial)
  const [versao, setVersao] = useState(0)

  const setTemAvatar = useCallback((v: boolean) => {
    setTem(v)
    setVersao((n) => n + 1)
  }, [])

  return <AvatarContext.Provider value={{ temAvatar, versao, setTemAvatar }}>{children}</AvatarContext.Provider>
}
