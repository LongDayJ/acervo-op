'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { deleteFicha, shareFicha, unshareFicha } from '@/actions/fichas'
import { useConfirmacao } from '@/components/ConfirmDialog'
import type { ArmaCatalogo, CampanhaResumo, FichaPersonagem } from '@/lib/types'
import { AvatarProvider } from './AvatarContext'
import { FichaProvider, useFicha } from './FichaContext'
import { RollProvider } from './RollContext'
import IniciativaSync from './IniciativaSync'
import { ModoJogoProvider, useModoJogo } from './JogoContext'
import { EdicaoProvider, useEdicao } from './EdicaoContext'
import DiceTray, { DicePanel } from './DiceTray'
import { BotaoHistorico, PainelHistorico, RollToast } from './RollToast'
import HeaderSection from './sections/HeaderSection'
import { AtributosCard, DefesaCard, NotasCard, RecursosCard } from './sections/StatsSection'
import PericiaSection from './sections/PericiaSection'
import PoderesSection from './sections/PoderesSection'
import RituaisSection from './sections/RituaisSection'
import { ArmasSection, ItensSection } from './sections/EquipSection'
import SanSection from './sections/SanSection'
import ConfiguracaoFicha from './ConfiguracaoFicha'
import AparenciaSection from './sections/AparenciaSection'

type Tab = 'combate' | 'habilidades' | 'rituais'

const TABS: { key: Tab; label: string }[] = [
  { key: 'combate', label: 'Combate' },
  { key: 'habilidades', label: 'Habilidades' },
  { key: 'rituais', label: 'Rituais' },
]

function SaveBadge() {
  const { saveStatus, salvarAgora } = useFicha()
  const map = {
    idle: null,
    saving: <span className="text-xs text-muted-foreground">Salvando…</span>,
    saved: <span className="text-xs text-green-500">Salvo</span>,
    error: (
      <button type="button" onClick={salvarAgora} className="text-xs text-red-400 underline hover:text-red-300">
        Erro ao salvar — tentar de novo
      </button>
    ),
  }
  // aria-live: leitor de tela anuncia o resultado sem mover o foco
  return (
    <span role="status" aria-live="polite" className="mr-1 min-w-14 text-right">
      {map[saveStatus]}
    </span>
  )
}

function Icone({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

interface Acesso {
  ehDono: boolean
  podeEditar: boolean
  temAvatar: boolean
  donoNome: string | null
  campanhas: CampanhaResumo[]
  catalogoArmas?: ArmaCatalogo[]
}

/** fieldset disabled trava de uma vez todos os campos nativos (leitura do mestre). */
const travavel = 'm-0 min-w-0 border-0 p-0'
/* 40x40: alvo de toque confortavel (Lei de Fitts) e foco visivel */
const botaoIcone =
  'flex h-9 w-9 items-center justify-center rounded text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

function EditorInner({ ehDono, podeEditar, donoNome, campanhas, catalogoArmas }: Omit<Acesso, 'temAvatar'>) {
  const { ficha, saveStatus, erroSalvar } = useFicha()
  const { jogo } = useModoJogo()
  const { editando, alternar: alternarEdicao } = useEdicao()
  const [tab, setTab] = useState<Tab>('combate')
  const [abaLateral, setAbaLateral] = useState<'inventario' | 'descricao'>('inventario')
  const [configAberta, setConfigAberta] = useState(false)
  const [historicoAberto, setHistoricoAberto] = useState(false)
  const [shareUrl, setShareUrl] = useState<string | null>(
    ficha.shareToken ? `${window.location.origin}/fichas/public/${ficha.shareToken}` : null,
  )
  const router = useRouter()
  const campanha = campanhas.find((c) => c.id === ficha.campanhaId) ?? null
  const { pedir, dialogo } = useConfirmacao()

  async function handleShare() {
    const { shareToken } = await shareFicha(ficha.id)
    setShareUrl(`${window.location.origin}/fichas/public/${shareToken}`)
  }

  async function handleUnshare() {
    await unshareFicha(ficha.id)
    setShareUrl(null)
  }

  function handleDelete() {
    pedir({
      titulo: `Excluir ${ficha.nome || 'esta ficha'}?`,
      texto: 'A ficha some para sempre e não dá para desfazer.',
      confirmar: 'Excluir ficha',
      perigo: true,
      aoConfirmar: async () => {
        await deleteFicha(ficha.id)
        router.push('/fichas')
        router.refresh()
      },
    })
  }

  // Contadores nas abas: reconhecer em vez de lembrar (o que ja tem conteudo).
  const totalRituais = ficha.rituais.c1.length + ficha.rituais.c2.length + ficha.rituais.c3.length + ficha.rituais.c4.length
  const contagem: Partial<Record<Tab, number>> = {
    combate: ficha.armas.length,
    habilidades: ficha.poderesClasse.length,
    rituais: totalRituais,
  }

  /** Setas, Home e End movem entre abas (padrao WAI-ARIA tabs). */
  function teclaAba(e: React.KeyboardEvent, i: number) {
    let alvo = -1
    if (e.key === 'ArrowRight') alvo = (i + 1) % TABS.length
    else if (e.key === 'ArrowLeft') alvo = (i - 1 + TABS.length) % TABS.length
    else if (e.key === 'Home') alvo = 0
    else if (e.key === 'End') alvo = TABS.length - 1
    if (alvo < 0) return
    e.preventDefault()
    setTab(TABS[alvo].key)
    document.getElementById(`aba-${TABS[alvo].key}`)?.focus()
  }

  // Inventário e Descrição (aparência, transtornos e notas) dividem a última coluna, em abas.
  // O bloco é montado em duas posições (uma escondida por CSS), por isso os ids levam um prefixo.
  const abasLaterais = (idBase: string) => {
    const abas = [
      { key: 'inventario' as const, label: `Inventário${ficha.itens.length > 0 ? ` (${ficha.itens.length})` : ''}` },
      { key: 'descricao' as const, label: 'Descrição' },
    ]
    return (
      <div>
        <div role="tablist" aria-label="Inventário e descrição" className="flex border-b-2 border-border text-foreground">
          {abas.map((a, i) => {
            const ativa = abaLateral === a.key
            return (
              <button
                key={a.key}
                id={`${idBase}-aba-${a.key}`}
                role="tab"
                type="button"
                aria-selected={ativa}
                aria-controls={`${idBase}-painel`}
                tabIndex={ativa ? 0 : -1}
                onClick={() => setAbaLateral(a.key)}
                onKeyDown={(e) => {
                  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
                  e.preventDefault()
                  const prox = abas[(i + (e.key === 'ArrowRight' ? 1 : abas.length - 1)) % abas.length]
                  setAbaLateral(prox.key)
                  document.getElementById(`${idBase}-aba-${prox.key}`)?.focus()
                }}
                className={`min-h-9 flex-1 px-2 py-1 text-base font-bold uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  ativa ? 'shadow-[0_2px_0_0_var(--primary)]' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                }`}
              >
                {a.label}
              </button>
            )
          })}
        </div>
        <fieldset id={`${idBase}-painel`} role="tabpanel" aria-labelledby={`${idBase}-aba-${abaLateral}`} disabled={!podeEditar} className={`${travavel} mt-2 space-y-4`}>
          {abaLateral === 'inventario' ? (
            <ItensSection />
          ) : (
            <>
              <AparenciaSection ehDono={ehDono} podeEditar={podeEditar} campanhas={campanhas} />
              <SanSection />
              <NotasCard />
            </>
          )}
        </fieldset>
      </div>
    )
  }

  return (
    <main className="w-full px-2 py-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <Link
          href={ficha.campanhaId ? `/campanhas/${ficha.campanhaId}` : '/fichas'}
          className="inline-flex min-h-8 items-center text-sm text-muted-foreground hover:text-foreground"
        >
          ← {ficha.campanhaId ? 'Campanha' : 'Fichas'}
        </Link>
        <div className="flex min-w-0 items-center gap-3">
          <p className="min-w-0 truncate text-sm text-muted-foreground">
            Campanha:{' '}
            {campanha || ficha.campanhaId ? (
              <Link href={`/campanhas/${ficha.campanhaId}`} className="font-medium text-foreground hover:text-primary">
                {campanha?.nome ?? 'ver campanha'}
              </Link>
            ) : (
              <span>ficha avulsa</span>
            )}
          </p>
        <div className="flex shrink-0 items-center gap-0.5">
          <SaveBadge />
          <BotaoHistorico aberto={historicoAberto} onAlternar={() => setHistoricoAberto((v) => !v)} className={botaoIcone} />
          {ehDono && (
            <button
              type="button"
              onClick={shareUrl ? handleUnshare : handleShare}
              title={shareUrl ? 'Descompartilhar' : 'Compartilhar'}
              aria-label={shareUrl ? 'Descompartilhar ficha' : 'Compartilhar ficha'}
              aria-pressed={shareUrl !== null}
              className={`${botaoIcone} ${shareUrl ? 'text-primary' : ''}`}
            >
              <Icone>
                <circle cx="18" cy="5" r="3" />
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="19" r="3" />
                <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
              </Icone>
            </button>
          )}
          <button type="button" onClick={() => window.print()} title="Imprimir" aria-label="Imprimir ficha" className={botaoIcone}>
            <Icone>
              <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
              <rect x="6" y="14" width="12" height="8" />
            </Icone>
          </button>
          {podeEditar && (
            <button
              type="button"
              onClick={alternarEdicao}
              disabled={jogo}
              aria-pressed={editando}
              title={jogo ? 'Desligue o modo de jogo para editar' : editando ? 'Terminar a edição dos atributos e perícias' : 'Editar os valores dos atributos e o atributo de cada perícia'}
              aria-label="Editar atributos e perícias"
              className={`${botaoIcone} disabled:opacity-40 ${editando ? 'bg-primary text-primary-foreground hover:bg-primary' : ''}`}
            >
              <Icone>
                <path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z" />
              </Icone>
            </button>
          )}
          <button
            type="button"
            onClick={() => setConfigAberta(true)}
            title="Configurações"
            aria-label="Abrir configurações da ficha"
            aria-haspopup="dialog"
            className={botaoIcone}
          >
            <Icone>
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
            </Icone>
          </button>
          {ehDono && (
            <button type="button" onClick={handleDelete} title="Excluir ficha" aria-label="Excluir ficha" className={`${botaoIcone} ml-3 border-l border-border pl-3 text-red-400`}>
              <Icone>
                <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" />
              </Icone>
            </button>
          )}
        </div>
        </div>
      </div>
      <div className="text-foreground">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-6 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] xl:grid-cols-3 2xl:grid-cols-4">
          {/* Coluna 1: identificação, atributos, recursos e defesa */}
          <div className="min-w-0 space-y-4">
            <h2 className="border-b-2 border-primary px-2 py-1 text-center text-base font-bold uppercase tracking-wider text-foreground">Agente</h2>
            <fieldset disabled={!podeEditar || jogo} className={travavel}>
              <HeaderSection donoNome={donoNome} />
            </fieldset>
            <fieldset disabled={!podeEditar} className={`${travavel} space-y-4`}>
              <AtributosCard />
              <RecursosCard />
            </fieldset>
          </div>

          {/* Coluna 2: perícias */}
          <fieldset disabled={!podeEditar} className={travavel}>
            <PericiaSection />
          </fieldset>

          {/* Coluna 3: avisos, dados e abas. Em telas médias desce para baixo, em largura total. */}
          <div className="min-w-0 space-y-4 lg:col-span-2 xl:col-span-1">
            <h2 className="border-b-2 border-primary px-2 py-1 text-center text-base font-bold uppercase tracking-wider text-foreground">Ações</h2>
          <div className="min-w-0 space-y-2 empty:hidden">
            {saveStatus === 'error' && erroSalvar && (
              <p role="alert" className="rounded border border-red-900/60 bg-red-950/40 px-2 py-1.5 text-xs text-red-300">
                Não salvou: {erroSalvar}
              </p>
            )}
            {shareUrl && (
              <input
                readOnly
                value={shareUrl}
                aria-label="Link público da ficha"
                className="w-full border-0 border-b border-muted-foreground/60 bg-transparent py-1 text-xs text-foreground focus:outline-none"
                onClick={(e) => (e.target as HTMLInputElement).select()}
              />
            )}
            {!ehDono && (
              <p
                role="note"
                className={`rounded border px-2 py-1.5 text-xs ${
                  podeEditar ? 'border-primary/50 bg-primary/10 text-primary' : 'border-border bg-muted/60 text-muted-foreground'
                }`}
              >
                {podeEditar
                  ? 'Ficha de outro jogador. O dono liberou a edição para você, mestre.'
                  : 'Ficha de outro jogador — somente leitura.'}
              </p>
            )}
          </div>

            <div className="hidden xl:block">
              <DicePanel />
            </div>

            <div role="tablist" aria-label="Seções da ficha" className="flex flex-wrap gap-x-1 border-b border-border">
              {TABS.map((t, i) => {
                const n = contagem[t.key]
                const ativa = tab === t.key
                return (
                  <button
                    key={t.key}
                    id={`aba-${t.key}`}
                    role="tab"
                    aria-selected={ativa}
                    aria-controls="painel-aba"
                    tabIndex={ativa ? 0 : -1}
                    onClick={() => setTab(t.key)}
                    onKeyDown={(e) => teclaAba(e, i)}
                    className={`flex min-h-10 items-center gap-1 px-2 text-sm uppercase tracking-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      ativa ? 'border-b-2 border-primary font-semibold text-foreground' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {t.label}
                    {n ? (
                      <span className="rounded-full bg-muted px-1.5 text-[11px] font-semibold text-foreground">{n}</span>
                    ) : null}
                  </button>
                )
              })}
            </div>

            <fieldset id="painel-aba" role="tabpanel" aria-labelledby={`aba-${tab}`} disabled={!podeEditar} className={`${travavel} space-y-4`}>
              {tab === 'combate' && (
                <>
                  <fieldset disabled={!podeEditar || jogo} className={travavel}>
                    <DefesaCard />
                  </fieldset>
                  <ArmasSection catalogo={catalogoArmas} />
                </>
              )}
              {tab === 'habilidades' && <PoderesSection />}
              {tab === 'rituais' && <RituaisSection />}
            </fieldset>

            {/* Até 2xl o inventário fica sob as abas; em telas largas vira a 4ª coluna. */}
            <div className="2xl:hidden">{abasLaterais('lateral-a')}</div>
          </div>

          {/* Coluna 4 (telas largas): inventário e descrição em abas, por último */}
          <div className="hidden min-w-0 2xl:block">{abasLaterais('lateral-b')}</div>
        </div>
      </div>

      <ConfiguracaoFicha aberto={configAberta} onFechar={() => setConfigAberta(false)} podeEditar={podeEditar} regrasDaCampanha={campanha?.regras ?? null} />
      <DiceTray />
      <RollToast />
      <IniciativaSync />
      <PainelHistorico aberto={historicoAberto} onFechar={() => setHistoricoAberto(false)} />
      {dialogo}
    </main>
  )
}

export default function FichaEditor({
  initialFicha,
  ehDono,
  podeEditar,
  temAvatar,
  donoNome,
  campanhas,
  catalogoArmas,
}: { initialFicha: FichaPersonagem } & Acesso) {
  return (
    <FichaProvider initialFicha={initialFicha}>
      <ModoJogoProvider>
        <EdicaoProvider>
        <RollProvider>
          <AvatarProvider temAvatarInicial={temAvatar}>
            <EditorInner ehDono={ehDono} podeEditar={podeEditar} donoNome={donoNome} campanhas={campanhas} catalogoArmas={catalogoArmas} />
          </AvatarProvider>
        </RollProvider>
        </EdicaoProvider>
      </ModoJogoProvider>
    </FichaProvider>
  )
}
