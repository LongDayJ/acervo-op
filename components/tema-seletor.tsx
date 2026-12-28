'use client'

import { useState, useTransition } from 'react'
import { salvarTema } from '@/actions/tema'
import { TemaPrevia } from '@/components/tema-previa'
import { TEMAS, type Tema } from '@/lib/temas'
import { cn } from '@/lib/utils'

export function TemaSeletor({ atual }: { atual: Tema }) {
  const [escolhido, setEscolhido] = useState<Tema>(atual)
  /** Tema sob o mouse ou com foco: só a prévia muda, nada é salvo. */
  const [emFoco, setEmFoco] = useState<Tema | null>(null)
  const [erro, setErro] = useState('')
  const [salvando, iniciar] = useTransition()

  function escolher(tema: Tema) {
    const anterior = escolhido
    setEscolhido(tema)
    setErro('')
    document.documentElement.dataset.tema = tema
    iniciar(async () => {
      const res = await salvarTema(tema)
      if (res.ok) return
      setEscolhido(anterior)
      document.documentElement.dataset.tema = anterior
      setErro(res.error)
    })
  }

  return (
    <div className="space-y-3">
      <div role="radiogroup" aria-label="Tema da interface" onMouseLeave={() => setEmFoco(null)} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {TEMAS.map((t) => (
          <label
            key={t.id}
            title={t.descricao}
            onMouseEnter={() => setEmFoco(t.id)}
            onFocus={() => setEmFoco(t.id)}
            onBlur={() => setEmFoco(null)}
            className={cn(
              'flex cursor-pointer flex-col gap-1.5 rounded-lg border bg-card p-2 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
              escolhido === t.id ? 'border-primary ring-1 ring-primary' : 'border-border hover:border-primary/60',
            )}
          >
            <input type="radio" name="tema" value={t.id} checked={escolhido === t.id} disabled={salvando} onChange={() => escolher(t.id)} className="sr-only" />
            <span aria-hidden="true" className="grid grid-cols-2 overflow-hidden rounded border border-border">
              {(['dark', 'light'] as const).map((modo) => (
                <span key={modo} data-tema={t.id} className={cn(modo, 'flex h-8 items-center justify-center bg-background')}>
                  <span className="flex h-5 w-8 items-center justify-center rounded-sm bg-card">
                    <span className="h-1.5 w-5 rounded-full bg-primary" />
                  </span>
                </span>
              ))}
            </span>
            <span className="text-center text-xs font-medium text-foreground">{t.nome}</span>
          </label>
        ))}
      </div>
      <p className="truncate text-xs text-muted-foreground">
        Prévia: <span className="font-medium text-foreground">{TEMAS.find((t) => t.id === (emFoco ?? escolhido))?.nome}</span> · {TEMAS.find((t) => t.id === (emFoco ?? escolhido))?.descricao}
      </p>
      <TemaPrevia tema={emFoco ?? escolhido} />
      {erro && <p role="alert" className="text-xs text-destructive">{erro}</p>}
    </div>
  )
}
