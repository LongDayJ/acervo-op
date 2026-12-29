'use client'

import { useEffect, useRef, useState } from 'react'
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
import { ModoFocoProvider, useModoFoco } from './FocoContext'
import { EdicaoProvider, useEdicao } from './EdicaoContext'
import DiceTray, { DicePanel } from './DiceTray'
import { BotaoHistorico, PainelHistorico, RollToast } from './RollToast'
import RetratoObs from './RetratoObs'
import HeaderSection from './sections/HeaderSection'
import { AtributosCard, DefesaCard, NotasCard, RecursosCard } from './sections/StatsSection'
import PericiaSection from './sections/PericiaSection'
import PoderesSection from './sections/PoderesSection'
import RituaisSection from './sections/RituaisSection'
import { ArmasSection, ItensSection } from './sections/EquipSection'
import SanSection from './sections/SanSection'
import ConfiguracaoFicha from './ConfiguracaoFicha'
import ExportarPdf, { type AvisoDeExportacao } from './ExportarPdf'
import AparenciaSection from './sections/AparenciaSection'

type Tab = 'combate' | 'habilidades' | 'rituais' | 'inventario' | 'descricao'

const TABS: { key: Tab; label: string }[] = [
  { key: 'combate', label: 'Combate' },
  { key: 'habilidades', label: 'Habilidades' },
  { key: 'rituais', label: 'Rituais' },
]
/** No modo foco não há 4ª coluna: inventário e descrição viram abas. */
const TABS_FOCO: typeof TABS = [...TABS, { key: 'inventario', label: 'Inventário' }, { key: 'descricao', label: 'Descrição' }]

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
const itemDoMenu =
  'flex min-h-10 w-full items-center gap-3 rounded px-2 text-left text-sm text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

function EditorInner({ ehDono, podeEditar, donoNome, campanhas, catalogoArmas }: Omit<Acesso, 'temAvatar'>) {
  const { ficha, saveStatus, erroSalvar } = useFicha()
  const { jogo } = useModoJogo()
  const { foco, alternar: alternarFoco } = useModoFoco()
  const [menuAberto, setMenuAberto] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const { editando, alternar: alternarEdicao } = useEdicao()
  const [tab, setTab] = useState<Tab>('combate')
  const [abaLateral, setAbaLateral] = useState<'inventario' | 'descricao'>('inventario')
  const [configAberta, setConfigAberta] = useState(false)
  const [historicoAberto, setHistoricoAberto] = useState(false)
  const [avisoPdf, setAvisoPdf] = useState<AvisoDeExportacao | null>(null)
  const [shareUrl, setShareUrl] = useState<string | null>(
    ficha.shareToken ? `${window.location.origin}/fichas/public/${ficha.shareToken}` : null,
  )
  const router = useRouter()
  const campanha = campanhas.find((c) => c.id === ficha.campanhaId) ?? null
  const { pedir, dialogo } = useConfirmacao()

  // Clique fora ou Esc fecham o menu. O conteúdo segue montado (só escondido) para não perder o estado.
  useEffect(() => {
    if (!menuAberto) return
    const fora = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuAberto(false)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuAberto(false)
    }
    document.addEventListener('mousedown', fora)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', fora)
      document.removeEventListener('keydown', esc)
    }
  }, [menuAberto])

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
    inventario: ficha.itens.length,
  }
  const abasDaTela = foco ? TABS_FOCO : TABS
  // Ao sair do foco numa aba que só existe nele, volta para Combate.
  const abaAtiva: Tab = abasDaTela.some((t) => t.key === tab) ? tab : 'combate'

  /** Setas, Home e End movem entre abas (padrao WAI-ARIA tabs). */
  function teclaAba(e: React.KeyboardEvent, i: number) {
    let alvo = -1
    if (e.key === 'ArrowRight') alvo = (i + 1) % abasDaTela.length
    else if (e.key === 'ArrowLeft') alvo = (i - 1 + abasDaTela.length) % abasDaTela.length
    else if (e.key === 'Home') alvo = 0
    else if (e.key === 'End') alvo = abasDaTela.length - 1
    if (alvo < 0) return
    e.preventDefault()
    setTab(abasDaTela[alvo].key)
    document.getElementById(`aba-${abasDaTela[alvo].key}`)?.focus()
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
            <ItensSection catalogoArmas={catalogoArmas} />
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

  /** Ações da ficha: só ícones na barra, ou com nome dentro do menu do modo foco. */
  const acoes = (emMenu: boolean) => {
    const classe = emMenu ? itemDoMenu : botaoIcone
    const nome = (texto: string) => (emMenu ? texto : undefined)
    return (
      <>
        <BotaoHistorico
          aberto={historicoAberto}
          onAlternar={() => {
            setHistoricoAberto((v) => !v)
            setMenuAberto(false)
          }}
          className={classe}
          rotulo={nome('Histórico de rolagens')}
        />
        {ehDono && (
          <button
            type="button"
            onClick={shareUrl ? handleUnshare : handleShare}
            title={shareUrl ? 'Descompartilhar' : 'Compartilhar'}
            aria-label={shareUrl ? 'Descompartilhar ficha' : 'Compartilhar ficha'}
            aria-pressed={shareUrl !== null}
            className={`${classe} ${shareUrl ? 'text-primary' : ''}`}
          >
            <Icone>
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
            </Icone>
            {nome(shareUrl ? 'Descompartilhar' : 'Compartilhar')}
          </button>
        )}
        {ehDono && <RetratoObs fichaId={ficha.id} className={classe} rotulo={nome('Retrato para o OBS')} />}
        <ExportarPdf jogador={donoNome} className={classe} rotulo={nome('Imprimir (PDF)')} onAviso={setAvisoPdf} />
        {podeEditar && (
          <button
            type="button"
            onClick={() => {
              alternarEdicao()
              setMenuAberto(false)
            }}
            disabled={jogo}
            aria-pressed={editando}
            title={jogo ? 'Desligue o modo de jogo para editar' : editando ? 'Terminar a edição dos atributos e perícias' : 'Editar os valores dos atributos e o atributo de cada perícia'}
            aria-label="Editar atributos e perícias"
            className={`${classe} disabled:opacity-40 ${editando ? 'bg-primary text-primary-foreground hover:bg-primary' : ''}`}
          >
            <Icone>
              <path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z" />
            </Icone>
            {nome(editando ? 'Terminar edição' : 'Editar atributos e perícias')}
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setConfigAberta(true)
            setMenuAberto(false)
          }}
          title="Configurações"
          aria-label="Abrir configurações da ficha"
          aria-haspopup="dialog"
          className={classe}
        >
          <Icone>
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
          </Icone>
          {nome('Configurações')}
        </button>
        {ehDono && (
          <button
            type="button"
            onClick={() => {
              setMenuAberto(false)
              handleDelete()
            }}
            title="Excluir ficha"
            aria-label="Excluir ficha"
            className={`${classe} ${emMenu ? 'mt-1 border-t border-border' : 'ml-3 border-l border-border pl-3'} text-red-400`}
          >
            <Icone>
              <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" />
            </Icone>
            {nome('Excluir ficha')}
          </button>
        )}
      </>
    )
  }

  return (
    <main className="w-full px-2 py-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <Link
          href={ficha.campanhaId ? `/campanhas/${ficha.campanhaId}` : '/fichas'}
          title={ficha.campanhaId ? 'Voltar para a campanha' : 'Voltar para Fichas'}
          aria-label={ficha.campanhaId ? 'Voltar para a campanha' : 'Voltar para Fichas'}
          className={`${botaoIcone} shrink-0`}
        >
          <Icone>
            <path d="m15 18-6-6 6-6" />
          </Icone>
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
          {foco ? (
            <>
              <button type="button" onClick={alternarFoco} aria-pressed className="mx-1 h-9 rounded border border-primary bg-primary px-3 text-sm font-semibold text-primary-foreground">
                Sair do foco
              </button>
              <div ref={menuRef} className="relative">
                <button type="button" onClick={() => setMenuAberto((v) => !v)} aria-expanded={menuAberto} aria-label="Mais ações" title="Mais ações" className={botaoIcone}>
                  <Icone>
                    <circle cx="5" cy="12" r="1" />
                    <circle cx="12" cy="12" r="1" />
                    <circle cx="19" cy="12" r="1" />
                  </Icone>
                </button>
                <div hidden={!menuAberto} className="absolute right-0 top-full z-40 mt-1 w-64 rounded-md border border-border bg-card p-1 shadow-2xl">
                  {acoes(true)}
                </div>
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={alternarFoco}
                aria-pressed={false}
                title="Mostra menos coisa na tela"
                className="mx-1 h-9 rounded border border-primary px-3 text-sm font-semibold text-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Modo foco
              </button>
              {acoes(false)}
            </>
          )}
        </div>
        </div>
      </div>
      <div className="text-foreground">
        <div className={`grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-6 xl:grid-cols-3 ${foco ? 'lg:grid-cols-2' : 'lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] 2xl:grid-cols-4'}`}>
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
            <fieldset disabled={!podeEditar || jogo} className={travavel}>
              <DefesaCard />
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
            {avisoPdf && (
              <p
                role={avisoPdf.erro ? 'alert' : 'status'}
                className={`flex items-start justify-between gap-2 rounded border px-2 py-1.5 text-xs ${
                  avisoPdf.erro ? 'border-red-900/60 bg-red-950/40 text-red-300' : 'border-primary/50 bg-primary/10 text-primary'
                }`}
              >
                {avisoPdf.texto}
                <button type="button" onClick={() => setAvisoPdf(null)} aria-label="Fechar aviso">✕</button>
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
              {abasDaTela.map((t, i) => {
                const n = contagem[t.key]
                const ativa = abaAtiva === t.key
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

            <fieldset id="painel-aba" role="tabpanel" aria-labelledby={`aba-${abaAtiva}`} disabled={!podeEditar} className={`${travavel} space-y-4`}>
              {abaAtiva === 'combate' && <ArmasSection catalogo={catalogoArmas} />}
              {abaAtiva === 'habilidades' && <PoderesSection />}
              {abaAtiva === 'rituais' && <RituaisSection />}
              {abaAtiva === 'inventario' && <ItensSection catalogoArmas={catalogoArmas} />}
              {abaAtiva === 'descricao' && (
                <>
                  <AparenciaSection ehDono={ehDono} podeEditar={podeEditar} campanhas={campanhas} />
                  <SanSection />
                  <NotasCard />
                </>
              )}
            </fieldset>

            {/* Até 2xl o inventário fica sob as abas; em telas largas vira a 4ª coluna. */}
            {!foco && <div className="2xl:hidden">{abasLaterais('lateral-a')}</div>}
          </div>

          {/* Coluna 4 (telas largas): inventário e descrição em abas, por último */}
          {!foco && <div className="hidden min-w-0 2xl:block">{abasLaterais('lateral-b')}</div>}
        </div>
      </div>

      <ConfiguracaoFicha aberto={configAberta} onFechar={() => setConfigAberta(false)} podeEditar={podeEditar} regrasDaCampanha={campanha?.regras ?? null} />
      <DiceTray />
      <RollToast />
      <IniciativaSync />
      <PainelHistorico aberto={historicoAberto} onFechar={() => setHistoricoAberto(false)} podeLimpar={ficha.campanhaId === null} />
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
      <ModoFocoProvider>
        <EdicaoProvider>
        <RollProvider>
          <AvatarProvider temAvatarInicial={temAvatar}>
            <EditorInner ehDono={ehDono} podeEditar={podeEditar} donoNome={donoNome} campanhas={campanhas} catalogoArmas={catalogoArmas} />
          </AvatarProvider>
        </RollProvider>
        </EdicaoProvider>
      </ModoFocoProvider>
      </ModoJogoProvider>
    </FichaProvider>
  )
}
