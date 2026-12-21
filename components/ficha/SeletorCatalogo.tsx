'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import type { ActionResult } from '@/lib/api'
import type { ItemCatalogo } from '@/actions/catalogo'

interface Props {
  titulo: string
  carregar: () => Promise<ActionResult<ItemCatalogo[]>>
  /** Quais itens do catálogo entram neste seletor. */
  filtro: (i: ItemCatalogo) => boolean
  /** Grupo de filtro rápido de cada item (tipo do poder, elemento...). */
  grupo: (i: ItemCatalogo) => string
  /** Nomes que a ficha já tem, para marcar como adicionados. */
  jaTem: (i: ItemCatalogo) => boolean
  onEscolher: (i: ItemCatalogo) => void
  onFechar: () => void
}

const LIMITE_DA_LISTA = 100

/**
 * Modal para escolher itens do acervo do site (poderes). A lista é baixada ao abrir. Dá para
 * adicionar vários sem fechar; o que a ficha já tem aparece marcado.
 */
export default function SeletorCatalogo({ titulo, carregar, filtro, grupo, jaTem, onEscolher, onFechar }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [lista, setLista] = useState<ItemCatalogo[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [termo, setTermo] = useState('')
  const [grupoAtivo, setGrupoAtivo] = useState<string | null>(null)
  const [aberto, setAberto] = useState<string | null>(null)

  useEffect(() => {
    const el = ref.current
    if (el && !el.open) el.showModal()
  }, [])

  useEffect(() => {
    let vivo = true
    carregar().then((r) => {
      if (!vivo) return
      if (r.ok) setLista(r.data.filter(filtro))
      else setErro(r.error)
    })
    return () => {
      vivo = false
    }
    // O filtro e o carregador não mudam enquanto o modal está aberto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const grupos = useMemo(() => {
    const nomes = new Set<string>()
    lista?.forEach((i) => nomes.add(grupo(i)))
    return [...nomes].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }, [lista, grupo])

  const visiveis = useMemo(() => {
    if (!lista) return []
    const t = termo.trim().toLowerCase()
    return lista
      .filter((i) => (!grupoAtivo || grupo(i) === grupoAtivo) && (!t || `${i.nome} ${i.descricao}`.toLowerCase().includes(t)))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  }, [lista, termo, grupoAtivo, grupo])

  return (
    <dialog
      ref={ref}
      onClose={onFechar}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close()
      }}
      aria-labelledby="seletor-titulo"
      className="m-auto max-h-[85vh] w-[min(40rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-lg border border-border bg-card p-0 text-foreground open:flex backdrop:bg-black/60"
    >
      <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <h2 id="seletor-titulo" className="text-base font-semibold">
          {titulo}
        </h2>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Fechar"
          className="flex h-9 w-9 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          ✕
        </button>
      </header>

      <div className="space-y-2 border-b border-border px-4 py-3">
        <input
          type="search"
          autoFocus
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
          placeholder="Buscar pelo nome ou pela descrição"
          aria-label="Buscar no acervo"
          className="min-h-10 w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
        {grupos.length > 1 && (
          <div role="group" aria-label="Filtrar por grupo" className="flex flex-wrap gap-1.5">
            {[null, ...grupos].map((g) => (
              <button
                key={g ?? 'todos'}
                type="button"
                aria-pressed={grupoAtivo === g}
                onClick={() => setGrupoAtivo(g)}
                className={`rounded-full border px-3 py-1 text-xs ${
                  grupoAtivo === g ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground hover:bg-accent hover:text-foreground'
                }`}
              >
                {g ?? 'Todos'}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {erro && <p role="alert" className="text-sm text-destructive">{erro} Use o formulário da seção para digitar à mão.</p>}
        {!lista && !erro && <p className="text-sm text-muted-foreground">Carregando o acervo…</p>}
        {lista && visiveis.length === 0 && <p className="text-sm text-muted-foreground">Nada encontrado com esse filtro.</p>}
        <ul className="space-y-2">
          {visiveis.slice(0, LIMITE_DA_LISTA).map((i) => {
            const chave = `${i.nome}-${i.rotulo}-${i.elemento ?? ''}`
            const ja = jaTem(i)
            const expandido = aberto === chave
            return (
              <li key={chave} className="rounded border border-border bg-background p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">{i.nome}</p>
                    <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                      {i.rotulo}
                      {i.elemento ? ` · ${i.elemento}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={ja}
                    onClick={() => onEscolher(i)}
                    className="min-h-9 shrink-0 rounded bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:bg-muted disabled:text-muted-foreground"
                  >
                    {ja ? 'Já tem ✓' : 'Adicionar'}
                  </button>
                </div>
                {i.descricao && (
                  <button
                    type="button"
                    onClick={() => setAberto(expandido ? null : chave)}
                    aria-expanded={expandido}
                    className={`mt-2 block w-full text-left text-xs text-muted-foreground ${expandido ? '' : 'line-clamp-3'}`}
                  >
                    {i.descricao}
                  </button>
                )}
              </li>
            )
          })}
        </ul>
        {visiveis.length > LIMITE_DA_LISTA && (
          <p className="mt-3 text-center text-xs text-muted-foreground">
            Mostrando {LIMITE_DA_LISTA} de {visiveis.length}. Use a busca ou os grupos para achar o resto.
          </p>
        )}
      </div>

      <footer className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-muted-foreground">
        <span>{lista ? `${visiveis.length} no acervo` : ''}</span>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          className="min-h-9 rounded border border-border px-4 text-sm text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Concluir
        </button>
      </footer>
    </dialog>
  )
}
