'use client'

/** Campo de busca com lista suspensa: setas escolhem, Enter abre, Esc fecha. */

import { useId, useState, type KeyboardEvent } from 'react'
import { Search, X } from 'lucide-react'

export interface Sugestao {
  id: number
  titulo: string
  detalhe: string
}

interface Props {
  valor: string
  onMudar: (valor: string) => void
  sugestoes: Sugestao[]
  onEscolher: (id: number) => void
  rotulo: string
}

export default function BuscaComSugestoes({ valor, onMudar, sugestoes, onEscolher, rotulo }: Props) {
  const idDaLista = useId()
  const [aberta, setAberta] = useState(false)
  const [marcada, setMarcada] = useState(0)
  const mostrar = aberta && valor.trim() !== '' && sugestoes.length > 0
  const indice = Math.min(marcada, sugestoes.length - 1)

  function escolher(id: number) {
    setAberta(false)
    onEscolher(id)
  }

  function teclar(e: KeyboardEvent<HTMLInputElement>) {
    if (!mostrar) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const passo = e.key === 'ArrowDown' ? 1 : -1
      setMarcada((indice + passo + sugestoes.length) % sugestoes.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      escolher(sugestoes[indice].id)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      setAberta(false)
    }
  }

  return (
    <div className="relative min-w-0 flex-1">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <input
        type="text"
        role="combobox"
        aria-label={rotulo}
        aria-expanded={mostrar}
        aria-controls={idDaLista}
        aria-autocomplete="list"
        aria-activedescendant={mostrar ? `${idDaLista}-${indice}` : undefined}
        autoComplete="off"
        value={valor}
        placeholder={rotulo}
        onChange={(e) => {
          onMudar(e.target.value)
          setAberta(true)
          setMarcada(0)
        }}
        onFocus={() => setAberta(true)}
        onBlur={() => setAberta(false)}
        onKeyDown={teclar}
        className="min-h-10 w-full rounded-lg border border-border bg-background pl-9 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
      />
      {valor && (
        <button
          type="button"
          onClick={() => onMudar('')}
          aria-label="Limpar busca"
          className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
      {mostrar && (
        <ul id={idDaLista} role="listbox" className="absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-lg border border-border bg-card py-1 shadow-xl">
          {sugestoes.map((s, i) => (
            <li
              key={s.id}
              id={`${idDaLista}-${i}`}
              role="option"
              aria-selected={i === indice}
              // mousedown acontece antes do blur: sem isso a lista fecha antes do clique.
              onMouseDown={(e) => {
                e.preventDefault()
                escolher(s.id)
              }}
              onMouseEnter={() => setMarcada(i)}
              className={`cursor-pointer px-3 py-1.5 ${i === indice ? 'bg-accent' : ''}`}
            >
              <span className="block text-sm font-semibold text-foreground dark:text-slate-100">{s.titulo}</span>
              <span className="block text-[11px] text-muted-foreground">{s.detalhe}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
