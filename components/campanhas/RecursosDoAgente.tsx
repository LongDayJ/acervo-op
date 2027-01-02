import { corDaClasse } from '@/components/ui-classes'
import { cn } from '@/lib/utils'
import { usaDeterminacao, valorDoRecurso } from '@/lib/ficha-rules'
import type { FichaListItem, ResumoFicha } from '@/lib/types'

export interface Recursos {
  pv: number
  pvMax: number
  /** PE, ou PD para quem joga sem Sanidade. */
  pe: number
  peMax: number
  /** Nulo = joga com PD, sem barra de Sanidade. */
  san: { atual: number; max: number } | null
}

export interface Agente {
  id: number
  codigo: string
  nome: string
  donoNome: string
  temAvatar: boolean
  aparencia: string | null
  classe: string | null
  nex: number | null
  edicaoLiberada: boolean
  /** Nulo = ficha de outro jogador, ou resumo que não carregou. */
  recursos: Recursos | null
  /** Só o mestre recebe na lista. */
  defesa: number | null
  /** Turnos morrendo; nulo = não está. */
  morrendo: number | null
  /** Níveis liberados e ainda não subidos. Nulo = quem vê não é o mestre, ou a ficha não sobe por nível. */
  subidas: number | null
}

export const recursosDoResumo = (r: ResumoFicha): Recursos => ({
  pv: r.pvAtual ?? r.pvMax,
  pvMax: r.pvMax,
  pe: r.peAtual ?? r.peMax,
  peMax: r.peMax,
  san: usaDeterminacao(r) ? null : { atual: r.sanAtual, max: r.sanMax },
})

type CamposDaFicha = Pick<FichaListItem, 'pvAtual' | 'pvMax' | 'peAtual' | 'peMax' | 'sanMax' | 'sanPerdida' | 'regraSemSanidade' | 'regraPatente'>

export const recursosDaFicha = (f: CamposDaFicha): Recursos => ({
  pv: valorDoRecurso(f, 'pv'),
  pvMax: f.pvMax,
  pe: valorDoRecurso(f, 'pe'),
  peMax: f.peMax,
  san: usaDeterminacao(f) ? null : { atual: valorDoRecurso(f, 'san'), max: f.sanMax },
})

function Barra({ sigla, atual, max, cor }: { sigla: string; atual: number; max: number; cor: string }) {
  const parte = max > 0 ? Math.min(1, Math.max(0, atual / max)) : 0
  return (
    <p className="flex items-center gap-2 text-sm">
      <span className="w-8 shrink-0 text-muted-foreground">{sigla}</span>
      <span aria-hidden="true" className="h-2 min-w-0 flex-1 overflow-hidden rounded-sm bg-foreground/15">
        <span className={cn('block h-full', cor)} style={{ width: `${parte * 100}%` }} />
      </span>
      <span className="min-w-12 shrink-0 text-right font-semibold tabular-nums text-foreground">
        {atual}/{max}
      </span>
    </p>
  )
}

/** As barras de PV, PE (ou PD) e SAN de um agente. */
export function BarrasDoAgente({ recursos: r, className }: { recursos: Recursos; className?: string }) {
  return (
    <div className={cn('space-y-1', className)}>
      <Barra sigla="PV" atual={r.pv} max={r.pvMax} cor="bg-red-600" />
      <Barra sigla={r.san ? 'PE' : 'PD'} atual={r.pe} max={r.peMax} cor="bg-orange-600" />
      {r.san && <Barra sigla="SAN" atual={r.san.atual} max={r.san.max} cor="bg-sky-600" />}
    </div>
  )
}

export function Defesa({ valor }: { valor: number }) {
  return (
    <p className="text-center">
      <span className="block font-titulo text-2xl font-bold leading-none tabular-nums text-foreground">{valor}</span>
      <span className="text-xs text-muted-foreground">Defesa</span>
    </p>
  )
}

export function Morrendo({ turnos }: { turnos: number }) {
  return <span className="font-semibold text-red-700 dark:text-red-300">Morrendo, {turnos} de 3</span>
}

export function ClasseENex({ agente }: { agente: Agente }) {
  if (!agente.classe && agente.nex === null) return null
  return (
    <p className="text-sm text-muted-foreground">
      {agente.classe && <span className={cn('font-medium', corDaClasse(agente.classe).texto)}>{agente.classe} </span>}
      {agente.nex !== null && `NEX ${agente.nex}%`}
    </p>
  )
}
