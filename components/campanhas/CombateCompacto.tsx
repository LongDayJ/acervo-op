'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { moverTurno } from '@/actions/combates'
import { btnGhost, btnPrimary } from '@/components/ui-classes'
import { buscarCombates, comTurnoMovido, condicoesQueAcabaram, estaSurpreendido, soDoJogador } from '@/lib/combate-da-ficha'
import { repetirComAbaVisivel } from '@/lib/repetir-com-aba-visivel'
import { comQueda } from '@/lib/sem-conexao'
import type { Combate, ParticipanteCombate } from '@/lib/types'
import { cn } from '@/lib/utils'
import { useAtalhoDeTurno } from './useAtalhoDeTurno'

const ATUALIZAR_COMBATE_MS = 8000

/** O que o mestre precisa lembrar de cada um, em uma linha. */
function detalhes(combate: Combate, p: ParticipanteCombate, ehMestre: boolean): string {
  const condicoes = [...p.condicoes, ...soDoJogador(p)]
  return [
    ehMestre && p.pvMax > 0 && `${p.pvAtual}/${p.pvMax} PV`,
    p.morrendo && `morrendo ${p.turnosMorrendo ?? 0} de 3`,
    p.oculto && 'oculto',
    estaSurpreendido(combate, p) && 'surpreendido',
    p.espera && (p.espera.tipo === 'atrasar' ? 'atrasou' : 'preparou ação'),
    ...condicoes,
  ]
    .filter(Boolean)
    .join(' · ')
}

/** Combate ativo da campanha: ordem de iniciativa e, para o mestre, a passagem do turno. */
export default function CombateCompacto({ campanhaId, ehMestre, onAbrirCombates }: { campanhaId: number; ehMestre: boolean; onAbrirCombates: () => void }) {
  const [combates, setCombates] = useState<Combate[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  /** Condições que venceram na última passagem de turno. */
  const [acabaram, setAcabaram] = useState<string | null>(null)
  /** Conta os turnos movidos aqui: uma consulta que saiu antes chega velha. */
  const movidos = useRef(0)

  const carregar = useCallback(async () => {
    const antes = movidos.current
    const lista = await buscarCombates(campanhaId).catch(() => null)
    if (antes !== movidos.current) return
    if (!lista) return setErro('Não foi possível buscar o combate')
    setErro(null)
    setCombates(lista)
  }, [campanhaId])

  useEffect(() => {
    void carregar()
    return repetirComAbaVisivel(() => void carregar(), ATUALIZAR_COMBATE_MS)
  }, [carregar])

  const combate = combates?.find((c) => c.ativo) ?? null
  const emAndamento = combate?.iniciado ?? false

  async function mover(passo: 1 | -1) {
    if (!combate || ocupado) return
    const trocar = (novo: Combate) => setCombates((lista) => lista?.map((c) => (c.id === novo.id ? novo : c)) ?? null)
    movidos.current++
    setOcupado(true)
    trocar(comTurnoMovido(combate, passo))
    const r = await comQueda(moverTurno(campanhaId, combate.id, passo))
    movidos.current++
    setOcupado(false)
    if (r.ok) {
      setAcabaram(passo === 1 ? condicoesQueAcabaram(combate, r.data) : null)
      return trocar(r.data)
    }
    trocar(combate)
    setErro(r.error)
  }

  useAtalhoDeTurno(ehMestre && emAndamento, (passo) => void mover(passo))

  return (
    <section className="overflow-hidden rounded-lg border border-border bg-card" aria-label="Combate">
      <div className="flex flex-wrap items-center justify-between gap-2 p-4">
        <div className="min-w-0">
          <h2 className="break-words font-titulo text-lg font-bold leading-tight text-foreground">{combate?.nome ?? 'Combate'}</h2>
          <p className="text-sm text-muted-foreground">
            {combate ? (emAndamento ? `Rodada ${combate.rodada}` : 'Preparando') : combates ? 'Nenhum em andamento' : erro ? 'Não carregou' : 'Carregando…'}
          </p>
        </div>
        {ehMestre && emAndamento ? (
          <div className="flex w-full gap-2">
            <button type="button" className={`${btnGhost} px-3`} disabled={ocupado} aria-label="Voltar um turno" title="Voltar um turno (Shift + N)" onClick={() => void mover(-1)}>
              ←
            </button>
            <button type="button" className={`${btnPrimary} flex-1`} disabled={ocupado} title="Passar o turno (N)" onClick={() => void mover(1)}>
              Próximo turno
            </button>
          </div>
        ) : (
          <button type="button" className={`${btnGhost} px-3`} onClick={onAbrirCombates}>
            Abrir combates
          </button>
        )}
      </div>
      {erro && <p role="alert" className="px-4 pb-3 text-sm text-destructive">{erro}</p>}
      <p role="status" className="px-4 pb-3 text-sm text-foreground empty:hidden">{acabaram && `Acabou: ${acabaram}`}</p>
      {combate && combate.participantes.length > 0 && (
        <ol aria-label="Ordem de iniciativa" className="max-h-[26rem] overflow-y-auto">
          {combate.participantes.map((p, i) => {
            const naVez = emAndamento && i === combate.turnoAtual
            const caido = p.pvMax > 0 && p.pvAtual <= 0
            const resto = detalhes(combate, p, ehMestre)
            return (
              <li
                key={p.id}
                aria-current={naVez ? 'step' : undefined}
                className={cn('flex gap-3 border-t border-border px-4 py-2.5 text-sm', naVez && 'bg-primary/15')}
              >
                <span className="w-6 shrink-0 text-right tabular-nums text-muted-foreground">{p.semIniciativa ? '—' : p.iniciativa}</span>
                <span className="min-w-0">
                  <span className={cn('block break-words text-foreground', naVez && 'font-semibold', caido && 'line-through opacity-70')}>{p.nome}</span>
                  {resto && <span className="block break-words text-xs text-muted-foreground">{resto}</span>}
                </span>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
