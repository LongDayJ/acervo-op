'use client'

import { useMemo, useState } from 'react'
import { cn } from '@/lib/utils'
import { CatalogoBase, Etiqueta, ordenacaoDe, type ColunaCatalogo } from '@/components/catalogo/catalogo-base'
import { alternar, lista, soValidos, type ParamsIniciais } from '@/lib/catalogo-url'
import { combina, nomePrimeiro } from '@/lib/busca'
import type { Classe, Trilha, Poder } from '@/lib/types'
import { PoderSelectorModal } from '@/components/poder-selector-modal'
import { PROGRESSAO, type ProgRow } from '@/lib/progressao-classes'

// ── Types ─────────────────────────────────────────────────────────────────────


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
    .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-foreground/90 dark:text-slate-100">$1</strong>')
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
  combatente: 'bg-orange-500/15 text-orange-800 dark:text-orange-300 border-orange-500/30',
  especialista: 'bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-500/30',
  ocultista: 'bg-fuchsia-500/15 text-fuchsia-800 dark:text-fuchsia-200 border-fuchsia-500/30',
  sobrevivente: 'bg-lime-500/15 text-lime-800 dark:text-lime-300 border-lime-500/30',
}
const corClasse = (c: Classe) => COR_CLASSE[getProgKey(c)] ?? 'bg-muted text-foreground border-border'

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
              <tr className="border-b border-border bg-white/[0.03] text-left text-xs font-semibold uppercase tracking-widest text-muted-foreground dark:text-slate-100">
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
                    <td className="px-3 py-1.5 text-foreground/90 dark:text-slate-100">
                      {abil ? <span className="font-semibold text-primary">{abil.nome}</span> : <span className={row.trilha ? 'italic text-primary/60' : ''}>{row.habilidades}</span>}
                    </td>
                    {stats && (
                      <>
                        <td className="whitespace-nowrap px-3 py-1.5 tabular-nums text-foreground/60 dark:text-slate-100">{calcStat(stats.pv.baseFixed, stats.pv.perNex, stats.pv.baseAttr, n)}</td>
                        <td className="whitespace-nowrap px-3 py-1.5 tabular-nums text-foreground/60 dark:text-slate-100">{calcStat(stats.pe.baseFixed, stats.pe.perNex, stats.pe.baseAttr, n)}</td>
                        <td className="whitespace-nowrap px-3 py-1.5 tabular-nums text-foreground/60 dark:text-slate-100">{calcStat(stats.san.baseFixed, stats.san.perNex, null, n)}</td>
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
                <span className="shrink-0 text-xs font-semibold uppercase tracking-widest text-primary/70">{nexCol} {row.nex}</span>
                <h4 className={cn('text-sm font-bold', row.trilha ? 'text-primary' : 'text-foreground')}>{nome}</h4>
              </div>
              {ehPoder &&
                (escolhido ? (
                  <div className="flex items-start justify-between gap-3 rounded-lg border border-border/40 bg-white/[0.03] px-3 py-2">
                    <div className="min-w-0 space-y-0.5">
                      <span className="text-sm font-semibold text-foreground dark:text-slate-100">{escolhido.nome}</span>
                      {escolhido.descricao && <p className="line-clamp-3 text-[12px] leading-snug text-muted-foreground/70 dark:text-slate-100">{escolhido.descricao}</p>}
                    </div>
                    <button type="button" onClick={() => onEscolher({ rowKey, classeSlug: classe.slug })} className="shrink-0 whitespace-nowrap rounded border border-border/50 px-2 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground">
                      Trocar
                    </button>
                  </div>
                ) : (
                  <button type="button" onClick={() => onEscolher({ rowKey, classeSlug: classe.slug })} className="rounded border border-primary/20 px-2.5 py-1.5 text-xs text-primary/80 transition-colors hover:border-primary/40 hover:text-primary">
                    + Escolher poder
                  </button>
                ))}
              {!ehPoder && desc && <p className="text-sm leading-relaxed text-muted-foreground dark:text-slate-100" dangerouslySetInnerHTML={{ __html: renderDesc(desc) }} />}
            </div>
          )
        })}
      </section>
    </div>
  )
}

// ── Ficha da trilha ───────────────────────────────────────────────────────────

export function FichaTrilha({
  trilha, selectedPoderes = {}, onEscolher,
}: {
  trilha: Trilha
  selectedPoderes?: SelectedPoderes
  /** Sem ela, só as habilidades da trilha: a progressão da classe pede a escolha de poderes. */
  onEscolher?: (m: PoderModal) => void
}) {
  const [aba, setAba] = useState<'trilha' | 'progressao'>('trilha')
  const classe = trilha.classe

  return (
    <article className="space-y-5">
      <header className={cn('flex flex-wrap items-center gap-4 rounded-lg border p-4', corClasse(classe))}>
        <div className="min-w-0 flex-[1_1_14rem] space-y-2">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em]">Trilha de {classe.nome}</p>
          <h2 className="text-3xl font-extrabold uppercase tracking-wide text-foreground dark:text-slate-100">{trilha.nome}</h2>
          <p className="text-xs uppercase tracking-wider text-muted-foreground dark:text-slate-100">{trilha.fonte.abreviacao ?? trilha.fonte.nome}</p>
        </div>
      </header>

      {onEscolher && <div role="tablist" aria-label="Seções da trilha" className="flex gap-1 border-b border-border">
        {([['trilha', 'Habilidades da trilha'], ['progressao', `Progressão de ${classe.nome}`]] as const).map(([id, rotulo]) => (
          <button key={id} type="button" role="tab" aria-selected={aba === id} onClick={() => setAba(id)} className={cn('-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition-colors', aba === id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground dark:text-slate-100')}>
            {rotulo}
          </button>
        ))}
      </div>}

      {aba === 'trilha' || !onEscolher ? (
        <div className="space-y-5">
          {trilha.descricao && (
            <section>
              <Etiqueta>Descrição</Etiqueta>
              <p className="text-[14px] leading-relaxed text-foreground/90 dark:text-slate-100" dangerouslySetInnerHTML={{ __html: renderDesc(trilha.descricao) }} />
            </section>
          )}
          <section className="space-y-3">
            <Etiqueta>Habilidades</Etiqueta>
            {trilha.habilidades.map((hab) => (
              <div key={hab.id} className="rounded-lg border border-border/60 p-3">
                <p className="flex flex-wrap items-baseline gap-2">
                  <span className="shrink-0 rounded bg-primary/15 px-1.5 py-0.5 text-xs font-bold uppercase tracking-wide text-primary-forte">{nexStr(classe, hab.progressao)}</span>
                  <span className="text-sm font-bold text-foreground dark:text-slate-100">{hab.nome}</span>
                </p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-foreground/90 dark:text-slate-100" dangerouslySetInnerHTML={{ __html: renderDesc(hab.descricao) }} />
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
    const l = trilhas.filter(
      (t) =>
        combina([t.nome, t.descricao, ...t.habilidades.map((h) => h.nome)], busca) &&
        (classesSel.length === 0 || classesSel.includes(t.classe.slug)) &&
        (fontes.length === 0 || fontes.includes(nomeFonte(t))),
    )
    const nome = (a: Trilha, b: Trilha) => a.nome.localeCompare(b.nome, 'pt-BR')
    const posClasse = (t: Trilha) => classes.findIndex((c) => c.id === t.classe.id)
    const sentido = ordem.endsWith('-desc') ? -1 : 1
    const ordenada = [...l].sort((a, b) => {
      if (ordem.startsWith('nome')) return sentido * nome(a, b)
      if (ordem.startsWith('fonte')) return sentido * nomeFonte(a).localeCompare(nomeFonte(b)) || nome(a, b)
      return sentido * (posClasse(a) - posClasse(b)) || nome(a, b)
    })
    return nomePrimeiro(ordenada, busca, (t) => t.nome)
  }, [trilhas, classes, busca, classesSel, fontes, ordem])

  const temFiltro = busca.trim() !== '' || classesSel.length > 0 || fontes.length > 0
  const colunas: ColunaCatalogo<Trilha>[] = [
    { rotulo: 'Nome', ordenacao: ordenacaoDe(ordem, setOrdem, 'nome', 'nome-desc'), celula: (t) => t.nome },
    { rotulo: 'Classe', className: 'w-32', ordenacao: ordenacaoDe(ordem, setOrdem, 'classe', 'classe-desc'), celula: (t) => <span className={cn('inline-block rounded border px-[6px] py-[2px] text-xs font-medium leading-tight', corClasse(t.classe))}>{t.classe.nome}</span> },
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
        telaCheia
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
