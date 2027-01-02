'use client'

import { useState } from 'react'
import Link from 'next/link'
import { DicePanel } from '@/components/ficha/DiceTray'
import { BotaoHistorico, PainelHistorico, RollToast } from '@/components/ficha/RollToast'
import { btnGhost, cardCls, secaoTitulo } from '@/components/ui-classes'
import { usaDeterminacao } from '@/lib/ficha-rules'
import type { CondicaoCatalogo, FichaCampanhaItem, RegrasCampanha, ResumoFicha } from '@/lib/types'
import AnotacoesDaSessao from './AnotacoesDaSessao'
import CombateCompacto from './CombateCompacto'
import ConsultaDoEscudo from './ConsultaDoEscudo'
import RolagensDaCampanha from './RolagensDaCampanha'
import { BarrasDoAgente, Defesa, Morrendo, recursosDoResumo } from './RecursosDoAgente'

const REFERENCIAS = [
  { href: '/rituais', rotulo: 'Rituais' },
  { href: '/poderes', rotulo: 'Poderes' },
  { href: '/armas', rotulo: 'Armas' },
  { href: '/equipamentos', rotulo: 'Equipamentos' },
  { href: '/modificacoes', rotulo: 'Modificações' },
  { href: '/origens', rotulo: 'Origens' },
  { href: '/trilhas', rotulo: 'Trilhas' },
] as const

interface Props {
  campanhaId: number
  fichas: FichaCampanhaItem[]
  userId: number
  /** PV, PE, SAN e defesa do grupo, mantidos em dia por quem abre o escudo. */
  resumo: ResumoFicha[]
  erroDoResumo: string | null
  aoAtualizar: () => void
  condicoes: CondicaoCatalogo[]
  ehAdmin: boolean
  /** Regras padronizadas pela campanha (null = cada ficha usa as suas). */
  regras: RegrasCampanha | null
  onAbrirCombates: () => void
  onAbrirConfig: () => void
}

// ——— Estado do grupo ———

function Grupo({ resumo, erroDoResumo, aoAtualizar, regras, onAbrirConfig }: Pick<Props, 'resumo' | 'erroDoResumo' | 'aoAtualizar' | 'regras' | 'onAbrirConfig'>) {
  const misturado = !regras && new Set(resumo.map(usaDeterminacao)).size > 1

  return (
    <section className="@container h-full overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 p-4">
        <h2 className={secaoTitulo}>
          Grupo <span className="text-sm font-normal text-muted-foreground">({resumo.length})</span>
        </h2>
        <button type="button" className={btnGhost} onClick={aoAtualizar}>
          Atualizar
        </button>
      </div>
      {erroDoResumo && <p role="alert" className="px-4 pb-3 text-sm text-destructive">{erroDoResumo}</p>}
      {misturado && (
        <p role="status" className="mx-4 mb-4 flex flex-wrap items-center gap-2 rounded border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
          Os agentes usam regras diferentes (uns com PD, outros com PE e SAN).
          <button type="button" onClick={onAbrirConfig} className="underline">Padronizar nas configurações</button>
        </p>
      )}
      {resumo.length === 0 && !erroDoResumo && <p className="px-4 pb-4 text-sm text-muted-foreground">Nenhum agente na campanha ainda.</p>}
      <ul>
        {resumo.map((f) => (
          <li key={f.id} className="border-t border-border">
            <Link
              href={`/fichas/${f.codigo}`}
              className="grid grid-cols-[minmax(0,1fr)_3rem] items-center gap-3 px-4 py-3 transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring @lg:grid-cols-[minmax(7.5rem,1fr)_minmax(10rem,1.4fr)_3rem]"
            >
              <div className="min-w-0">
                <p className="break-words font-semibold text-foreground">{f.nome ?? 'Sem nome'}</p>
                <p className="break-words text-sm text-muted-foreground">{[f.donoNome, f.classe, f.nex !== null && `NEX ${f.nex}%`].filter(Boolean).join(' · ')}</p>
                {f.morrendo && <p className="text-sm"><Morrendo turnos={f.turnosMorrendo} /></p>}
              </div>
              <BarrasDoAgente recursos={recursosDoResumo(f)} className="col-span-full row-start-2 @lg:col-auto @lg:row-auto" />
              <Defesa valor={f.defesa} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Painel de consulta rápida do mestre durante a sessão. Nada daqui é salvo no servidor. */
export default function EscudoMestre({ campanhaId, fichas, userId, resumo, erroDoResumo, aoAtualizar, condicoes, ehAdmin, regras, onAbrirCombates, onAbrirConfig }: Props) {
  const [historicoAberto, setHistoricoAberto] = useState(false)

  return (
    <section className="space-y-6" aria-label="Escudo do Mestre">
      {/* Os cartões esticam até o mais alto da linha: os três terminam juntos. */}
      <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0 lg:max-2xl:col-span-2">
          <Grupo resumo={resumo} erroDoResumo={erroDoResumo} aoAtualizar={aoAtualizar} regras={regras} onAbrirConfig={onAbrirConfig} />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <CombateCompacto campanhaId={campanhaId} ehMestre onAbrirCombates={onAbrirCombates} />
          <section className={`${cardCls} grow space-y-3`}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-titulo text-lg font-bold text-foreground">Dados</h2>
              <BotaoHistorico
                aberto={historicoAberto}
                onAlternar={() => setHistoricoAberto((v) => !v)}
                className="toque flex h-9 w-9 items-center justify-center rounded text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <DicePanel />
          </section>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <RolagensDaCampanha campanhaId={campanhaId} ehMestre fichas={fichas} userId={userId} altura="max-h-80" />
          <div className="grow">
            <AnotacoesDaSessao campanhaId={campanhaId} />
          </div>
        </div>
      </div>

      <ConsultaDoEscudo condicoes={condicoes} ehAdmin={ehAdmin} />

      <div className="space-y-2">
        <h3 className={secaoTitulo}>Consulta rápida</h3>
        <p className="text-xs text-muted-foreground">Abre o acervo do site em outra aba, sem sair da campanha.</p>
        <div className="flex flex-wrap gap-2">
          {REFERENCIAS.map((r) => (
            <a key={r.href} href={r.href} target="_blank" rel="noopener noreferrer" className={btnGhost}>
              {r.rotulo} ↗
            </a>
          ))}
        </div>
      </div>
      <RollToast />
      <PainelHistorico aberto={historicoAberto} onFechar={() => setHistoricoAberto(false)} />
    </section>
  )
}
