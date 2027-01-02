'use client'

import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import FichaAvatarImg from '@/components/ficha/FichaAvatarImg'
import { TELA_COM_COLUNA, useTela } from '@/lib/use-tela'
import type { FichaCampanhaItem, FichaListItem, ResumoFicha } from '@/lib/types'
import { cn } from '@/lib/utils'
import FichaEmColuna, { DetalhesDaFicha } from './FichaEmColuna'
import LiberarNivel from './LiberarNivel'
import { BarrasDoAgente, ClasseENex, Defesa, Morrendo, recursosDaFicha, recursosDoResumo, type Agente } from './RecursosDoAgente'

function montar(f: FichaCampanhaItem, resumo: ResumoFicha | undefined, minha: FichaListItem | undefined): Agente {
  return {
    id: f.id,
    codigo: f.codigo,
    nome: f.nome ?? 'Sem nome',
    donoNome: f.donoNome,
    temAvatar: f.temAvatar,
    aparencia: f.aparenciaTexto,
    classe: f.classe ?? minha?.classe ?? null,
    nex: f.nex ?? minha?.nex ?? null,
    edicaoLiberada: f.mestrePodeEditar ?? false,
    recursos: resumo ? recursosDoResumo(resumo) : minha ? recursosDaFicha(minha) : null,
    defesa: resumo?.defesa ?? null,
    morrendo: resumo?.morrendo ? resumo.turnosMorrendo : null,
    subidas: resumo && !resumo.regraPatente ? resumo.subidasLiberadas : null,
  }
}

export type OrdemDosAgentes = 'nome' | 'jogador' | 'pv' | 'nex'

/** `soMestre`: o jogador não recebe esse número dos outros. */
export const ORDENS: { id: OrdemDosAgentes; rotulo: string; soMestre?: boolean }[] = [
  { id: 'nome', rotulo: 'Nome' },
  { id: 'jogador', rotulo: 'Jogador' },
  { id: 'pv', rotulo: 'Menos PV', soMestre: true },
  { id: 'nex', rotulo: 'Maior NEX', soMestre: true },
]

const porNome = (a: Agente, b: Agente): number => a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true })

/** Parte do PV que resta; sem número vai para o fim. */
const pvQueResta = ({ recursos: r }: Agente): number => (r && r.pvMax > 0 ? r.pv / r.pvMax : 2)

/** Empate cai no nome. */
const COMPARAR: Record<OrdemDosAgentes, (a: Agente, b: Agente) => number> = {
  nome: porNome,
  jogador: (a, b) => a.donoNome.localeCompare(b.donoNome, 'pt-BR') || porNome(a, b),
  pv: (a, b) => pvQueResta(a) - pvQueResta(b) || porNome(a, b),
  nex: (a, b) => (b.nex ?? -1) - (a.nex ?? -1) || porNome(a, b),
}

interface Props {
  fichas: FichaCampanhaItem[]
  resumo: ResumoFicha[]
  /** O jogador só recebe os números das próprias fichas, e eles vêm daqui. */
  minhasFichas: FichaListItem[]
  ordem: OrdemDosAgentes
  cabecalho: React.ReactNode
  aoMudarSubidas: (fichaIds: number[], variacao: 1 | -1) => void
  pending: boolean
}

/** Agentes da campanha. Clicar em um abre a ficha ao lado ou, em tela estreita, embaixo dele. */
export function ListaDeAgentes({ fichas, resumo, minhasFichas, ordem, cabecalho, aoMudarSubidas, pending }: Props) {
  const [aberto, setAberto] = useState<number | null>(null)
  const temColuna = useTela(TELA_COM_COLUNA)

  const resumos = new Map(resumo.map((r) => [r.id, r]))
  const minhas = new Map(minhasFichas.map((f) => [f.id, f]))
  const agentes = fichas.map((f) => montar(f, resumos.get(f.id), minhas.get(f.id))).sort(COMPARAR[ordem])
  const escolhido = agentes.find((a) => a.id === aberto)

  const liberar = (a: Agente) => a.subidas !== null && <LiberarNivel subidas={a.subidas} pending={pending} onMudar={(v) => aoMudarSubidas([a.id], v)} />

  function fechar() {
    setAberto(null)
    document.getElementById(`agente-${aberto}`)?.focus({ preventScroll: true })
  }

  return (
    <div className={cn('grid items-start gap-4', escolhido && 'lg:grid-cols-[minmax(0,1fr)_22rem] 2xl:grid-cols-[minmax(0,1fr)_27rem]')}>
      <div className="min-w-0 space-y-3">
        {cabecalho}
        <ul className="@container divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {agentes.map((a) => {
            const on = a.id === escolhido?.id
            return (
              <li key={a.id}>
                <div
                  className={cn(
                    'relative grid grid-cols-[3.5rem_minmax(0,1fr)_3rem_1rem] items-center gap-3 px-4 py-3.5 transition-colors @lg:grid-cols-[3.5rem_minmax(7.5rem,1fr)_minmax(10rem,1.5fr)_3rem_1rem]',
                    on ? 'bg-primary/15' : 'hover:bg-accent/40',
                  )}
                >
                  <FichaAvatarImg fichaId={a.id} temAvatar={a.temAvatar} nome={a.nome} size={56} />
                  <div className="min-w-0">
                    <button
                      id={`agente-${a.id}`}
                      type="button"
                      aria-expanded={on}
                      onClick={() => setAberto(on ? null : a.id)}
                      className="max-w-full break-words text-left font-semibold leading-snug text-foreground after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring"
                    >
                      {a.nome}
                    </button>
                    <ClasseENex agente={a} />
                    <p className="text-sm text-muted-foreground">
                      {a.donoNome}
                      {a.edicaoLiberada && ' · edição liberada'}
                      {!!a.subidas && ` · ${a.subidas === 1 ? '1 nível liberado' : `${a.subidas} níveis liberados`}`}
                      {a.morrendo !== null && <> <Morrendo turnos={a.morrendo} /></>}
                    </p>
                  </div>
                  <div className="col-span-full row-start-2 min-w-0 empty:hidden @lg:col-auto @lg:row-auto @lg:empty:block">
                    {a.recursos ? <BarrasDoAgente recursos={a.recursos} /> : a.aparencia && <p className="line-clamp-2 text-sm text-muted-foreground">{a.aparencia}</p>}
                  </div>
                  <div>{a.defesa !== null && <Defesa valor={a.defesa} />}</div>
                  <ChevronRight aria-hidden="true" className={cn('size-4 text-muted-foreground transition-transform', on && !temColuna && 'rotate-90')} />
                </div>
                {on && !temColuna && (
                  <div className="space-y-4 border-t border-border p-4">
                    {liberar(a)}
                    <DetalhesDaFicha agente={a} comBotao />
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </div>
      {escolhido && temColuna && <FichaEmColuna key={escolhido.id} agente={escolhido} onFechar={fechar} acoes={liberar(escolhido)} />}
    </div>
  )
}
