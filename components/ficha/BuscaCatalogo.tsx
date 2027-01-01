'use client'

import { combina } from '@/lib/busca'
import { useEffect, useMemo, useState } from 'react'
import type { ActionResult } from '@/lib/api'
import type { ItemCatalogo } from '@/actions/catalogo'

interface Props {
  carregar: () => Promise<ActionResult<ItemCatalogo[]>>
  /** Filtro opcional (ex.: só rituais do círculo da seção). */
  filtro?: (i: ItemCatalogo) => boolean
  onEscolher: (i: ItemCatalogo) => void
  placeholder: string
}

const MAX = 8

/**
 * Busca no catálogo do site para preencher o item sem digitar. Só baixa a lista na primeira vez
 * que o campo recebe foco; se falhar, o formulário manual ao lado continua valendo.
 */
export default function BuscaCatalogo({ carregar, filtro, onEscolher, placeholder }: Props) {
  const [lista, setLista] = useState<ItemCatalogo[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [pediu, setPediu] = useState(false)
  const [termo, setTermo] = useState('')

  useEffect(() => {
    if (!pediu || lista) return
    let vivo = true
    carregar().then((r) => {
      if (!vivo) return
      if (r.ok) setLista(r.data)
      else setErro(r.error)
    })
    return () => {
      vivo = false
    }
  }, [pediu, lista, carregar])

  const achados = useMemo(() => {
    const t = termo.trim()
    if (!lista || t.length < 2) return []
    return lista.filter((i) => (!filtro || filtro(i)) && combina([i.nome], t)).slice(0, MAX)
  }, [lista, termo, filtro])

  return (
    <div className="relative">
      <input
        type="search"
        value={termo}
        onFocus={() => setPediu(true)}
        onChange={(e) => setTermo(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        autoComplete="off"
        className="min-h-9 w-full rounded border border-border bg-background px-2 py-1 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
      />
      {erro && <p role="alert" className="mt-1 text-xs text-destructive">{erro} Use o formulário abaixo.</p>}
      {pediu && !lista && !erro && <p className="mt-1 text-xs text-muted-foreground">Carregando catálogo…</p>}
      {termo.trim().length >= 2 && lista && achados.length === 0 && (
        <p className="mt-1 text-xs text-muted-foreground">Nada encontrado no catálogo.</p>
      )}
      {achados.length > 0 && (
        <ul className="absolute left-0 right-0 z-20 mt-1 max-h-64 overflow-auto rounded border border-border bg-popover shadow-lg">
          {achados.map((i) => (
            <li key={`${i.nome}-${i.rotulo}`}>
              <button
                type="button"
                onClick={() => {
                  onEscolher(i)
                  setTermo('')
                }}
                className="flex min-h-10 w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-sm hover:bg-accent"
              >
                <span className="min-w-0 truncate">{i.nome}</span>
                <span className="shrink-0 text-[11px] uppercase text-muted-foreground">{i.rotulo}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
