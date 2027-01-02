'use client'

import { useState, useTransition } from 'react'
import { Pencil } from 'lucide-react'
import { salvarNome } from '@/actions/conta'
import { btnGhost, btnPrimary, inputCls } from '@/components/ui-classes'

export function NomeEditor({ nome }: { nome: string }) {
  const [editando, setEditando] = useState(false)
  const [valor, setValor] = useState(nome)
  const [erro, setErro] = useState('')
  const [salvando, iniciar] = useTransition()

  function enviar(e: React.FormEvent) {
    e.preventDefault()
    const novo = valor.trim()
    if (novo.length < 2) return setErro('Use pelo menos 2 caracteres')
    iniciar(async () => {
      const res = await salvarNome(novo)
      if (!res.ok) return setErro(res.error)
      setErro('')
      setEditando(false)
    })
  }

  if (!editando) {
    return (
      <div className="flex items-center gap-2">
        <p className="truncate text-xl font-bold text-foreground">{nome}</p>
        <button
          type="button"
          onClick={() => { setValor(nome); setEditando(true) }}
          aria-label="Editar nome"
          className="toque flex h-8 w-8 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Pencil className="h-4 w-4" />
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={enviar} className="space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <input
          autoFocus
          aria-label="Nome"
          value={valor}
          maxLength={60}
          onChange={(e) => { setValor(e.target.value); setErro('') }}
          onKeyDown={(e) => { if (e.key === 'Escape') { setEditando(false); setErro('') } }}
          className={`${inputCls} w-56`}
        />
        <button type="submit" disabled={salvando} className={btnPrimary}>{salvando ? 'Salvando…' : 'Salvar'}</button>
        <button type="button" onClick={() => { setEditando(false); setErro('') }} className={btnGhost}>Cancelar</button>
      </div>
      <p aria-live="polite" className="text-xs text-destructive">{erro}</p>
    </form>
  )
}
