'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { updateFicha } from '@/actions/fichas'
import type { FichaPersonagem } from '@/lib/types'

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

interface FichaContextValue {
  ficha: FichaPersonagem
  saveStatus: SaveStatus
  update: (patch: Partial<FichaPersonagem>) => void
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
  const [ficha, setFicha] = useState<FichaPersonagem>(initialFicha)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingRef = useRef<Partial<FichaPersonagem>>({})

  const flush = useCallback(async () => {
    const patch = pendingRef.current
    if (Object.keys(patch).length === 0) return
    pendingRef.current = {}
    setSaveStatus('saving')
    try {
      await updateFicha(ficha.id, patch)
      setSaveStatus('saved')
    } catch {
      setSaveStatus('error')
    }
  }, [ficha.id])

  const update = useCallback((patch: Partial<FichaPersonagem>) => {
    // Optimistic update
    setFicha((prev) => ({ ...prev, ...patch }))

    // Accumulate patch for debounced save
    pendingRef.current = { ...pendingRef.current, ...patch }

    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(flush, 1500)
  }, [flush])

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
    <FichaContext.Provider value={{ ficha, saveStatus, update }}>
      {children}
    </FichaContext.Provider>
  )
}
