'use client'

import { useState, useMemo } from 'react'
import { cn } from '@/lib/utils'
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
}

// ── Component ──────────────────────────────────────────────────────────────────

// Chave: `${classeId}-${rowIndex}`
type SelectedPoderes = Record<string, Poder>

interface PoderModal {
  rowKey: string
  classeSlug: string
}

export function TrilhasClient({ classes, trilhas, poderes }: Props) {
  const [classeAtiva, setClasseAtiva] = useState<number>(classes[0]?.id ?? 0)
  const [trilhaAtiva, setTrilhaAtiva] = useState<number | null>(null)
  const [selectedPoderes, setSelectedPoderes] = useState<SelectedPoderes>({})
  const [poderModal, setPoderModal] = useState<PoderModal | null>(null)

  const classeObj = classes.find((c) => c.id === classeAtiva) ?? null
  const trilhasDaClasse = trilhas.filter((t) => t.classe.id === classeAtiva)

  const trilhaSelecionada = useMemo(() => {
    if (trilhaAtiva !== null) return trilhasDaClasse.find((t) => t.id === trilhaAtiva) ?? null
    return trilhasDaClasse[0] ?? null
  }, [trilhaAtiva, trilhasDaClasse])

  function handleClasseChange(id: number) {
    setClasseAtiva(id)
    setTrilhaAtiva(null)
  }

  const progRows = classeObj ? (PROGRESSAO[getProgKey(classeObj)] ?? []) : []
  const nexCol   = classeObj ? nexLabel(classeObj) : 'NEX'

  // Map progressao → trilha ability
  const trilhaMap = useMemo<Record<number, { nome: string; descricao: string }>>(() => {
    if (!trilhaSelecionada) return {}
    return Object.fromEntries(
      trilhaSelecionada.habilidades.map((h) => [h.progressao, { nome: h.nome, descricao: h.descricao }])
    )
  }, [trilhaSelecionada])

  function handleSelectPoder(poder: Poder) {
    if (!poderModal) return
    setSelectedPoderes((prev) => ({ ...prev, [poderModal.rowKey]: poder }))
  }

  const modalCurrentPoder = poderModal ? (selectedPoderes[poderModal.rowKey] ?? null) : null

  return (
    <>
    <PoderSelectorModal
      open={poderModal !== null}
      classeSlug={poderModal?.classeSlug ?? ''}
      poderes={poderes}
      selected={modalCurrentPoder}
      onSelect={handleSelectPoder}
      onClose={() => setPoderModal(null)}
    />
    <div className="flex flex-col" style={{ height: 'calc(100vh - 52px)' }}>

      {/* ══════════════ LINHA 1 ══════════════ */}
      <div className="flex border-b border-border/60 overflow-hidden" style={{ height: '38%' }}>

        {/* Classes */}
        <div className="w-[35%] shrink-0 flex flex-col border-r border-border/60 bg-background">
          <div className="px-4 pt-3 pb-2 border-b border-border/40 flex items-center justify-between">
            <span className="text-[10px] font-semibold text-muted-foreground/50 uppercase tracking-widest">
              Classes
            </span>
            <span className="text-[10px] text-muted-foreground/30 uppercase tracking-widest">Fonte</span>
          </div>
          <nav className="flex-1 py-1 overflow-y-auto">
            {classes.map((c) => {
              const fonte = trilhas.find((t) => t.classe.id === c.id)?.fonte
              return (
                <button
                  key={c.id}
                  onClick={() => handleClasseChange(c.id)}
                  className={cn(
                    'w-full text-left px-4 py-2 flex items-center justify-between gap-4 transition-colors',
                    c.id === classeAtiva
                      ? 'bg-white/[0.07] text-foreground'
                      : 'text-muted-foreground hover:bg-white/[0.03] hover:text-foreground',
                  )}
                >
                  <span className={cn('text-sm', c.id === classeAtiva && 'font-medium')}>{c.nome}</span>
                  {fonte && (
                    <span className="text-[11px] text-muted-foreground/50 shrink-0">
                      {fonte.abreviacao ?? fonte.nome}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>
        </div>

        {/* Tabela de progressão compacta */}
        <div className="flex-1 min-w-0 overflow-y-auto">
          {classeObj && (
            <>
              <div className="px-4 pt-3 pb-2 border-b border-border/40 flex items-baseline gap-3">
                <h1 className="text-base font-bold text-foreground uppercase tracking-wide">
                  {classeObj.nome}
                </h1>
                <span className="text-xs text-muted-foreground">
                  {trilhasDaClasse.length} trilha{trilhasDaClasse.length !== 1 ? 's' : ''}
                </span>
              </div>

              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-border/60 sticky top-0 bg-background z-10">
                    <th className="text-left px-4 py-1.5 text-[10px] font-semibold text-muted-foreground/50 uppercase tracking-widest w-20">
                      {nexCol}
                    </th>
                    <th className="text-left px-4 py-1.5 text-[10px] font-semibold text-muted-foreground/50 uppercase tracking-widest">
                      Habilidades
                    </th>
                    {STATS[getProgKey(classeObj)] && <>
                      <th className="text-left px-3 py-1.5 text-[10px] font-semibold text-muted-foreground/50 uppercase tracking-widest whitespace-nowrap">PV</th>
                      <th className="text-left px-3 py-1.5 text-[10px] font-semibold text-muted-foreground/50 uppercase tracking-widest whitespace-nowrap">PE</th>
                      <th className="text-left px-3 py-1.5 text-[10px] font-semibold text-muted-foreground/50 uppercase tracking-widest whitespace-nowrap">SAN</th>
                    </>}
                  </tr>
                </thead>
                <tbody>
                  {progRows.map((row, i) => {
                    const nexNum = parseInt(row.nex)
                    const trilhaAbil = row.trilha ? trilhaMap[nexNum] : null
                    const n = i + 1
                    const stats = STATS[getProgKey(classeObj)]
                    return (
                      <tr
                        key={i}
                        className={cn(
                          'border-b border-border/20',
                          row.trilha ? 'bg-primary/[0.08]' : i % 2 !== 0 ? 'bg-white/[0.02]' : '',
                        )}
                      >
                        <td className="px-4 py-1 font-semibold text-primary/80 tabular-nums whitespace-nowrap w-20">
                          {row.nex}
                        </td>
                        <td className="px-4 py-1 text-foreground/75 whitespace-nowrap">
                          {row.trilha && trilhaAbil
                            ? <span className="font-semibold text-primary">{trilhaAbil.nome}</span>
                            : <span className={row.trilha ? 'text-primary/60 italic' : ''}>{row.habilidades}</span>
                          }
                        </td>
                        {stats && <>
                          <td className="px-3 py-1 tabular-nums text-foreground/60 whitespace-nowrap">
                            {calcStat(stats.pv.baseFixed, stats.pv.perNex, stats.pv.baseAttr, n)}
                          </td>
                          <td className="px-3 py-1 tabular-nums text-foreground/60 whitespace-nowrap">
                            {calcStat(stats.pe.baseFixed, stats.pe.perNex, stats.pe.baseAttr, n)}
                          </td>
                          <td className="px-3 py-1 tabular-nums text-foreground/60 whitespace-nowrap">
                            {calcStat(stats.san.baseFixed, stats.san.perNex, null, n)}
                          </td>
                        </>}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </>
          )}
        </div>
      </div>

      {/* ══════════════ SELECTOR DE TRILHA ══════════════ */}
      {trilhasDaClasse.length > 0 && (
        <div className="shrink-0 flex items-center gap-1.5 px-4 py-2 border-b border-border/60 bg-background overflow-x-auto">
          {trilhasDaClasse.map((t) => {
            const active = t.id === (trilhaSelecionada?.id ?? null)
            return (
              <button
                key={t.id}
                onClick={() => setTrilhaAtiva(t.id)}
                className={cn(
                  'shrink-0 px-3 py-1 rounded text-xs font-medium border transition-colors whitespace-nowrap flex items-center gap-1.5',
                  active
                    ? 'bg-primary/15 border-primary/40 text-primary'
                    : 'bg-transparent border-border/50 text-muted-foreground hover:text-foreground hover:border-border',
                )}
              >
                {t.nome}
                <span className={cn(
                  'text-[10px] font-normal',
                  active ? 'text-primary/60' : 'text-muted-foreground/50',
                )}>
                  {t.fonte.abreviacao ?? t.fonte.nome}
                </span>
              </button>
            )
          })}
        </div>
      )}

      {/* ══════════════ LINHA 2: split ══════════════ */}
      <div className="flex flex-1 min-h-0">

        {/* Esquerda: habilidades da trilha */}
        <div className="w-[35%] border-r border-border/60 overflow-y-auto">
          {trilhaSelecionada ? (
            <div className="px-5 py-4 space-y-5">
              {/* Descrição geral */}
              {trilhaSelecionada.descricao && (
                <p
                  className="text-sm text-muted-foreground leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: renderDesc(trilhaSelecionada.descricao) }}
                />
              )}
              {/* Habilidades da trilha */}
              {trilhaSelecionada.habilidades.map((hab) => (
                <div key={hab.id} className="space-y-1">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[10px] font-semibold text-primary/70 uppercase tracking-widest shrink-0">
                      {nexStr(classeObj!, hab.progressao)}
                    </span>
                    <h3 className="text-sm font-bold text-foreground">{hab.nome}</h3>
                  </div>
                  <p
                    className="text-sm text-muted-foreground leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: renderDesc(hab.descricao) }}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <p className="text-xs text-muted-foreground">Selecione uma trilha</p>
            </div>
          )}
        </div>

        {/* Direita: progressão completa com descrições */}
        <div className="flex-1 min-w-0 overflow-y-auto">
          {classeObj && (
            <div className="px-5 py-4 space-y-4">
              {progRows.map((row, i) => {
                const nexNum     = parseInt(row.nex)
                const trilhaAbil = row.trilha ? trilhaMap[nexNum] : null
                const nome       = row.trilha && trilhaAbil ? trilhaAbil.nome : row.habilidades
                const desc       = row.trilha && trilhaAbil ? trilhaAbil.descricao : row.descricao

                const isPowerRow = !row.trilha && row.habilidades.startsWith('Poder de ')
                const rowKey     = `${classeAtiva}-${i}`
                const chosenPoder = isPowerRow ? (selectedPoderes[rowKey] ?? null) : null

                return (
                  <div key={i} className="space-y-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-[10px] font-semibold text-primary/70 uppercase tracking-widest shrink-0">
                        {nexCol} {row.nex}
                      </span>
                      <h3 className={cn(
                        'text-sm font-bold',
                        row.trilha ? 'text-primary' : 'text-foreground',
                      )}>
                        {nome}
                      </h3>
                    </div>

                    {/* Poder escolhido ou botão para escolher */}
                    {isPowerRow && (
                      chosenPoder ? (
                        <div className="rounded-lg border border-border/40 bg-white/[0.03] px-3 py-2 flex items-start justify-between gap-3">
                          <div className="space-y-0.5 min-w-0">
                            <span className="text-sm font-semibold text-foreground">{chosenPoder.nome}</span>
                            {chosenPoder.descricao && (
                              <p className="text-[12px] text-muted-foreground/70 leading-snug line-clamp-3">
                                {chosenPoder.descricao}
                              </p>
                            )}
                          </div>
                          <button
                            onClick={() => setPoderModal({ rowKey, classeSlug: classeObj.slug })}
                            className="shrink-0 text-[11px] text-muted-foreground hover:text-foreground border border-border/50 rounded px-2 py-0.5 transition-colors whitespace-nowrap"
                          >
                            Trocar
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setPoderModal({ rowKey, classeSlug: classeObj.slug })}
                          className="text-[11px] text-primary/70 hover:text-primary border border-primary/20 hover:border-primary/40 rounded px-2.5 py-1 transition-colors"
                        >
                          + Escolher poder
                        </button>
                      )
                    )}

                    {/* Descrição da habilidade (somente se não for power row, ou se for trilha) */}
                    {!isPowerRow && desc && (
                      <p
                        className="text-sm text-muted-foreground leading-relaxed"
                        dangerouslySetInnerHTML={{ __html: renderDesc(desc) }}
                      />
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
    </>
  )
}
