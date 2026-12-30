'use client'

/** Grade de condições para marcar: um toque adiciona; a regra da apontada aparece embaixo. */

import { useState } from 'react'
import { Search } from 'lucide-react'
import { selosDaCondicao } from '@/lib/condicoes-efeitos'
import IconeDeTipo from './IconeDeTipo'

export interface OpcaoDeCondicao {
  nome: string
  descricao: string
  tipo: string | null
}

interface Props {
  opcoes: OpcaoDeCondicao[]
  /** Nomes já marcados, sem acento e em minúsculas. */
  ativas: Set<string>
  onEscolher: (nome: string) => void
  onAnotar: (texto: string) => void
  onFechar: () => void
  maxTexto: number
}

export const semAcento = (v: string) => v.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export default function SeletorDeCondicoes({ opcoes, ativas, onEscolher, onAnotar, onFechar, maxTexto }: Props) {
  const [texto, setTexto] = useState('')
  const [apontada, setApontada] = useState<string | null>(null)

  const digitado = texto.trim()
  const busca = semAcento(digitado)
  const visiveis = opcoes
    .filter((o) => !ativas.has(semAcento(o.nome)) && semAcento(o.nome).includes(busca))
    .map((o) => ({ ...o, selos: selosDaCondicao(o.nome) }))
  const grupos = [
    { titulo: 'Mexem nos números', itens: visiveis.filter((o) => o.selos.length > 0) },
    { titulo: 'Só texto', itens: visiveis.filter((o) => o.selos.length === 0) },
  ].filter((g) => g.itens.length > 0)
  const detalhe = visiveis.find((o) => o.nome === apontada) ?? (busca ? grupos[0]?.itens[0] : undefined)
  const podeAnotar = busca !== '' && !ativas.has(busca) && !opcoes.some((o) => semAcento(o.nome) === busca)

  function enviar(e: React.FormEvent) {
    e.preventDefault()
    // Enter pega a primeira da busca; sem nenhuma, vira anotação livre.
    const primeira = busca ? grupos[0]?.itens[0] : undefined
    if (primeira) onEscolher(primeira.nome)
    else if (podeAnotar) onAnotar(digitado)
  }

  return (
    <div
      className="border border-border bg-card"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onFechar()
      }}
    >
      <form onSubmit={enviar} className="relative border-b border-border">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          autoFocus
          value={texto}
          maxLength={maxTexto}
          onChange={(e) => {
            setTexto(e.target.value)
            setApontada(null)
          }}
          aria-label="Buscar condição ou anotar efeito"
          placeholder="Buscar ou anotar…"
          className="min-h-10 w-full bg-transparent pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-inset focus:ring-ring"
        />
      </form>

      <div className="max-h-72 overflow-y-auto p-2">
        {grupos.map((g) => (
          <div key={g.titulo} className="mb-2 last:mb-0">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{g.titulo}</p>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-1.5">
              {g.itens.map((o) => (
                <li key={o.nome}>
                  <button
                    type="button"
                    onClick={() => onEscolher(o.nome)}
                    onMouseEnter={() => setApontada(o.nome)}
                    onFocus={() => setApontada(o.nome)}
                    aria-label={[o.nome, ...o.selos].join(', ')}
                    className={`flex h-full w-full flex-col items-center gap-1 rounded border px-1 py-1.5 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:h-8 [&_svg]:w-8 ${
                      o.selos.length > 0 ? 'border-amber-500/60' : 'border-border'
                    }`}
                  >
                    <IconeDeTipo nome={o.nome} tipo={o.tipo} />
                    <span className="w-full break-words text-center text-[10px] leading-tight text-foreground">{o.nome}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {podeAnotar && (
          <button
            type="button"
            onClick={() => onAnotar(digitado)}
            className="w-full rounded border border-dashed border-border px-2 py-1.5 text-left text-xs text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Anotar “{digitado}” <span className="text-muted-foreground">— só neste navegador</span>
          </button>
        )}
        {grupos.length === 0 && !podeAnotar && <p className="text-xs text-muted-foreground">Essa já está marcada.</p>}
      </div>

      {/* Altura fixa: apontar outra condição não faz a ficha pular. */}
      <div className="h-24 overflow-hidden border-t border-border bg-background px-3 py-2 text-[11px] text-muted-foreground" aria-live="polite">
        {detalhe ? (
          <>
            <p className="flex flex-wrap items-center gap-1">
              <b className="text-xs text-foreground">{detalhe.nome}</b>
              {detalhe.selos.map((selo) => (
                <span key={selo} className="rounded bg-amber-500/20 px-1 text-[10px] font-bold text-amber-700 dark:text-amber-400">
                  {selo}
                </span>
              ))}
            </p>
            <p className="mt-1 line-clamp-3 leading-relaxed">{detalhe.descricao}</p>
          </>
        ) : (
          <p>Toque num ícone para marcar.</p>
        )}
      </div>
    </div>
  )
}
