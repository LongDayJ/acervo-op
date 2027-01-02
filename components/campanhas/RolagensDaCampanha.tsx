'use client'

import { useEffect, useState } from 'react'
import { critico, detalhe, titulo } from '@/components/ficha/RollToast'
import { btnGhost, inputCls } from '@/components/ui-classes'
import { repetirComAbaVisivel } from '@/lib/repetir-com-aba-visivel'
import type { FichaCampanhaItem, RolagemDaCampanha } from '@/lib/types'
import { cn } from '@/lib/utils'

const ATUALIZAR_ROLAGENS_MS = 5000
/** Quantas a API manda por vez (rolagens.service.ts): página cheia = pode haver mais. */
const POR_PAGINA = 50

const COR_DO_TOTAL = { acerto: 'text-emerald-700 dark:text-emerald-400', falha: 'text-red-700 dark:text-red-300' } as const
const TEXTO_DO_CRITICO = { acerto: '20 natural', falha: '1 natural' } as const

/** Nulo = falhou. */
async function buscarRolagens(campanhaId: number, filtro: { fichaId: number | null; antes?: number; depois?: number }): Promise<RolagemDaCampanha[] | null> {
  const busca = new URLSearchParams()
  for (const [nome, valor] of Object.entries(filtro)) if (typeof valor === 'number') busca.set(nome, String(valor))
  const res = await fetch(`/api/campanhas/${campanhaId}/rolagens?${busca}`, { cache: 'no-store' }).catch(() => null)
  return res?.ok ? ((await res.json()) as RolagemDaCampanha[]) : null
}

/** "21:34" hoje; "01/01 21:34" nos outros dias. */
function quando(iso: string): string {
  const data = new Date(iso)
  const hora = data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  if (data.toDateString() === new Date().toDateString()) return hora
  return `${data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} ${hora}`
}

function Linha({ rolagem, comNome }: { rolagem: RolagemDaCampanha; comNome: boolean }) {
  const { resultado, fichaNome, peloMestre, createdAt } = rolagem
  const tipo = critico(resultado)
  const resto = [detalhe(resultado), tipo && TEXTO_DO_CRITICO[tipo], peloMestre && 'pelo mestre'].filter(Boolean).join(' · ')
  return (
    <li className="flex items-center gap-3 border-t border-border px-4 py-2.5 text-sm">
      <div className="min-w-0 flex-1">
        <p className="break-words text-foreground">
          {comNome && <strong className="font-semibold">{fichaNome?.trim() || 'Sem nome'}: </strong>}
          {titulo(resultado)}
        </p>
        <p className="break-words text-xs text-muted-foreground">
          <time dateTime={createdAt}>{quando(createdAt)}</time> · {resto}
        </p>
      </div>
      <span aria-label={`Total ${resultado.total}`} className={cn('shrink-0 text-xl font-bold tabular-nums', tipo ? COR_DO_TOTAL[tipo] : 'text-foreground')}>
        {resultado.total}
      </span>
    </li>
  )
}

function Lista({ campanhaId, fichaId, comNome, altura }: { campanhaId: number; fichaId: number | null; comNome: boolean; altura: string }) {
  const [rolagens, setRolagens] = useState<RolagemDaCampanha[] | null>(null)
  const [temMais, setTemMais] = useState(false)
  const [buscandoMais, setBuscandoMais] = useState(false)
  const [erro, setErro] = useState(false)

  useEffect(() => {
    let vivo = true
    let ocupado = false
    /** Última que já está na tela; indefinido = a primeira busca ainda não voltou. */
    let ultima: number | undefined

    async function atualizar() {
      if (ocupado) return
      ocupado = true
      const novas = await buscarRolagens(campanhaId, { fichaId, depois: ultima })
      ocupado = false
      if (!vivo) return
      setErro(novas === null)
      if (!novas) return
      const cheia = novas.length === POR_PAGINA
      // Página cheia de novidades: pode faltar rolagem entre elas e a lista, que recomeça daqui.
      if (ultima === undefined || cheia) {
        setRolagens(novas)
        setTemMais(cheia)
      } else if (novas.length > 0) {
        setRolagens((atuais) => [...novas, ...(atuais ?? [])])
      }
      ultima = novas[0]?.id ?? ultima ?? 0
    }

    void atualizar()
    const parar = repetirComAbaVisivel(() => void atualizar(), ATUALIZAR_ROLAGENS_MS)
    return () => {
      vivo = false
      parar()
    }
  }, [campanhaId, fichaId])

  async function buscarMais() {
    const antes = rolagens?.at(-1)?.id
    if (antes === undefined) return
    setBuscandoMais(true)
    const antigas = await buscarRolagens(campanhaId, { fichaId, antes })
    setBuscandoMais(false)
    setErro(antigas === null)
    if (!antigas) return
    // A lista pode ter recomeçado enquanto isto vinha: aí as antigas não encaixam mais.
    setRolagens((atuais) => (atuais?.at(-1)?.id === antes ? [...atuais, ...antigas] : atuais))
    setTemMais(antigas.length === POR_PAGINA)
  }

  return (
    <>
      {erro && <p role="alert" className="px-4 pb-3 text-sm text-destructive">Não foi possível buscar as rolagens.</p>}
      {!rolagens && !erro && <p role="status" className="px-4 pb-4 text-sm text-muted-foreground">Carregando…</p>}
      {rolagens?.length === 0 && <p className="px-4 pb-4 text-sm text-muted-foreground">Nenhuma rolagem ainda. As feitas na ficha aparecem aqui.</p>}
      {rolagens && rolagens.length > 0 && (
        <div tabIndex={0} role="group" aria-label="Lista de rolagens" className={cn('overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring', altura)}>
          <ol>
            {rolagens.map((r) => (
              <Linha key={r.id} rolagem={r} comNome={comNome} />
            ))}
          </ol>
          {temMais && (
            <div className="border-t border-border p-3">
              <button type="button" className={`${btnGhost} w-full`} disabled={buscandoMais} onClick={() => void buscarMais()}>
                {buscandoMais ? 'Buscando…' : 'Ver mais antigas'}
              </button>
            </div>
          )}
        </div>
      )}
    </>
  )
}

interface Props {
  campanhaId: number
  ehMestre: boolean
  fichas: FichaCampanhaItem[]
  userId: number
  /** Altura máxima da lista, que rola por dentro. */
  altura?: string
}

/** Rolagens feitas nas fichas da campanha: o mestre vê todas e o jogador, só as suas. */
export default function RolagensDaCampanha({ campanhaId, ehMestre, fichas, userId, altura = 'max-h-96' }: Props) {
  const [escolhida, setEscolhida] = useState<number | null>(null)
  const visiveis = ehMestre ? fichas : fichas.filter((f) => f.donoId === userId)
  // A ficha escolhida pode sair da campanha.
  const fichaId = visiveis.some((f) => f.id === escolhida) ? escolhida : null
  const varias = visiveis.length > 1

  return (
    <section aria-label="Rolagens" className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 p-4">
        <div className="min-w-0">
          <h2 className="font-titulo text-lg font-bold leading-tight text-foreground">{ehMestre ? 'Rolagens' : 'Suas rolagens'}</h2>
          {!ehMestre && <p className="text-sm text-muted-foreground">O mestre também vê.</p>}
        </div>
        {varias && (
          <select aria-label="De quem" value={fichaId ?? ''} onChange={(e) => setEscolhida(e.target.value ? Number(e.target.value) : null)} className={`${inputCls} min-w-0 max-w-44`}>
            <option value="">Todos</option>
            {visiveis.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nome?.trim() || 'Sem nome'}
              </option>
            ))}
          </select>
        )}
      </div>
      <Lista key={`${campanhaId}:${fichaId ?? 'todos'}`} campanhaId={campanhaId} fichaId={fichaId} comNome={varias && fichaId === null} altura={altura} />
    </section>
  )
}
