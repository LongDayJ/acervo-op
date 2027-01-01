'use client'

import { ataqueEquipado, nomeDoAtaque } from '@/lib/ataque'
import { MarkdownText } from '@/components/markdown-text'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { carregarFichaVisao } from '@/actions/fichas'
import FichaAvatarImg from '@/components/ficha/FichaAvatarImg'
import { badgeCls, cardCls } from '@/components/ui-classes'
import { defesaAtual, grauDaPericia, totalDaPericia, usaDeterminacao } from '@/lib/ficha-rules'
import { comQueda } from '@/lib/sem-conexao'
import type { FichaCompleta, FichaVisao } from '@/lib/types'

export const ATRIBUTOS = [
  { rotulo: 'AGI', campo: 'agi' },
  { rotulo: 'FOR', campo: 'forAttr' },
  { rotulo: 'INT', campo: 'intAttr' },
  { rotulo: 'PRE', campo: 'pre' },
  { rotulo: 'VIG', campo: 'vig' },
] as const

function Recurso({ rotulo, atual, max, cor }: { rotulo: string; atual: number | null; max: number; cor: string }) {
  const valor = atual ?? max
  const pct = max > 0 ? Math.max(0, Math.min(100, (valor / max) * 100)) : 0
  return (
    <div>
      <p className="flex justify-between text-[11px] uppercase tracking-wider text-muted-foreground">
        <span>{rotulo}</span>
        <span className="text-foreground">
          {valor}/{max}
        </span>
      </p>
      <div className="mt-0.5 h-1.5 overflow-hidden rounded bg-muted">
        <div className={`h-full ${cor}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

/** Busca a ficha, e de novo quando `versao` muda. Enquanto a ficha pedida não chega, os dois são nulos. */
export function useFichaVisao(fichaId: number | null, versao?: string | number): { ficha: FichaVisao | null; erro: string | null } {
  const [carregado, setCarregado] = useState<{ id: number; ficha: FichaVisao | null; erro: string | null } | null>(null)

  useEffect(() => {
    if (fichaId === null) return
    let vivo = true
    void comQueda(carregarFichaVisao(fichaId)).then((r) => {
      if (!vivo) return
      setCarregado(r.ok ? { id: fichaId, ficha: r.data, erro: null } : { id: fichaId, ficha: null, erro: r.error })
    })
    return () => {
      vivo = false
    }
  }, [fichaId, versao])

  return carregado && carregado.id === fichaId ? carregado : { ficha: null, erro: null }
}

export const periciasTreinadas = (ficha: FichaCompleta): { nome: string; bonus: number }[] =>
  Object.entries(ficha.pericias ?? {})
    .filter(([, e]) => grauDaPericia(e) > 0)
    .map(([nome]) => ({ nome, bonus: totalDaPericia(ficha, nome) }))
    .sort((a, b) => b.bonus - a.bonus || a.nome.localeCompare(b.nome))

export const temAtaques = (ficha: FichaCompleta): boolean => ficha.armas.some((a) => ataqueEquipado(ficha, a))

export function ListaDeAtaques({ ficha }: { ficha: FichaCompleta }) {
  return (
    <ul className="space-y-0.5 text-sm text-foreground">
      {ficha.armas.filter((a) => ataqueEquipado(ficha, a)).slice(0, 6).map((a, i) => (
        <li key={`${a.nome}-${i}`} className="flex justify-between gap-2">
          <span className="truncate">{nomeDoAtaque(ficha, a)}</span>
          <span className="shrink-0 text-muted-foreground">
            {a.dano} {a.critico}
          </span>
        </li>
      ))}
    </ul>
  )
}

const totalDeHabilidades = (ficha: FichaCompleta): number => (ficha.poderesClasse?.length ?? 0) + (ficha.poderesParanormais?.length ?? 0)

/** Cada habilidade abre o próprio texto. */
export function ListaDeHabilidades({ ficha }: { ficha: FichaCompleta }) {
  if (totalDeHabilidades(ficha) === 0) return <p className="text-sm text-muted-foreground">Nenhuma habilidade cadastrada.</p>
  return (
    <div className="space-y-2">
      {ficha.poderesClasse.map((h, i) => (
        <details key={`c-${h.nome}-${i}`} className="rounded border border-border px-2 py-1">
          <summary className="cursor-pointer text-sm font-medium text-foreground">{h.nome}</summary>
          <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">{h.descricao || 'Sem descrição.'}</p>
        </details>
      ))}
      {ficha.poderesParanormais.map((h, i) => (
        <details key={`p-${h.nome}-${i}`} className="rounded border border-border px-2 py-1">
          <summary className="cursor-pointer text-sm font-medium text-foreground">
            {h.nome} <span className="ml-1 text-[11px] font-normal text-muted-foreground">{h.elemento}</span>
          </summary>
          <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">{h.descricao || 'Sem descrição.'}</p>
        </details>
      ))}
    </div>
  )
}

/** Resumo de uma ficha da campanha, ao lado da lista do combate. */
export default function FichaMiniPainel({ fichaId, pv }: { fichaId: number | null; /** Mudou o PV no combate: busca a ficha de novo. */ pv?: number }) {
  const [aba, setAba] = useState<'resumo' | 'habilidades'>('resumo')
  const { ficha, erro } = useFichaVisao(fichaId, pv)

  if (fichaId === null) {
    return <aside className={`${cardCls} text-sm text-muted-foreground`}>Nenhum agente com ficha neste combate.</aside>
  }
  if (erro) return <aside className={`${cardCls} text-sm text-destructive`}>{erro}</aside>
  if (!ficha) return <aside className={`${cardCls} text-sm text-muted-foreground`}>Carregando ficha…</aside>

  if (ficha.visao === 'reduzida') {
    return (
      <aside className={`${cardCls} space-y-3`} aria-label="Resumo da ficha">
        <div className="flex items-center gap-3">
          <FichaAvatarImg fichaId={ficha.id} temAvatar={ficha.temAvatar} nome={ficha.nome} size={56} />
          <p className="font-semibold text-foreground">{ficha.nome ?? 'Sem nome'}</p>
        </div>
        {ficha.aparenciaTexto && <MarkdownText text={ficha.aparenciaTexto} quebras />}
        <p className="text-xs text-muted-foreground">Você vê apenas o nome e a aparência das fichas dos outros jogadores.</p>
      </aside>
    )
  }

  const determinacao = usaDeterminacao(ficha)
  const habilidades = totalDeHabilidades(ficha)
  const treinadas = periciasTreinadas(ficha)

  return (
    <aside className={`${cardCls} space-y-3`} aria-label={`Resumo da ficha de ${ficha.nome ?? 'agente'}`}>
      <div className="flex items-center gap-3">
        <FichaAvatarImg fichaId={ficha.id} temAvatar={ficha.temAvatar} nome={ficha.nome} size={56} />
        <div className="min-w-0">
          <p className="truncate font-semibold text-foreground">{ficha.nome ?? 'Sem nome'}</p>
          <p className="truncate text-xs text-muted-foreground">
            {[ficha.classe, ficha.nex !== null ? `NEX ${ficha.nex}%` : null, ficha.donoNome].filter(Boolean).join(' · ')}
          </p>
        </div>
        <span className={`${badgeCls} ml-auto shrink-0`} title="Defesa">
          DEF {defesaAtual(ficha)}
        </span>
      </div>

      <div role="tablist" aria-label="Seções da ficha" className="flex gap-1 border-b border-border">
        {(['resumo', 'habilidades'] as const).map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={aba === id}
            onClick={() => setAba(id)}
            className={`-mb-px border-b-2 px-3 py-1.5 text-xs font-medium ${aba === id ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          >
            {id === 'resumo' ? 'Resumo' : `Habilidades (${habilidades})`}
          </button>
        ))}
      </div>

      {aba === 'resumo' ? (
        <>
      <div className="grid grid-cols-5 gap-1 text-center">
        {ATRIBUTOS.map((a) => (
          <div key={a.campo} className="rounded border border-border py-1">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{a.rotulo}</p>
            <p className="text-base font-bold text-foreground">{ficha[a.campo]}</p>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <Recurso rotulo="PV" atual={ficha.pvAtual} max={ficha.pvMax} cor="bg-emerald-500" />
        <Recurso rotulo={determinacao ? 'PD' : 'PE'} atual={ficha.peAtual} max={ficha.peMax} cor="bg-sky-500" />
        {!determinacao && <Recurso rotulo="SAN" atual={ficha.sanMax - ficha.sanPerdida} max={ficha.sanMax} cor="bg-purple-500" />}
      </div>

      {treinadas.length > 0 && (
        <div>
          <p className="mb-1 text-[11px] uppercase tracking-wider text-muted-foreground">Perícias treinadas</p>
          <p className="flex flex-wrap gap-1">
            {treinadas.map((t) => (
              <span key={t.nome} className={badgeCls}>
                {t.nome} {t.bonus >= 0 ? '+' : '−'}
                {Math.abs(t.bonus)}
              </span>
            ))}
          </p>
        </div>
      )}

      {temAtaques(ficha) && (
        <div>
          <p className="mb-1 text-[11px] uppercase tracking-wider text-muted-foreground">Ataques</p>
          <ListaDeAtaques ficha={ficha} />
        </div>
      )}

        </>
      ) : (
        <div role="tabpanel">
          <ListaDeHabilidades ficha={ficha} />
        </div>
      )}

      <Link href={`/fichas/${ficha.id}`} className="block text-xs text-primary hover:underline">
        Abrir ficha completa →
      </Link>
    </aside>
  )
}
