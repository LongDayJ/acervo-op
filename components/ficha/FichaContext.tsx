'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { updateFicha } from '@/actions/fichas'
import { recalculoAutomatico } from '@/lib/ficha-rules'
import { semElementoNoNome } from '@/lib/rituais-ficha'
import type { FichaPersonagem } from '@/lib/types'

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

interface FichaContextValue {
  ficha: FichaPersonagem
  saveStatus: SaveStatus
  /** Motivo do último erro de salvamento, como a API respondeu. */
  erroSalvar: string | null
  update: (patch: Partial<FichaPersonagem>) => void
  /** Tenta salvar de novo o que ficou pendente (após erro de rede ou da API). */
  salvarAgora: () => void
}

const FichaContext = createContext<FichaContextValue | null>(null)

export function useFicha() {
  const ctx = useContext(FichaContext)
  if (!ctx) throw new Error('useFicha must be used inside FichaProvider')
  return ctx
}

interface Props {
  initialFicha: FichaPersonagem
  children: React.ReactNode
}

export function FichaProvider({ initialFicha, children }: Props) {
  // Fichas antigas da criação guiada são lidas já com o nome certo; o próximo salvamento de rituais grava.
  const [inicial] = useState(() => ({ ...initialFicha, rituais: semElementoNoNome(initialFicha.rituais) }))
  const [ficha, setFicha] = useState<FichaPersonagem>(inicial)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [erroSalvar, setErroSalvar] = useState<string | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingRef = useRef<Partial<FichaPersonagem>>({})
  // Estado mais recente, para o recálculo enxergar edições feitas antes do próximo render.
  const fichaRef = useRef<FichaPersonagem>(inicial)

  const flush = useCallback(async () => {
    const patch = pendingRef.current
    if (Object.keys(patch).length === 0) return
    pendingRef.current = {}
    setSaveStatus('saving')
    try {
      const r = await updateFicha(ficha.id, patch)
      if (!r.ok) throw new Error(r.error)
      setErroSalvar(null)
      setSaveStatus(Object.keys(pendingRef.current).length > 0 ? 'saving' : 'saved')
    } catch (e) {
      setErroSalvar(e instanceof Error && e.message ? e.message : 'Servidor indisponível')
      // Não perde a edição: devolve ao pendente (o que o usuário mexeu depois vence) e tenta de novo.
      pendingRef.current = { ...patch, ...pendingRef.current }
      setSaveStatus('error')
      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(flush, 8000)
    }
  }, [ficha.id])

  const update = useCallback((patch: Partial<FichaPersonagem>) => {
    // Classe, NEX, VIG ou PRE mudaram: PV, PE e SAN máximos acompanham (se não foram personalizados)
    const completo = { ...patch, ...recalculoAutomatico(fichaRef.current, patch) }
    fichaRef.current = { ...fichaRef.current, ...completo }

    // Optimistic update
    setFicha(fichaRef.current)

    // Accumulate patch for debounced save
    pendingRef.current = { ...pendingRef.current, ...completo }

    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(flush, 1500)
  }, [flush])

  const salvarAgora = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    void flush()
  }, [flush])

  // Ao esconder a aba (trocar de app no celular, fechar), salva na hora em vez de esperar o debounce.
  // Se ainda houver algo pendente ao sair, o navegador avisa.
  useEffect(() => {
    function aoEsconder() {
      if (document.visibilityState === 'hidden') salvarAgora()
    }
    function aviso(e: BeforeUnloadEvent) {
      if (Object.keys(pendingRef.current).length > 0) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    document.addEventListener('visibilitychange', aoEsconder)
    window.addEventListener('beforeunload', aviso)
    return () => {
      document.removeEventListener('visibilitychange', aoEsconder)
      window.removeEventListener('beforeunload', aviso)
    }
  }, [salvarAgora])

  // Flush on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
      const patch = pendingRef.current
      if (Object.keys(patch).length > 0) {
        updateFicha(ficha.id, patch).catch(() => null)
      }
    }
  }, [ficha.id])

  return (
    <FichaContext.Provider value={{ ficha, saveStatus, erroSalvar, update, salvarAgora }}>
      {children}
    </FichaContext.Provider>
  )
}
