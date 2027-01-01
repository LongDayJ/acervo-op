'use client'

import { Fragment, createContext, useContext, useMemo, type ReactNode } from 'react'
import { normalizar } from '@/lib/busca'

/** O ícone aparece antes do nome nas descrições. */
export interface TermoLigado {
  nome: string
  icone: ReactNode
}

interface Ligacoes {
  /** Separa o texto deixando os termos conhecidos nas posições ímpares. */
  divisor: RegExp
  termos: Map<string, { icone: ReactNode; abrir: () => void }>
}

const Contexto = createContext<Ligacoes | null>(null)

const escapar = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Termos que viram ligação em qualquer texto lá dentro; cada um abre a própria regra. */
export function LigacoesDoEscudo({ condicoes, acoes, onCondicao, onAcao, children }: {
  condicoes: readonly TermoLigado[]
  acoes: readonly TermoLigado[]
  onCondicao: (nome: string) => void
  onAcao: (nome: string) => void
  children: ReactNode
}) {
  const valor = useMemo<Ligacoes | null>(() => {
    const termos: Ligacoes['termos'] = new Map()
    acoes.forEach(({ nome, icone }) => termos.set(normalizar(nome), { icone, abrir: () => onAcao(nome) }))
    condicoes.forEach(({ nome, icone }) => termos.set(normalizar(nome), { icone, abrir: () => onCondicao(nome) }))
    // Os maiores primeiro, para um nome curto não cortar um comprido.
    const nomes = [...acoes, ...condicoes].map((t) => t.nome).sort((a, b) => b.length - a.length).map(escapar)
    return nomes.length ? { termos, divisor: new RegExp(`(?<!\\p{L})(${nomes.join('|')})(?!\\p{L})`, 'giu') } : null
  }, [condicoes, acoes, onCondicao, onAcao])

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

/** Ícone na linha do texto, antes do nome. */
export const iconeNoTextoCls = 'mr-1 inline-block align-[-3px] text-muted-foreground [&_svg]:size-4'

export const ligacaoCls =
  'rounded-sm text-left text-foreground underline decoration-primary underline-offset-[3px] hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

interface Props {
  texto: string
  /** A própria regra aberta, que não liga para si. */
  fora?: string
}

/** Texto de regra com os termos conhecidos clicáveis. */
export default function TextoComLigacoes({ texto, fora }: Props) {
  const ligacoes = useContext(Contexto)
  if (!ligacoes) return texto
  return texto.split(ligacoes.divisor).map((parte, i) => {
    const id = normalizar(parte)
    const termo = i % 2 === 1 && (fora === undefined || id !== normalizar(fora)) ? ligacoes.termos.get(id) : undefined
    return termo ? (
      <button key={i} type="button" onClick={termo.abrir} className={`${ligacaoCls} whitespace-nowrap`}>
        <span aria-hidden="true" className={iconeNoTextoCls}>{termo.icone}</span>
        {parte}
      </button>
    ) : (
      <Fragment key={i}>{parte}</Fragment>
    )
  })
}
