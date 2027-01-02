'use client'

import Link from 'next/link'
import FichaAvatarImg from '@/components/ficha/FichaAvatarImg'
import IconeDaClasse from '@/components/icone-da-classe'
import { TabelaOrdenavel, type ColunaOrdenavel } from '@/components/tabela-ordenavel'
import { corDaClasse } from '@/components/ui-classes'
import { usaDeterminacao, valorDoRecurso } from '@/lib/ficha-rules'
import type { FichaListItem } from '@/lib/types'
import { cn } from '@/lib/utils'

export interface LinhaDeFicha extends FichaListItem {
  campanha: string | null
  campanhaCodigo: string | null
  /** Data já formatada no servidor: o fuso do navegador não muda o texto na hidratação. */
  mudanca: string
}

export const fracao = (atual: number, max: number): number => (max > 0 ? atual / max : 0)

export const VAZIO = <span className="text-muted-foreground">—</span>

export function BarraDeRecurso({ sigla, atual, max, cor }: { sigla?: string; atual: number; max: number; cor: string }) {
  return (
    <span className="flex items-center gap-2">
      {sigla && <span className="w-5 shrink-0 text-xs font-semibold text-muted-foreground">{sigla}</span>}
      <span aria-hidden="true" className="h-1.5 w-20 shrink-0 overflow-hidden rounded-sm bg-foreground/15">
        <span className={cn('block h-full', cor)} style={{ width: `${Math.min(1, Math.max(0, fracao(atual, max))) * 100}%` }} />
      </span>
      <span className="min-w-11 text-right font-semibold tabular-nums text-foreground">
        {atual}/{max}
      </span>
    </span>
  )
}

const COLUNAS: ColunaOrdenavel<LinhaDeFicha>[] = [
  {
    campo: 'nome',
    rotulo: 'Nome',
    inicial: 'asc',
    valor: (f) => f.nome,
    celula: (f) => (
      <span className="flex items-center gap-3">
        <FichaAvatarImg fichaId={f.id} temAvatar={f.temAvatar} nome={f.nome} size={36} />
        <Link href={`/fichas/${f.codigo}`} className="min-w-0 truncate rounded py-3 font-semibold text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {f.nome ?? 'Sem nome'}
        </Link>
      </span>
    ),
  },
  { campo: 'classe', rotulo: 'Classe', inicial: 'asc', valor: (f) => f.classe, celula: (f) => (f.classe ? <span className={cn('relative flex items-center gap-2 font-medium', corDaClasse(f.classe).texto)}><IconeDaClasse classe={f.classe} className="size-[22px] shrink-0" /><span className="max-sm:sr-only">{f.classe}</span></span> : VAZIO) },
  { campo: 'nex', rotulo: 'NEX', inicial: 'desc', className: 'tabular-nums', valor: (f) => f.nex, celula: (f) => (f.nex === null ? VAZIO : `${f.nex}%`) },
  { campo: 'origem', rotulo: 'Origem', inicial: 'asc', soLarga: true, valor: (f) => f.origem, celula: (f) => f.origem || VAZIO },
  { campo: 'trilha', rotulo: 'Trilha', inicial: 'asc', soLarga: true, valor: (f) => f.trilha, celula: (f) => f.trilha || VAZIO },
  // Barras ordenam pela parte que resta: o primeiro clique traz quem está pior.
  {
    campo: 'pv',
    rotulo: 'PV',
    inicial: 'asc',
    valor: (f) => fracao(valorDoRecurso(f, 'pv'), f.pvMax),
    celula: (f) => <BarraDeRecurso atual={valorDoRecurso(f, 'pv')} max={f.pvMax} cor="bg-red-600" />,
  },
  {
    campo: 'pe',
    rotulo: 'PE ou PD',
    inicial: 'asc',
    valor: (f) => fracao(valorDoRecurso(f, 'pe'), f.peMax),
    celula: (f) => <BarraDeRecurso sigla={usaDeterminacao(f) ? 'PD' : 'PE'} atual={valorDoRecurso(f, 'pe')} max={f.peMax} cor="bg-orange-600" />,
  },
  {
    campo: 'san',
    rotulo: 'SAN',
    inicial: 'asc',
    valor: (f) => (usaDeterminacao(f) ? null : fracao(valorDoRecurso(f, 'san'), f.sanMax)),
    celula: (f) => (usaDeterminacao(f) ? VAZIO : <BarraDeRecurso atual={valorDoRecurso(f, 'san')} max={f.sanMax} cor="bg-sky-600" />),
  },
  {
    campo: 'campanha',
    rotulo: 'Campanha',
    inicial: 'asc',
    valor: (f) => f.campanha,
    celula: (f) =>
      f.campanhaId === null ? (
        VAZIO
      ) : (
        <Link href={f.campanhaCodigo ? `/campanhas/${f.campanhaCodigo}` : '/campanhas'} className="rounded py-3 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {f.campanha}
        </Link>
      ),
  },
  { campo: 'mudanca', rotulo: 'Última mudança', inicial: 'desc', className: 'tabular-nums text-muted-foreground', valor: (f) => Date.parse(f.updatedAt), celula: (f) => f.mudanca },
]

export function TabelaDeFichas({ fichas, ordemInicial }: { fichas: LinhaDeFicha[]; ordemInicial?: string }) {
  return <TabelaOrdenavel colunas={COLUNAS} linhas={fichas} padrao={{ campo: 'mudanca', direcao: 'desc' }} ordemInicial={ordemInicial} destino="/fichas" />
}
