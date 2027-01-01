'use client'

/** Atrasar a vez e preparar ação (livro básico, p. 86 e 87). Usado na lista do combate e no aviso de turno da ficha. */

import { useState } from 'react'
import type { AcaoDeEspera } from '@/actions/combates'
import type { ParticipanteCombate } from '@/lib/types'

const btn =
  'min-h-8 rounded border border-current/40 px-2.5 text-xs font-semibold hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50'

interface Props {
  /** É a vez deste participante. */
  agindo: boolean
  espera: ParticipanteCombate['espera']
  nome: string
  /** O mestre passa a vez na hora; o jogador entra como próximo, para não cortar quem está agindo. */
  passaAVez: boolean
  ocupado: boolean
  onEspera: (acao: AcaoDeEspera, texto?: string) => void
}

export default function EsperaDoTurno({ agindo, espera, nome, passaAVez, ocupado, onEspera }: Props) {
  const [preparando, setPreparando] = useState(false)
  const [texto, setTexto] = useState('')

  if (espera?.tipo === 'atrasar') {
    return (
      <button
        type="button"
        disabled={ocupado}
        onClick={() => onEspera(passaAVez ? 'agirAgora' : 'agir')}
        aria-label={`${passaAVez ? 'Agir agora' : 'Agir em seguida'}: ${nome}`}
        title="A iniciativa muda para a deste momento, pelo resto do combate"
        className={btn}
      >
        {passaAVez ? 'Agir agora' : 'Agir em seguida'}
      </button>
    )
  }

  if (espera) {
    return (
      <>
        {!agindo && (
          <button
            type="button"
            disabled={ocupado}
            onClick={() => onEspera('agir')}
            aria-label={`Usar a ação preparada de ${nome}`}
            title="A iniciativa passa para logo acima de quem está agindo, pelo resto do combate"
            className={btn}
          >
            Usar ação preparada
          </button>
        )}
        <button type="button" disabled={ocupado} onClick={() => onEspera('cancelar')} aria-label={`Desistir da ação preparada de ${nome}`} className={btn}>
          Desistir
        </button>
      </>
    )
  }

  if (!agindo) return null

  if (preparando) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onEspera('preparar', texto.trim() || undefined)
          setPreparando(false)
          setTexto('')
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setPreparando(false)
        }}
        className="flex w-full flex-wrap items-center gap-1.5"
      >
        <input
          autoFocus
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          maxLength={120}
          placeholder="Ação e gatilho. Ex.: atirar em quem passar pela porta"
          aria-label={`Ação preparada de ${nome} e o gatilho dela`}
          className="h-8 min-w-0 flex-1 basis-48 rounded border border-border bg-background px-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <button type="submit" disabled={ocupado} className={btn}>
          Preparar
        </button>
        <button type="button" onClick={() => setPreparando(false)} className={btn}>
          Cancelar
        </button>
      </form>
    )
  }

  return (
    <>
      <button type="button" disabled={ocupado} onClick={() => onEspera('atrasar')} aria-label={`Atrasar a vez de ${nome}`} title="Ação livre: age mais tarde nesta rodada" className={btn}>
        Atrasar
      </button>
      <button type="button" disabled={ocupado} onClick={() => setPreparando(true)} aria-label={`Preparar uma ação de ${nome}`} title="Ação padrão: guarda uma ação para usar até o próximo turno" className={btn}>
        Preparar ação
      </button>
    </>
  )
}
