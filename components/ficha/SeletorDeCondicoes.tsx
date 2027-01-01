'use client'

/** Grade de condições para marcar: um toque adiciona; a regra da apontada aparece embaixo. */

import { useState } from 'react'
import { Search } from 'lucide-react'
import GradeDeCondicoes, { SelosDaCondicao, agruparCondicoes, type OpcaoDeCondicao } from './GradeDeCondicoes'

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
  const grupos = agruparCondicoes(opcoes.filter((o) => !ativas.has(semAcento(o.nome)) && semAcento(o.nome).includes(busca)))
  const detalhe = grupos.flatMap((g) => g.itens).find((o) => o.nome === apontada) ?? (busca ? grupos[0]?.itens[0] : undefined)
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
        <GradeDeCondicoes grupos={grupos} onEscolher={onEscolher} onApontar={setApontada} />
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
              <SelosDaCondicao selos={detalhe.selos} />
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
