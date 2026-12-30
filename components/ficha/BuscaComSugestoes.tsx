'use client'

/** Campo de busca com lista suspensa: setas escolhem, Enter abre, Esc fecha. */

import { Fragment, useEffect, useId, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Search, X } from 'lucide-react'

export interface Sugestao {
  id: number
  titulo: string
  detalhe: string
  icone?: ReactNode
  /** Valores alinhados em colunas, na ordem de `colunas`; null = vazio. */
  valores?: (string | null)[]
  /** Título do bloco; aparece quando muda em relação à sugestão anterior. */
  grupo?: string
}

interface Props {
  valor: string
  onMudar: (valor: string) => void
  sugestoes: Sugestao[]
  onEscolher: (id: number) => void
  rotulo: string
  /** Mostra a lista ao tocar no campo, antes de digitar. */
  abreVazio?: boolean
  /** Uma linha por opção; o detalhe só da marcada, num rodapé. */
  compacta?: boolean
  /** Já nasce em foco, para campos que aparecem a pedido. */
  focarAoMontar?: boolean
  /** Texto de exemplo, quando não é o próprio rótulo. */
  exemplo?: string
  /** O formulário em volta não envia com o campo vazio. */
  obrigatorio?: boolean
  /** Nomes das colunas de `valores`, mostrados no título do bloco que as tem. */
  colunas?: string[]
}

export default function BuscaComSugestoes({ valor, onMudar, sugestoes, onEscolher, rotulo, abreVazio = false, compacta = false, focarAoMontar = false, colunas, exemplo, obrigatorio }: Props) {
  const idDaLista = useId()
  const [aberta, setAberta] = useState(false)
  const [marcada, setMarcada] = useState(0)
  const mostrar = aberta && (abreVazio || valor.trim() !== '') && sugestoes.length > 0
  const indice = Math.min(marcada, sugestoes.length - 1)

  // Com as setas, a opção marcada pode ficar fora da parte visível da lista.
  useEffect(() => {
    if (mostrar) document.getElementById(`${idDaLista}-${indice}`)?.scrollIntoView({ block: 'nearest' })
  }, [mostrar, indice, idDaLista])

  function escolher(id: number) {
    setAberta(false)
    onEscolher(id)
  }

  function teclar(e: KeyboardEvent<HTMLInputElement>) {
    // Depois de escolher ou de um Esc o foco fica no campo: a seta reabre.
    if (!mostrar) {
      if (e.key === 'ArrowDown') setAberta(true)
      return
    }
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
        autoFocus={focarAoMontar}
        aria-label={rotulo}
        aria-expanded={mostrar}
        aria-controls={idDaLista}
        aria-autocomplete="list"
        aria-activedescendant={mostrar ? `${idDaLista}-${indice}` : undefined}
        autoComplete="off"
        value={valor}
        placeholder={exemplo ?? rotulo}
        required={obrigatorio}
        onChange={(e) => {
          onMudar(e.target.value)
          setAberta(true)
          setMarcada(0)
        }}
        onFocus={() => setAberta(true)}
        onClick={() => setAberta(true)}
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
        <div className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-lg border border-border bg-card shadow-xl">
          {/* mousedown acontece antes do blur: sem isso, arrastar a barra de rolagem fecharia a lista. */}
          <ul id={idDaLista} role="listbox" onMouseDown={(e) => e.preventDefault()} className="max-h-80 overflow-y-auto pb-1">
            {sugestoes.map((s, i) => (
              <Fragment key={s.id}>
                {s.grupo && s.grupo !== sugestoes[i - 1]?.grupo && (
                  <li role="presentation" className="sticky top-0 z-10 flex items-end gap-2 border-b border-border bg-card px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    <span className="flex-1">{s.grupo}</span>
                    {s.valores && colunas?.map((nome) => (
                      <span key={nome} className="w-12 text-right">
                        {nome}
                      </span>
                    ))}
                  </li>
                )}
                <li
                  id={`${idDaLista}-${i}`}
                  role="option"
                  aria-selected={i === indice}
                  onMouseDown={(e) => {
                    e.preventDefault()
                    escolher(s.id)
                  }}
                  onMouseEnter={() => setMarcada(i)}
                  className={`cursor-pointer px-3 py-1.5 ${i === indice ? 'bg-accent' : ''}`}
                >
                  <span className="flex items-center gap-2">
                    {s.icone}
                    <span className="min-w-0 flex-1 text-sm font-semibold text-foreground dark:text-slate-100">{s.titulo}</span>
                    {s.valores?.map((valor, coluna) => (
                      <span key={coluna} className="w-12 shrink-0 text-right text-xs font-bold tabular-nums text-amber-700 dark:text-amber-400">
                        {valor && <span className="sr-only">{colunas?.[coluna]} </span>}
                        {valor ?? <span aria-hidden="true" className="font-normal text-muted-foreground/40">·</span>}
                      </span>
                    ))}
                  </span>
                  <span className={compacta ? 'sr-only' : 'line-clamp-2 text-[11px] text-muted-foreground'}>{s.detalhe}</span>
                </li>
              </Fragment>
            ))}
          </ul>
          {compacta && sugestoes[indice].detalhe && (
            // Fica abaixo da lista: mudar de tamanho não desloca as opções.
            <div aria-hidden="true" className="border-t border-border bg-background px-3 py-2">
              <p className="line-clamp-4 text-[11px] leading-[1.15rem] text-muted-foreground">{sugestoes[indice].detalhe}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
