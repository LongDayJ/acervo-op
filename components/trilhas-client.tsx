'use client'

import { useMemo, useState } from 'react'
import { cn } from '@/lib/utils'
import { CatalogoBase, Etiqueta, ordenacaoDe, type ColunaCatalogo } from '@/components/catalogo/catalogo-base'
import { alternar, lista, soValidos, type ParamsIniciais } from '@/lib/catalogo-url'
import type { Classe, Trilha, Poder } from '@/lib/types'
import { PoderSelectorModal } from '@/components/poder-selector-modal'

// ── Types ─────────────────────────────────────────────────────────────────────

type ProgRow = {
  nex: string
  habilidades: string
  descricao: string
  trilha: boolean
}

// ── Base stats (hardcoded from book) ─────────────────────────────────────────

type ClasseStats = {
  pv:  { baseFixed: number; baseAttr: string | null; perNex: number; perNexAttr: string | null }
  pe:  { baseFixed: number; baseAttr: string | null; perNex: number; perNexAttr: string | null }
  san: { baseFixed: number; perNex: number }
}

const STATS: Record<string, ClasseStats> = {
  combatente: {
    pv:  { baseFixed: 20, baseAttr: 'Vig', perNex: 4, perNexAttr: 'Vig' },
    pe:  { baseFixed: 2,  baseAttr: 'Pre', perNex: 2, perNexAttr: 'Pre' },
    san: { baseFixed: 12, perNex: 3 },
  },
  especialista: {
    pv:  { baseFixed: 16, baseAttr: 'Vig', perNex: 3, perNexAttr: 'Vig' },
    pe:  { baseFixed: 3,  baseAttr: 'Pre', perNex: 3, perNexAttr: 'Pre' },
    san: { baseFixed: 16, perNex: 4 },
  },
  ocultista: {
    pv:  { baseFixed: 12, baseAttr: 'Vig', perNex: 2, perNexAttr: 'Vig' },
    pe:  { baseFixed: 4,  baseAttr: 'Pre', perNex: 4, perNexAttr: 'Pre' },
    san: { baseFixed: 20, perNex: 5 },
  },
}

// Calcula o valor acumulado na linha n (1-based)
// Ex: PV combatente n=2 → (20 + 4) + 2*Vig → "24+2Vig"
function calcStat(
  baseFixed: number,
  perNex: number,
  attr: string | null,
  n: number,
): string {
  const fixed = baseFixed + (n - 1) * perNex
  if (!attr) return `${fixed}`
  const coeff = n === 1 ? '' : `${n}×`
  return `${fixed}+${coeff}${attr}`
}

// ── Progression data (hardcoded from book) ────────────────────────────────────

const DESC_AUMENTO = 'Em NEX 20%, e novamente em NEX 50%, 80% e 95%, aumente um atributo a sua escolha em +1. Você não pode aumentar um atributo além de 5 desta forma.'
const DESC_GRAU    = 'Em NEX 35%, e novamente em NEX 70%, escolha um número de perícias treinadas igual a 2 + Intelecto. Seu grau de treinamento nessas perícias aumenta em um (de treinado para veterano ou de veterano para expert).'

const PROGRESSAO: Record<string, ProgRow[]> = {
  combatente: [
    { nex: '5%',  trilha: false, habilidades: 'Ataque especial (2 PE, +5)',        descricao: 'Quando faz um ataque, você pode gastar 2 PE para receber +5 no teste de ataque ou na rolagem de dano. Conforme avança de NEX, você pode gastar +1 PE para receber mais bônus de +5.' },
    { nex: '10%', trilha: true,  habilidades: 'Habilidade de trilha',               descricao: '' },
    { nex: '15%', trilha: false, habilidades: 'Poder de combatente',                descricao: 'Em NEX 15%, você recebe um poder de combatente à sua escolha. Você recebe um novo poder de combatente em NEX 30% e a cada 15% de NEX subsequentes, conforme indicado na tabela.' },
    { nex: '20%', trilha: false, habilidades: 'Aumento de atributo',               descricao: DESC_AUMENTO },
    { nex: '25%', trilha: false, habilidades: 'Ataque especial (3 PE, +10)',        descricao: 'Conforme avança de NEX, você pode gastar +1 PE para receber mais bônus de +5. Em NEX 25%, pode gastar 3 PE para receber +10 no teste de ataque ou na rolagem de dano.' },
    { nex: '30%', trilha: false, habilidades: 'Poder de combatente',                descricao: 'Você recebe um novo poder de combatente à sua escolha.' },
    { nex: '35%', trilha: false, habilidades: 'Grau de treinamento',               descricao: DESC_GRAU },
    { nex: '40%', trilha: true,  habilidades: 'Habilidade de trilha',               descricao: '' },
    { nex: '45%', trilha: false, habilidades: 'Poder de combatente',                descricao: 'Você recebe um novo poder de combatente à sua escolha.' },
    { nex: '50%', trilha: false, habilidades: 'Aumento de atributo, versatilidade', descricao: 'Aumente um atributo a sua escolha em +1. Além disso, escolha entre receber um poder de combatente ou o primeiro poder de uma trilha de combatente que não a sua.' },
    { nex: '55%', trilha: false, habilidades: 'Ataque especial (4 PE, +15)',        descricao: 'Em NEX 55%, pode gastar 4 PE para receber +15 no teste de ataque ou na rolagem de dano.' },
    { nex: '60%', trilha: false, habilidades: 'Poder de combatente',                descricao: 'Você recebe um novo poder de combatente à sua escolha.' },
    { nex: '65%', trilha: true,  habilidades: 'Habilidade de trilha',               descricao: '' },
    { nex: '70%', trilha: false, habilidades: 'Grau de treinamento',               descricao: 'Escolha um número de perícias treinadas igual a 2 + Intelecto. Seu grau de treinamento nessas perícias aumenta em um (de treinado para veterano ou de veterano para expert).' },
    { nex: '75%', trilha: false, habilidades: 'Poder de combatente',                descricao: 'Você recebe um novo poder de combatente à sua escolha.' },
    { nex: '80%', trilha: false, habilidades: 'Aumento de atributo',               descricao: 'Aumente um atributo a sua escolha em +1.' },
    { nex: '85%', trilha: false, habilidades: 'Ataque especial (5 PE, +20)',        descricao: 'Em NEX 85%, pode gastar 5 PE para receber +20 no teste de ataque ou na rolagem de dano.' },
    { nex: '90%', trilha: false, habilidades: 'Poder de combatente',                descricao: 'Você recebe um novo poder de combatente à sua escolha.' },
    { nex: '95%', trilha: false, habilidades: 'Aumento de atributo',               descricao: 'Aumente um atributo a sua escolha em +1.' },
    { nex: '99%', trilha: true,  habilidades: 'Habilidade de trilha',               descricao: '' },
  ],
  especialista: [
    { nex: '5%',  trilha: false, habilidades: 'Eclético, perito (2 PE, +1d6)',                 descricao: 'Eclético: quando faz um teste de uma perícia, você pode gastar 2 PE para receber os benefícios de ser treinado nesta perícia. Perito: escolha duas perícias nas quais você é treinado. Quando faz um teste de uma dessas perícias, você pode gastar 2 PE para somar +1d6 no resultado do teste.' },
    { nex: '10%', trilha: true,  habilidades: 'Habilidade de trilha',                          descricao: '' },
    { nex: '15%', trilha: false, habilidades: 'Poder de especialista',                          descricao: 'Em NEX 15%, você recebe um poder de especialista à sua escolha. Você recebe um novo poder de especialista em NEX 30% e a cada 15% de NEX subsequentes, conforme indicado na tabela.' },
    { nex: '20%', trilha: false, habilidades: 'Aumento de atributo',                           descricao: DESC_AUMENTO },
    { nex: '25%', trilha: false, habilidades: 'Perito (3 PE, +1d8)',                            descricao: 'Conforme avança de NEX, você pode gastar +1 PE para aumentar o dado de bônus. Em NEX 25%, pode gastar 3 PE para somar +1d8 no resultado do teste.' },
    { nex: '30%', trilha: false, habilidades: 'Poder de especialista',                          descricao: 'Você recebe um novo poder de especialista à sua escolha.' },
    { nex: '35%', trilha: false, habilidades: 'Grau de treinamento',                           descricao: DESC_GRAU },
    { nex: '40%', trilha: true,  habilidades: 'Engenhosidade (veterano), habilidade de trilha', descricao: 'Engenhosidade: quando usa sua habilidade Eclético, você pode gastar 2 PE adicionais para receber os benefícios de ser veterano na perícia.' },
    { nex: '45%', trilha: false, habilidades: 'Poder de especialista',                          descricao: 'Você recebe um novo poder de especialista à sua escolha.' },
    { nex: '50%', trilha: false, habilidades: 'Aumento de atributo, versatilidade',             descricao: 'Aumente um atributo a sua escolha em +1. Além disso, escolha entre receber um poder de especialista ou o primeiro poder de uma trilha de especialista que não a sua.' },
    { nex: '55%', trilha: false, habilidades: 'Perito (4 PE, +1d10)',                           descricao: 'Em NEX 55%, pode gastar 4 PE para somar +1d10 no resultado do teste.' },
    { nex: '60%', trilha: false, habilidades: 'Poder de especialista',                          descricao: 'Você recebe um novo poder de especialista à sua escolha.' },
    { nex: '65%', trilha: true,  habilidades: 'Habilidade de trilha',                           descricao: '' },
    { nex: '70%', trilha: false, habilidades: 'Grau de treinamento',                           descricao: 'Escolha um número de perícias treinadas igual a 2 + Intelecto. Seu grau de treinamento nessas perícias aumenta em um (de treinado para veterano ou de veterano para expert).' },
    { nex: '75%', trilha: false, habilidades: 'Engenhosidade (expert), poder de especialista',  descricao: 'Em NEX 75%, pode gastar 4 PE adicionais para receber os benefícios de ser expert na perícia. Além disso, você recebe um novo poder de especialista à sua escolha.' },
    { nex: '80%', trilha: false, habilidades: 'Aumento de atributo',                           descricao: 'Aumente um atributo a sua escolha em +1.' },
    { nex: '85%', trilha: false, habilidades: 'Perito (5 PE, +1d12)',                           descricao: 'Em NEX 85%, pode gastar 5 PE para somar +1d12 no resultado do teste.' },
    { nex: '90%', trilha: false, habilidades: 'Poder de especialista',                          descricao: 'Você recebe um novo poder de especialista à sua escolha.' },
    { nex: '95%', trilha: false, habilidades: 'Aumento de atributo',                           descricao: 'Aumente um atributo a sua escolha em +1.' },
    { nex: '99%', trilha: true,  habilidades: 'Habilidade de trilha',                           descricao: '' },
  ],
  ocultista: [
    { nex: '5%',  trilha: false, habilidades: 'Escolhido pelo Outro Lado (1º círculo)', descricao: 'Você teve uma experiência paranormal e foi marcado pelo Outro Lado. Você pode lançar rituais de 1º círculo. Você começa com três rituais de 1º círculo e aprende um ritual adicional a cada avanço de NEX.' },
    { nex: '10%', trilha: true,  habilidades: 'Habilidade de trilha',                   descricao: '' },
    { nex: '15%', trilha: false, habilidades: 'Poder de ocultista',                     descricao: 'Em NEX 15%, você recebe um poder de ocultista à sua escolha. Você recebe um novo poder de ocultista em NEX 30% e a cada 15% de NEX subsequentes, conforme indicado na tabela.' },
    { nex: '20%', trilha: false, habilidades: 'Aumento de atributo',                   descricao: DESC_AUMENTO },
    { nex: '25%', trilha: false, habilidades: 'Escolhido pelo Outro Lado (2º círculo)', descricao: 'Você pode agora lançar rituais de 2º círculo. Além disso, aprende um ritual de qualquer círculo que possa lançar.' },
    { nex: '30%', trilha: false, habilidades: 'Poder de ocultista',                     descricao: 'Você recebe um novo poder de ocultista à sua escolha.' },
    { nex: '35%', trilha: false, habilidades: 'Grau de treinamento',                   descricao: DESC_GRAU },
    { nex: '40%', trilha: true,  habilidades: 'Habilidade de trilha',                   descricao: '' },
    { nex: '45%', trilha: false, habilidades: 'Poder de ocultista',                     descricao: 'Você recebe um novo poder de ocultista à sua escolha.' },
    { nex: '50%', trilha: false, habilidades: 'Aumento de atributo, versatilidade',    descricao: 'Aumente um atributo a sua escolha em +1. Além disso, escolha entre receber um poder de ocultista ou o primeiro poder de uma trilha de ocultista que não a sua.' },
    { nex: '55%', trilha: false, habilidades: 'Escolhido pelo Outro Lado (3º círculo)', descricao: 'Você pode agora lançar rituais de 3º círculo.' },
    { nex: '60%', trilha: false, habilidades: 'Poder de ocultista',                     descricao: 'Você recebe um novo poder de ocultista à sua escolha.' },
    { nex: '65%', trilha: true,  habilidades: 'Habilidade de trilha',                   descricao: '' },
    { nex: '70%', trilha: false, habilidades: 'Grau de treinamento',                   descricao: 'Escolha um número de perícias treinadas igual a 2 + Intelecto. Seu grau de treinamento nessas perícias aumenta em um (de treinado para veterano ou de veterano para expert).' },
    { nex: '75%', trilha: false, habilidades: 'Poder de ocultista',                     descricao: 'Você recebe um novo poder de ocultista à sua escolha.' },
    { nex: '80%', trilha: false, habilidades: 'Aumento de atributo',                   descricao: 'Aumente um atributo a sua escolha em +1.' },
    { nex: '85%', trilha: false, habilidades: 'Escolhido pelo Outro Lado (4º círculo)', descricao: 'Você pode agora lançar rituais de 4º círculo.' },
    { nex: '90%', trilha: false, habilidades: 'Poder de ocultista',                     descricao: 'Você recebe um novo poder de ocultista à sua escolha.' },
    { nex: '95%', trilha: false, habilidades: 'Aumento de atributo',                   descricao: 'Aumente um atributo a sua escolha em +1.' },
    { nex: '99%', trilha: true,  habilidades: 'Habilidade de trilha',                   descricao: '' },
  ],
  sobrevivente: [
    { nex: '1', trilha: false, habilidades: 'Empenho',              descricao: 'Você recebe a habilidade Empenho.' },
    { nex: '2', trilha: true,  habilidades: 'Habilidade de trilha', descricao: '' },
    { nex: '3', trilha: false, habilidades: 'Aumento de atributo',  descricao: 'Aumente um atributo a sua escolha em +1.' },
    { nex: '4', trilha: true,  habilidades: 'Habilidade de trilha', descricao: '' },
    { nex: '5', trilha: false, habilidades: 'Cicatrizado',          descricao: 'Você recebe a habilidade Cicatrizado.' },
  ],
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function getProgKey(classe: Classe): string {
  return (classe.slug ?? classe.nome).toLowerCase()
}

function nexLabel(classe: Classe): string {
  return getProgKey(classe) === 'sobrevivente' ? 'Estágio' : 'NEX'
}

function nexStr(classe: Classe, progressao: number): string {
  const key = getProgKey(classe)
  if (key === 'sobrevivente') return `Estágio ${progressao}`
  if (classe.progressaoTipo === 'nivel') return `Nível ${progressao}`
  return `NEX ${progressao}%`
}

function renderDesc(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-foreground/90">$1</strong>')
    .replace(/\n/g, '<br />')
}

// ── Props ──────────────────────────────────────────────────────────────────────

interface Props {
  classes: Classe[]
  trilhas: Trilha[]
  poderes: Poder[]
  inicial: ParamsIniciais
}

// Chave: `${classeId}-${rowIndex}`
type SelectedPoderes = Record<string, Poder>

interface PoderModal {
  rowKey: string
  classeSlug: string
}

const ORDENS = ['classe', 'classe-desc', 'nome', 'nome-desc', 'fonte', 'fonte-desc'] as const
type Ordem = (typeof ORDENS)[number]

const COR_CLASSE: Record<string, string> = {
  combatente: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  especialista: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  ocultista: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30',
  sobrevivente: 'bg-lime-500/15 text-lime-300 border-lime-500/30',
}
const corClasse = (c: Classe) => COR_CLASSE[getProgKey(c)] ?? 'bg-white/10 text-foreground/80 border-border'

// ── Progressão da classe (tabela + poderes escolhidos) ─────────────────────────

function ProgressaoClasse({
  classe, trilha, selectedPoderes, onEscolher,
}: {
  classe: Classe
  trilha: Trilha
  selectedPoderes: SelectedPoderes
  onEscolher: (m: PoderModal) => void
}) {
  const rows = PROGRESSAO[getProgKey(classe)] ?? []
  const nexCol = nexLabel(classe)
  const stats = STATS[getProgKey(classe)]
  const trilhaMap = useMemo<Record<number, { nome: string; descricao: string }>>(
    () => Object.fromEntries(trilha.habilidades.map((h) => [h.progressao, { nome: h.nome, descricao: h.descricao }])),
    [trilha],
  )

  return (
    <div className="space-y-6">
      <section>
        <Etiqueta>Tabela de progressão</Etiqueta>
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-white/[0.03] text-left text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                <th className="px-3 py-2">{nexCol}</th>
                <th className="px-3 py-2">Habilidades</th>
                {stats && (<><th className="px-3 py-2">PV</th><th className="px-3 py-2">PE</th><th className="px-3 py-2">SAN</th></>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => {
                const nexNum = parseInt(row.nex)
                const abil = row.trilha ? trilhaMap[nexNum] : null
                const n = i + 1
                return (
                  <tr key={i} className={cn('border-b border-border/30', row.trilha ? 'bg-primary/[0.08]' : i % 2 ? 'bg-white/[0.02]' : '')}>
                    <td className="whitespace-nowrap px-3 py-1.5 font-semibold tabular-nums text-primary/80">{row.nex}</td>
                    <td className="px-3 py-1.5 text-foreground/80">
                      {abil ? <span className="font-semibold text-primary">{abil.nome}</span> : <span className={row.trilha ? 'italic text-primary/60' : ''}>{row.habilidades}</span>}
                    </td>
                    {stats && (
                      <>
                        <td className="whitespace-nowrap px-3 py-1.5 tabular-nums text-foreground/60">{calcStat(stats.pv.baseFixed, stats.pv.perNex, stats.pv.baseAttr, n)}</td>
                        <td className="whitespace-nowrap px-3 py-1.5 tabular-nums text-foreground/60">{calcStat(stats.pe.baseFixed, stats.pe.perNex, stats.pe.baseAttr, n)}</td>
                        <td className="whitespace-nowrap px-3 py-1.5 tabular-nums text-foreground/60">{calcStat(stats.san.baseFixed, stats.san.perNex, null, n)}</td>
                      </>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-4">
        <Etiqueta>Detalhes por {nexCol}</Etiqueta>
        {rows.map((row, i) => {
          const nexNum = parseInt(row.nex)
          const abil = row.trilha ? trilhaMap[nexNum] : null
          const nome = abil ? abil.nome : row.habilidades
          const desc = abil ? abil.descricao : row.descricao
          const ehPoder = !row.trilha && row.habilidades.startsWith('Poder de ')
          const rowKey = `${classe.id}-${i}`
          const escolhido = ehPoder ? (selectedPoderes[rowKey] ?? null) : null
          return (
            <div key={i} className="space-y-1">
              <div className="flex items-baseline gap-2">
                <span className="shrink-0 text-[10px] font-semibold uppercase tracking-widest text-primary/70">{nexCol} {row.nex}</span>
                <h4 className={cn('text-sm font-bold', row.trilha ? 'text-primary' : 'text-foreground')}>{nome}</h4>
              </div>
              {ehPoder &&
                (escolhido ? (
                  <div className="flex items-start justify-between gap-3 rounded-lg border border-border/40 bg-white/[0.03] px-3 py-2">
                    <div className="min-w-0 space-y-0.5">
                      <span className="text-sm font-semibold text-foreground">{escolhido.nome}</span>
                      {escolhido.descricao && <p className="line-clamp-3 text-[12px] leading-snug text-muted-foreground/70">{escolhido.descricao}</p>}
                    </div>
                    <button type="button" onClick={() => onEscolher({ rowKey, classeSlug: classe.slug })} className="shrink-0 whitespace-nowrap rounded border border-border/50 px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:text-foreground">
                      Trocar
                    </button>
                  </div>
                ) : (
                  <button type="button" onClick={() => onEscolher({ rowKey, classeSlug: classe.slug })} className="rounded border border-primary/20 px-2.5 py-1.5 text-[11px] text-primary/80 transition-colors hover:border-primary/40 hover:text-primary">
                    + Escolher poder
                  </button>
                ))}
              {!ehPoder && desc && <p className="text-sm leading-relaxed text-muted-foreground" dangerouslySetInnerHTML={{ __html: renderDesc(desc) }} />}
            </div>
          )
        })}
      </section>
    </div>
  )
}

// ── Ficha da trilha ───────────────────────────────────────────────────────────

function FichaTrilha({
  trilha, selectedPoderes, onEscolher,
}: {
  trilha: Trilha
  selectedPoderes: SelectedPoderes
  onEscolher: (m: PoderModal) => void
}) {
  const [aba, setAba] = useState<'trilha' | 'progressao'>('trilha')
  const classe = trilha.classe

  return (
    <article className="space-y-5">
      <header className={cn('flex flex-wrap items-center gap-4 rounded-lg border p-4', corClasse(classe))}>
        <div className="min-w-0 flex-[1_1_14rem] space-y-2">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.18em]">Trilha de {classe.nome}</p>
          <h2 className="text-3xl font-extrabold uppercase tracking-wide text-foreground">{trilha.nome}</h2>
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{trilha.fonte.abreviacao ?? trilha.fonte.nome}</p>
        </div>
      </header>

      <div role="tablist" aria-label="Seções da trilha" className="flex gap-1 border-b border-border">
        {([['trilha', 'Habilidades da trilha'], ['progressao', `Progressão de ${classe.nome}`]] as const).map(([id, rotulo]) => (
          <button key={id} type="button" role="tab" aria-selected={aba === id} onClick={() => setAba(id)} className={cn('-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition-colors', aba === id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground')}>
            {rotulo}
          </button>
        ))}
      </div>

      {aba === 'trilha' ? (
        <div className="space-y-5">
          {trilha.descricao && (
            <section>
              <Etiqueta>Descrição</Etiqueta>
              <p className="text-[14px] leading-relaxed text-foreground/85" dangerouslySetInnerHTML={{ __html: renderDesc(trilha.descricao) }} />
            </section>
          )}
          <section className="space-y-3">
            <Etiqueta>Habilidades</Etiqueta>
            {trilha.habilidades.map((hab) => (
              <div key={hab.id} className="rounded-lg border border-border/60 p-3">
                <p className="flex flex-wrap items-baseline gap-2">
                  <span className="shrink-0 rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">{nexStr(classe, hab.progressao)}</span>
                  <span className="text-sm font-bold text-foreground">{hab.nome}</span>
                </p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-foreground/80" dangerouslySetInnerHTML={{ __html: renderDesc(hab.descricao) }} />
              </div>
            ))}
          </section>
        </div>
      ) : (
        <ProgressaoClasse classe={classe} trilha={trilha} selectedPoderes={selectedPoderes} onEscolher={onEscolher} />
      )}
    </article>
  )
}

// ── Página ────────────────────────────────────────────────────────────────────

export function TrilhasClient({ classes, trilhas, poderes, inicial }: Props) {
  const nomeFonte = (t: Trilha) => t.fonte.abreviacao ?? t.fonte.nome
  const fontesTodas = useMemo(() => [...new Set(trilhas.map(nomeFonte))].sort(), [trilhas])

  const [busca, setBusca] = useState(inicial.q ?? '')
  const [classesSel, setClassesSel] = useState(soValidos(lista(inicial, 'classe'), classes.map((c) => c.slug)))
  const [fontes, setFontes] = useState(soValidos(lista(inicial, 'fonte'), fontesTodas))
  const [ordem, setOrdem] = useState<Ordem>(ORDENS.some((o) => o === inicial.ordem) ? (inicial.ordem as Ordem) : 'classe')
  const [selectedPoderes, setSelectedPoderes] = useState<SelectedPoderes>({})
  const [poderModal, setPoderModal] = useState<PoderModal | null>(null)

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase()
    const l = trilhas.filter(
      (t) =>
        (!q || t.nome.toLowerCase().includes(q) || t.descricao.toLowerCase().includes(q) || t.habilidades.some((h) => h.nome.toLowerCase().includes(q))) &&
        (classesSel.length === 0 || classesSel.includes(t.classe.slug)) &&
        (fontes.length === 0 || fontes.includes(nomeFonte(t))),
    )
    const nome = (a: Trilha, b: Trilha) => a.nome.localeCompare(b.nome, 'pt-BR')
    const posClasse = (t: Trilha) => classes.findIndex((c) => c.id === t.classe.id)
    const sentido = ordem.endsWith('-desc') ? -1 : 1
    return [...l].sort((a, b) => {
      if (ordem.startsWith('nome')) return sentido * nome(a, b)
      if (ordem.startsWith('fonte')) return sentido * nomeFonte(a).localeCompare(nomeFonte(b)) || nome(a, b)
      return sentido * (posClasse(a) - posClasse(b)) || nome(a, b)
    })
  }, [trilhas, classes, busca, classesSel, fontes, ordem])

  const temFiltro = busca.trim() !== '' || classesSel.length > 0 || fontes.length > 0
  const colunas: ColunaCatalogo<Trilha>[] = [
    { rotulo: 'Nome', ordenacao: ordenacaoDe(ordem, setOrdem, 'nome', 'nome-desc'), celula: (t) => t.nome },
    { rotulo: 'Classe', className: 'w-32', ordenacao: ordenacaoDe(ordem, setOrdem, 'classe', 'classe-desc'), celula: (t) => <span className={cn('inline-block rounded border px-[6px] py-[2px] text-[10px] font-medium leading-tight', corClasse(t.classe))}>{t.classe.nome}</span> },
    { rotulo: 'Fonte', className: 'w-20 max-sm:hidden', ordenacao: ordenacaoDe(ordem, setOrdem, 'fonte', 'fonte-desc'), celula: nomeFonte },
  ]

  const modalAtual = poderModal ? (selectedPoderes[poderModal.rowKey] ?? null) : null

  return (
    <>
      <PoderSelectorModal
        open={poderModal !== null}
        classeSlug={poderModal?.classeSlug ?? ''}
        poderes={poderes}
        selected={modalAtual}
        onSelect={(poder) => poderModal && setSelectedPoderes((prev) => ({ ...prev, [poderModal.rowKey]: poder }))}
        onClose={() => setPoderModal(null)}
      />
      <CatalogoBase
        titulo="Trilhas"
        filtrados={filtrados}
        totalGeral={trilhas.length}
        chaveDe={(t) => t.slug}
        itemInicial={inicial.item ?? null}
        rotuloLista="Lista de trilhas"
        rotuloFicha="Ficha da trilha"
        onLimpar={() => { setBusca(''); setClassesSel([]); setFontes([]) }}
        temFiltro={temFiltro}
        params={{
          q: busca.trim() || undefined,
          classe: classesSel.join(',') || undefined,
          fonte: fontes.join(',') || undefined,
          ordem: ordem !== 'classe' ? ordem : undefined,
        }}
        colunas={colunas}
        busca={{ valor: busca, onChange: setBusca, placeholder: 'Buscar trilha ou habilidade…', rotulo: 'Buscar trilha' }}
        grupos={[
          {
            rotulo: 'Classe',
            opcoes: classes.map((c) => ({ valor: c.slug, rotulo: c.nome, contagem: trilhas.filter((t) => t.classe.id === c.id).length })),
            selecionados: classesSel,
            onAlternar: (v) => setClassesSel((l) => alternar(l, v)),
          },
          {
            rotulo: 'Fonte',
            opcoes: fontesTodas.map((f) => ({ valor: f, contagem: trilhas.filter((t) => nomeFonte(t) === f).length })),
            selecionados: fontes,
            onAlternar: (v) => setFontes((l) => alternar(l, v)),
          },
        ]}
        renderFicha={(t) => <FichaTrilha key={t.slug} trilha={t} selectedPoderes={selectedPoderes} onEscolher={setPoderModal} />}
      />
    </>
  )
}
