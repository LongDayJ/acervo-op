'use client'

import { useEffect, useState } from 'react'
import { cardCls, inputCls } from '@/components/ui-classes'

/** Rascunho do mestre, guardado só neste navegador (localStorage). */
export default function AnotacoesDaSessao({ campanhaId }: { campanhaId: number }) {
  const [notas, setNotas] = useState('')
  const chave = `escudo-notas-${campanhaId}`

  useEffect(() => {
    try {
      setNotas(localStorage.getItem(chave) ?? '')
    } catch {
      /* armazenamento indisponível: segue sem persistir */
    }
  }, [chave])

  function anotar(texto: string) {
    setNotas(texto)
    // Texto curto e só neste navegador: grava a cada tecla, para nada se perder ao trocar de aba.
    try {
      localStorage.setItem(chave, texto)
    } catch {
      /* cheio ou bloqueado */
    }
  }

  return (
    <section className={`${cardCls} flex h-full flex-col gap-2`}>
      <h2 className="font-titulo text-lg font-bold text-foreground">Anotações da sessão</h2>
      <textarea
        value={notas}
        onChange={(e) => anotar(e.target.value)}
        rows={6}
        maxLength={20000}
        aria-label="Anotações da sessão"
        placeholder="Pistas, nomes, DTs, lembretes…"
        className={`${inputCls} w-full grow resize-y`}
      />
      <p className="text-xs text-muted-foreground">Ficam salvas só neste navegador. Os jogadores não veem.</p>
    </section>
  )
}
