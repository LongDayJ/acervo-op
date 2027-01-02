'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ABRIR_BUSCA } from '@/components/global-search'
import { deleteFicha, shareFicha, unshareFicha } from '@/actions/fichas'
import { useConfirmacao } from '@/components/ConfirmDialog'
import { registrarRolagem } from '@/actions/campanhas'
import type { ResultadoFormula, ResultadoPericia } from '@/lib/dice'
import type { ActionResult } from '@/lib/api'
import type { ArmaCatalogo, CampanhaResumo, CondicaoCatalogo, FichaPersonagem } from '@/lib/types'
import { AvatarProvider } from './AvatarContext'
import { FichaProvider, useFicha } from './FichaContext'
import { DesfazerProvider } from './DesfazerContext'
import { RollProvider } from './RollContext'
import { transmitirRolagem } from '@/lib/rolagem-obs'
import { useTela } from '@/lib/use-tela'
import AvisoDeTurno from './AvisoDeTurno'
import BarraDaFicha from './BarraDaFicha'
import FaixaDeRecursos from './FaixaDeRecursos'
import { useAbaDoCelular, type AbaDoCelular } from './use-aba-do-celular'
import IniciativaSync from './IniciativaSync'
import SubidaSync from './SubidaSync'
import { ModoJogoProvider, useModoJogo } from './JogoContext'
import { ModoFocoProvider, useModoFoco } from './FocoContext'
import { EdicaoProvider, useEdicao } from './EdicaoContext'
import DiceTray, { DicePanel } from './DiceTray'
import { BotaoHistorico, PainelHistorico, RollToast } from './RollToast'
import { BotaoTelaAcesa } from '@/components/tela-acesa'
import RetratoObs from './RetratoObs'
import HeaderSection from './sections/HeaderSection'
import { AtributosCard, DefesaCard, NotasCard, RecursosCard } from './sections/StatsSection'
import CondicoesCard from './CondicoesCard'
import { CondicoesProvider, useCondicoes } from './CondicoesContext'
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
/** Em três colunas, o inventário vira aba e a descrição vai para a primeira coluna. */
const TABS_TRES: typeof TABS = [...TABS, { key: 'inventario', label: 'Inventário' }]
/** No modo foco não há 4ª coluna: inventário e descrição viram abas. */
const TABS_FOCO: typeof TABS = [...TABS, { key: 'inventario', label: 'Inventário' }, { key: 'descricao', label: 'Descrição' }]

function SaveBadge() {
  const { saveStatus, salvarAgora } = useFicha()
  const map = {
    idle: null,
    saving: <span className="text-xs text-muted-foreground">Salvando…</span>,
    saved: <span className="text-xs text-green-500">Salvo</span>,
    error: (
      <button type="button" onClick={salvarAgora} title="Tentar de novo" className="min-h-8 text-xs text-red-400 underline hover:text-red-300">
        Não salvo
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

/** Atalhos das telas médias, onde as colunas ficam empilhadas. No celular a ficha é em abas. */
const SECOES = [
  { id: 'secao-agente', rotulo: 'Agente' },
  { id: 'secao-pericias', rotulo: 'Perícias' },
  { id: 'secao-acoes', rotulo: 'Ações' },
  { id: 'secao-inventario', rotulo: 'Inventário' },
] as const

const ALTURA_DO_CABECALHO = 52

const tituloNoCelular = 'font-titulo text-xl font-bold text-foreground'

/** Falha de rede numa server action vira resultado, como o resto dos erros. */
const semLancar = <T,>(acao: Promise<ActionResult<T>>): Promise<ActionResult<T>> =>
  acao.catch(() => ({ ok: false, error: 'Servidor indisponível' }))

interface Acesso {
  ehDono: boolean
  podeEditar: boolean
  temAvatar: boolean
  donoNome: string | null
  campanhas: CampanhaResumo[]
  catalogoArmas?: ArmaCatalogo[]
  elementosDosItens?: Record<string, string>
  condicoes?: CondicaoCatalogo[]
}

/**
 * fieldset disabled trava de uma vez todos os campos nativos (leitura do mestre). Só onde não há busca,
 * filtro nem cartão que abre: nas outras partes cada controle que muda a ficha confere `podeEditar`.
 */
const travavel = 'm-0 min-w-0 border-0 p-0'
/** Cada coluna da ficha fica numa caixa própria. */
const caixa = 'min-w-0 rounded-lg border border-border bg-card p-3'
/* 40x40: alvo de toque confortavel (Lei de Fitts) e foco visivel */
const botaoIcone =
  'flex h-9 w-9 max-sm:h-11 max-sm:w-11 items-center justify-center rounded text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const itemDoMenu =
  'flex min-h-10 w-full items-center gap-3 rounded px-2 text-left text-sm text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

function EditorInner({ ehDono, podeEditar, donoNome, campanhas, catalogoArmas, elementosDosItens, condicoes = [] }: Omit<Acesso, 'temAvatar'>) {
  const { ficha, erroSalvar, salvarAgora } = useFicha()
  const { jogo } = useModoJogo()
  const celular = !useTela('(min-width: 640px)')
  const { aba, irParaAba } = useAbaDoCelular()
  const { foco: focoLigado, alternar: alternarFoco, colunas } = useModoFoco()
  // No celular o foco só enxuga as listas: o desenho em abas é o mesmo.
  const foco = focoLigado && !celular
  const tresColunas = !foco && !celular && colunas === 3
  const [menuAberto, setMenuAberto] = useState(false)
  const { editando, alternar: alternarEdicao } = useEdicao()
  const [tab, setTab] = useState<Tab>('combate')
  const [abaLateral, setAbaLateral] = useState<'inventario' | 'descricao'>('inventario')
  const [abaAgente, setAbaAgente] = useState<'agente' | 'descricao'>('agente')
  const [configAberta, setConfigAberta] = useState(false)
  const [historicoAberto, setHistoricoAberto] = useState(false)
  const [aviso, setAviso] = useState<AvisoDeExportacao | null>(null)
  const faixaRef = useRef<HTMLDivElement>(null)
  const { receberDoCombate } = useCondicoes()
  const [shareToken, setShareToken] = useState(ficha.shareToken)
  // O servidor não sabe o endereço do site: completa depois de montar.
  const [origem, setOrigem] = useState('')
  useEffect(() => setOrigem(window.location.origin), [])
  const shareUrl = shareToken ? `${origem}/fichas/public/${shareToken}` : null
  const router = useRouter()
  const campanha = campanhas.find((c) => c.id === ficha.campanhaId) ?? null
  const hrefDeVolta = campanha ? `/campanhas/${campanha.codigo}` : ficha.campanhaId ? '/campanhas' : '/fichas'
  const { pedir, dialogo } = useConfirmacao()

  // Clique fora ou Esc fecham o menu. O conteúdo segue montado (só escondido) para não perder o estado.
  useEffect(() => {
    if (!menuAberto) return
    const fora = (e: MouseEvent) => {
      if (!(e.target instanceof Element && e.target.closest('[data-menu-da-ficha]'))) setMenuAberto(false)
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
    setAviso(null)
    const r = await semLancar(shareFicha(ficha.id))
    if (!r.ok) return setAviso({ erro: true, texto: `Não consegui compartilhar: ${r.error}` })
    setShareToken(r.data.shareToken)
    setAviso({ erro: false, texto: `Ficha compartilhada. O link está em ${celular ? 'Combate' : 'Ações'}.` })
  }

  function handleUnshare() {
    pedir({
      titulo: 'Desativar o link público?',
      texto: 'Quem tem o link deixa de ver a ficha. Compartilhar de novo cria outro link.',
      confirmar: 'Desativar link',
      perigo: true,
      aoConfirmar: async () => {
        setAviso(null)
        const r = await semLancar(unshareFicha(ficha.id))
        if (r.ok) setShareToken(null)
        else setAviso({ erro: true, texto: `Não consegui desativar o link: ${r.error}` })
      },
    })
  }

  function handleDelete() {
    pedir({
      titulo: `Excluir ${ficha.nome || 'esta ficha'}?`,
      texto: 'A ficha some para sempre e não dá para desfazer.',
      confirmar: 'Excluir ficha',
      perigo: true,
      aoConfirmar: async () => {
        const r = await semLancar(deleteFicha(ficha.id))
        if (!r.ok) return setAviso({ erro: true, texto: `Não consegui excluir a ficha: ${r.error}` })
        router.push('/fichas')
        router.refresh()
      },
    })
  }

  const abasDaTela = foco ? TABS_FOCO : tresColunas ? TABS_TRES : TABS
  // Ao mudar de desenho numa aba que só existe no anterior, volta para Combate.
  const abaAtiva: Tab = abasDaTela.some((t) => t.key === tab) ? tab : 'combate'
  /** Conteúdo do painel de ações. No celular quem manda é a barra do pé, e Poderes junta habilidades e rituais. */
  const mostra = (t: Tab) => (celular ? (aba === 'poderes' ? t === 'habilidades' || t === 'rituais' : t === 'combate') : abaAtiva === t)

  /** Leva à seção sem deixá-la embaixo do cabeçalho e da faixa fixa, que muda de altura com os avisos. */
  function irPara(id: string) {
    const secao = document.getElementById(id)
    if (!secao) return
    secao.style.scrollMarginTop = `${(celular ? 8 : ALTURA_DO_CABECALHO) + (faixaRef.current?.offsetHeight ?? 0)}px`
    const semMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    secao.focus({ preventScroll: true })
    secao.scrollIntoView({ behavior: semMovimento ? 'auto' : 'smooth' })
  }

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

  /** Abas largas de cabeçalho de coluna. O painel de cada grupo leva o id `${idBase}-painel`. */
  function listaDeAbas<K extends string>(rotulo: string, idBase: string, abas: { key: K; label: string }[], atual: K, mudar: (k: K) => void) {
    return (
      <div role="tablist" aria-label={rotulo} className="flex border-b-2 border-border text-foreground">
        {abas.map((a, i) => {
          const ativa = atual === a.key
          return (
            <button
              key={a.key}
              id={`${idBase}-aba-${a.key}`}
              role="tab"
              type="button"
              aria-selected={ativa}
              aria-controls={`${idBase}-painel`}
              tabIndex={ativa ? 0 : -1}
              onClick={() => mudar(a.key)}
              onKeyDown={(e) => {
                if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
                e.preventDefault()
                const prox = abas[(i + (e.key === 'ArrowRight' ? 1 : abas.length - 1)) % abas.length]
                mudar(prox.key)
                document.getElementById(`${idBase}-aba-${prox.key}`)?.focus()
              }}
              className={`min-h-9 max-sm:min-h-11 flex-1 px-2 py-1 text-base font-bold uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                ativa ? 'shadow-[0_2px_0_0_var(--primary)]' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              }`}
            >
              {a.label}
            </button>
          )
        })}
      </div>
    )
  }

  // Inventário e Descrição (aparência, transtornos e notas) dividem a última coluna, em abas.
  // O bloco é montado em duas posições (uma escondida por CSS), por isso os ids levam um prefixo.
  const abasLaterais = (idBase: string) => {
    const atual = celular ? (aba === 'descricao' ? 'descricao' : 'inventario') : abaLateral
    const abas = [
      { key: 'inventario' as const, label: `Inventário${ficha.itens.length > 0 ? ` (${ficha.itens.length})` : ''}` },
      { key: 'descricao' as const, label: 'Descrição' },
    ]
    return (
      <div>
        {!celular && listaDeAbas('Inventário e descrição', idBase, abas, atual, setAbaLateral)}
        <fieldset
          id={`${idBase}-painel`}
          {...(celular ? { 'aria-label': atual === 'descricao' ? 'Descrição' : 'Inventário' } : { role: 'tabpanel', 'aria-labelledby': `${idBase}-aba-${atual}` })}
          disabled={!podeEditar && atual === 'descricao'}
          className={`${travavel} mt-2 space-y-4 max-sm:mt-0`}
        >
          {atual === 'inventario' ? (
            <ItensSection catalogoArmas={catalogoArmas} elementosDosItens={elementosDosItens} />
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

  const botaoHistorico = (emMenu: boolean) => (
    <BotaoHistorico
      aberto={historicoAberto}
      onAlternar={() => {
        setHistoricoAberto((v) => !v)
        setMenuAberto(false)
      }}
      className={emMenu ? itemDoMenu : botaoIcone}
      rotulo={emMenu ? 'Histórico de rolagens' : undefined}
    />
  )

  const botaoTelaAcesa = <BotaoTelaAcesa className={botaoIcone} onFalha={(texto) => setAviso({ erro: true, texto })} />

  const botaoEditar = (emMenu: boolean) =>
    podeEditar && (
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
        className={`${emMenu ? itemDoMenu : botaoIcone} disabled:opacity-40 ${editando ? 'bg-primary text-primary-foreground hover:bg-primary' : ''}`}
      >
        <Icone>
          <path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z" />
        </Icone>
        {emMenu && (editando ? 'Terminar edição' : 'Editar atributos e perícias')}
      </button>
    )

  /** Ações da ficha: só ícones na barra, ou com nome dentro do menu. `soRaras` tira as que já estão na barra do celular. */
  const acoes = (emMenu: boolean, soRaras = false) => {
    const classe = emMenu ? itemDoMenu : botaoIcone
    const nome = (texto: string) => (emMenu ? texto : undefined)
    return (
      <>
        {!soRaras && botaoHistorico(emMenu)}
        {ehDono && (
          <button
            type="button"
            onClick={() => {
              setMenuAberto(false)
              if (shareUrl) handleUnshare()
              else void handleShare()
            }}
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
        <ExportarPdf jogador={donoNome} className={classe} rotulo={nome('Imprimir (PDF)')} onAviso={setAviso} />
        {!soRaras && botaoEditar(emMenu)}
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

  const menuMais = (soRaras: boolean, doCelular?: React.ReactNode) => (
    <div data-menu-da-ficha className="relative">
      <button type="button" onClick={() => setMenuAberto((v) => !v)} aria-expanded={menuAberto} aria-label="Mais ações" title="Mais ações" className={botaoIcone}>
        <Icone>
          <circle cx="5" cy="12" r="1" />
          <circle cx="12" cy="12" r="1" />
          <circle cx="19" cy="12" r="1" />
        </Icone>
      </button>
      <div hidden={!menuAberto} className="absolute right-0 top-full z-40 mt-1 w-64 rounded-md border border-border bg-card p-1 shadow-2xl">
        {doCelular}
        {acoes(true, soRaras)}
      </div>
    </div>
  )

  /** No celular só a aba aberta aparece; nas outras telas a classe não faz nada. */
  const soNasAbas = (...abas: AbaDoCelular[]) => (abas.includes(aba) ? '' : 'max-sm:hidden')

  const totalDeRituais = Object.values(ficha.rituais).flat().length
  const totalDeHabilidades = ficha.poderesClasse.length + ficha.poderesParanormais.length
  const nomeDaCampanha = campanha?.nome ?? (ficha.campanhaId ? 'Campanha' : 'Fichas')

  const topoDoCelular = (
    <div className="-mx-2 mb-2 border-b border-border bg-card shadow-sm sm:hidden print:hidden">
      <div className="flex h-[52px] items-center pr-1">
        <Link
          href={hrefDeVolta}
          aria-label={`${ficha.nome || 'Sem nome'}. Voltar para ${nomeDaCampanha}`}
          className="flex h-full min-w-0 flex-1 items-center gap-1 pl-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <span className="shrink-0">
            <Icone>
              <path d="m15 18-6-6 6-6" />
            </Icone>
          </span>
          <span className="min-w-0">
            <span className="block truncate font-titulo text-lg font-bold leading-5 text-foreground">{ficha.nome || 'Sem nome'}</span>
            <span className="block truncate text-xs text-muted-foreground">{nomeDaCampanha}</span>
          </span>
        </Link>
        <SaveBadge />
        {/* Com o lápis ligado, o botão de terminar fica à vista. */}
        {editando && botaoEditar(false)}
        {botaoTelaAcesa}
        <button type="button" onClick={() => window.dispatchEvent(new Event(ABRIR_BUSCA))} aria-label="Buscar regras e itens" className={botaoIcone}>
          <Icone>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </Icone>
        </button>
        {menuMais(
          false,
          <>
            <button
              type="button"
              onClick={() => {
                irParaAba('descricao')
                setMenuAberto(false)
              }}
              aria-current={aba === 'descricao' ? 'true' : undefined}
              className={itemDoMenu}
            >
              <Icone>
                <path d="M4 4h12l4 4v12H4z" />
                <path d="M8 11h8M8 15h6" />
              </Icone>
              Descrição e notas
            </button>
            <button
              type="button"
              onClick={() => {
                alternarFoco()
                setMenuAberto(false)
              }}
              aria-pressed={focoLigado}
              className={itemDoMenu}
            >
              <Icone>
                <circle cx="12" cy="12" r="3" />
                <path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5" />
              </Icone>
              {focoLigado ? 'Sair do modo foco' : 'Modo foco'}
            </button>
          </>,
        )}
      </div>
      <FaixaDeRecursos key={aba} />
    </div>
  )

  const temInventarioProprio = !foco && !tresColunas

  return (
    <main className={`ficha-aberta w-full py-3 max-sm:pt-0 ${tresColunas ? 'px-2 sm:px-6 xl:px-12' : 'px-2'}`}>
      <div className="mb-2 flex items-center justify-between gap-2 max-sm:hidden">
        <Link
          href={hrefDeVolta}
          title={ficha.campanhaId ? 'Voltar para a campanha' : 'Voltar para Fichas'}
          aria-label={ficha.campanhaId ? 'Voltar para a campanha' : 'Voltar para Fichas'}
          className={`${botaoIcone} shrink-0`}
        >
          <Icone>
            <path d="m15 18-6-6 6-6" />
          </Icone>
        </Link>
        {/* No celular o nome da campanha e os botões não cabem na mesma linha: os botões descem. */}
        <div className="flex min-w-0 items-center gap-x-3 gap-y-1 max-md:flex-1 max-md:flex-wrap max-md:justify-end">
          <p className="min-w-0 max-w-full truncate max-md:mr-auto text-sm text-muted-foreground">
            Campanha:{' '}
            {campanha || ficha.campanhaId ? (
              <Link href={hrefDeVolta} className="font-medium text-foreground hover:text-primary">
                {campanha?.nome ?? 'ver campanha'}
              </Link>
            ) : (
              <span>ficha avulsa</span>
            )}
          </p>
        <div className="flex shrink-0 items-center gap-0.5 max-md:max-w-full max-md:flex-wrap max-md:justify-end">
          <SaveBadge />
          {botaoTelaAcesa}
          {foco ? (
            <>
              <button type="button" onClick={alternarFoco} aria-pressed className="toque mx-1 h-9 rounded border border-primary bg-primary px-3 text-sm font-semibold text-primary-foreground">
                Sair do foco
              </button>
              {menuMais(false)}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={alternarFoco}
                aria-pressed={false}
                title="Mostra menos coisa na tela"
                className="toque mx-1 h-9 rounded border border-primary px-3 text-sm font-semibold text-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Modo foco
              </button>
              <div className="hidden items-center gap-0.5 md:flex">{acoes(false)}</div>
              <div className="flex items-center gap-0.5 md:hidden">
                {botaoHistorico(false)}
                {botaoEditar(false)}
                {menuMais(true)}
              </div>
            </>
          )}
        </div>
        </div>
      </div>
      {/* Tudo o que acompanha a rolagem fica nesta faixa, logo abaixo do cabeçalho do site (52px). */}
      <div ref={faixaRef} className="sticky top-[52px] z-30 max-sm:top-0">
        {topoDoCelular}
        {erroSalvar && (
          <div role="alert" className="mb-2 flex items-center justify-between gap-2 rounded border border-red-800 bg-red-950 py-1 pl-3 pr-1 text-xs text-red-200 shadow print:hidden">
            <span className="line-clamp-3 min-w-0 break-words">Não salvou: {erroSalvar}</span>
            <button type="button" onClick={salvarAgora} className="min-h-9 shrink-0 rounded px-2 font-bold underline hover:bg-red-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              Tentar de novo
            </button>
          </div>
        )}
        {aviso && (
          <div
            role={aviso.erro ? 'alert' : 'status'}
            className={`mb-2 flex items-center justify-between gap-2 rounded border py-1 pl-3 pr-1 text-xs shadow print:hidden ${
              aviso.erro ? 'border-red-800 bg-red-950 text-red-200' : 'border-primary/50 bg-card text-primary'
            }`}
          >
            <span className="max-h-24 min-w-0 overflow-y-auto break-words">{aviso.texto}</span>
            <button type="button" onClick={() => setAviso(null)} aria-label="Fechar aviso" className="min-h-8 min-w-8 shrink-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">✕</button>
          </div>
        )}
        <AvisoDeTurno ehDono={ehDono} />
        <nav aria-label="Ir para a seção" className="mb-2 flex rounded border border-border bg-card shadow-sm max-sm:hidden print:hidden lg:hidden">
          {SECOES.filter((s) => s.id !== 'secao-inventario' || temInventarioProprio).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => irPara(s.id)}
              className="toque min-h-9 flex-1 px-1 text-xs font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              {s.rotulo}
            </button>
          ))}
        </nav>
      </div>
      <div className="text-foreground">
        <div className={`grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-3 ${foco || tresColunas ? 'lg:grid-cols-2' : 'lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] 2xl:grid-cols-4'}`}>
          {/* Coluna 1: identificação, atributos, recursos e defesa */}
          <div id="secao-agente" tabIndex={-1} className={`${caixa} space-y-4 focus:outline-none ${soNasAbas('agente')}`}>
            {tresColunas ? (
              listaDeAbas('Agente e descrição', 'agente', [{ key: 'agente', label: 'Agente' }, { key: 'descricao', label: 'Descrição' }], abaAgente, setAbaAgente)
            ) : (
              <h2 className="border-b-2 border-primary px-2 py-1 text-center text-base font-bold uppercase tracking-wider text-foreground max-sm:sr-only">Agente</h2>
            )}
            <div
              {...(tresColunas ? { id: 'agente-painel', role: 'tabpanel', 'aria-labelledby': `agente-aba-${abaAgente}` } : {})}
              className="space-y-4"
            >
              {tresColunas && abaAgente === 'descricao' ? (
                <fieldset disabled={!podeEditar} className={`${travavel} space-y-4`}>
                  <AparenciaSection ehDono={ehDono} podeEditar={podeEditar} campanhas={campanhas} />
                  <SanSection />
                  <NotasCard />
                </fieldset>
              ) : (
                <>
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
                </>
              )}
            </div>
          </div>

          {/* Coluna 2: perícias */}
          <div id="secao-pericias" tabIndex={-1} className={`${caixa} focus:outline-none ${soNasAbas('pericias')}`}>
            <PericiaSection />
          </div>

          {/* Coluna 3: avisos, dados e abas. Em telas médias desce para baixo, em largura total. */}
          <div className={`flex min-w-0 flex-col gap-4 lg:col-span-2 xl:col-span-1 ${soNasAbas('combate', 'poderes', 'inventario', 'descricao')}`}>
          <div id="secao-acoes" tabIndex={-1} className={`${caixa} flex-1 space-y-4 focus:outline-none ${soNasAbas('combate', 'poderes')}`}>
            <h2 className="border-b-2 border-primary px-2 py-1 text-center text-base font-bold uppercase tracking-wider text-foreground max-sm:sr-only">Ações</h2>
          <div className="min-w-0 space-y-2 empty:hidden">
            {shareUrl && (
              <input
                readOnly
                value={shareUrl}
                aria-label="Link público da ficha"
                className="w-full border-0 border-b border-muted-foreground/60 bg-transparent py-1 text-xs text-foreground focus:border-primary focus:outline-none"
                onClick={(e) => (e.target as HTMLInputElement).select()}
              />
            )}
            {!ehDono && (
              <p
                role="note"
                className={`rounded border px-2 py-1.5 text-xs ${
                  podeEditar ? 'border-primary/50 bg-primary/10 text-primary-forte' : 'border-border bg-muted/60 text-muted-foreground'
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

            <div className={soNasAbas('combate')}>
              <CondicoesCard catalogo={condicoes} />
            </div>

            <div role="tablist" aria-label="Seções da ficha" className="flex flex-wrap gap-x-1 border-b border-border max-sm:hidden">
              {abasDaTela.map((t, i) => {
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
                    className={`flex min-h-10 items-center gap-1 px-2 text-base font-bold uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      ativa ? 'border-b-2 border-primary text-foreground' : 'text-foreground/90 hover:text-foreground'
                    }`}
                  >
                    {t.label}
                  </button>
                )
              })}
            </div>

            <fieldset id="painel-aba" {...(celular ? { 'aria-label': aba === 'poderes' ? 'Poderes' : 'Combate' } : { role: 'tabpanel', 'aria-labelledby': `aba-${abaAtiva}` })} disabled={!podeEditar && abaAtiva === 'descricao'} className={`${travavel} space-y-4`}>
              {mostra('combate') && <ArmasSection catalogo={catalogoArmas} />}
              {mostra('habilidades') && (
                <>
                  {celular && (
                    <div className="flex items-center justify-between">
                      <h2 className={tituloNoCelular}>Habilidades</h2>
                      {/* Com muitas habilidades, os rituais ficam longe: um toque leva até eles. */}
                      {totalDeRituais > 0 && totalDeHabilidades > 0 && (
                        <button
                          type="button"
                          onClick={() => irPara('titulo-rituais')}
                          className="min-h-11 rounded px-2 text-sm font-semibold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          Ir para rituais ({totalDeRituais})
                        </button>
                      )}
                    </div>
                  )}
                  <PoderesSection />
                </>
              )}
              {mostra('rituais') && (
                <>
                  {celular && <h2 id="titulo-rituais" tabIndex={-1} className={`${tituloNoCelular} focus:outline-none`}>Rituais</h2>}
                  <RituaisSection />
                </>
              )}
              {mostra('inventario') && <ItensSection catalogoArmas={catalogoArmas} elementosDosItens={elementosDosItens} />}
              {mostra('descricao') && (
                <>
                  <AparenciaSection ehDono={ehDono} podeEditar={podeEditar} campanhas={campanhas} />
                  <SanSection />
                  <NotasCard />
                </>
              )}
            </fieldset>

          </div>
            {/* Até 2xl o inventário fica sob as abas; em telas largas vira a 4ª coluna. */}
            {temInventarioProprio && <div id="secao-inventario" tabIndex={-1} className={`${caixa} focus:outline-none 2xl:hidden ${soNasAbas('inventario', 'descricao')}`}>{abasLaterais('lateral-a')}</div>}
          </div>

          {/* Coluna 4 (telas largas): inventário e descrição em abas, por último */}
          {temInventarioProprio && <div className={`${caixa} hidden 2xl:block`}>{abasLaterais('lateral-b')}</div>}
        </div>
      </div>

      <ConfiguracaoFicha aberto={configAberta} onFechar={() => setConfigAberta(false)} podeEditar={podeEditar} regrasDaCampanha={campanha?.regras ?? null} />
      <BarraDaFicha aba={aba} onAba={irParaAba} />
      <DiceTray />
      <RollToast />
      <IniciativaSync onCombate={receberDoCombate} />
      <SubidaSync />
      <PainelHistorico aberto={historicoAberto} onFechar={() => setHistoricoAberto(false)} podeLimpar={ficha.campanhaId === null} aviso={ehDono && ficha.campanhaId !== null ? 'O mestre vê suas rolagens na campanha.' : undefined} />
      {dialogo}
    </main>
  )
}

/** Leva as rolagens da ficha para onde mais elas aparecem: o retrato do OBS e o histórico da campanha. */
function RolagensDaFicha({ ehDono, children }: { ehDono: boolean; children: React.ReactNode }) {
  const { id, campanhaId } = useFicha().ficha
  const aoTestar = useCallback((r: ResultadoPericia) => void transmitirRolagem(id, r.escolhido, r.bonus), [id])
  const aoRolar = useCallback(
    (r: ResultadoPericia | ResultadoFormula) => {
      if (campanhaId === null) return
      // Falha não atrapalha a ficha: a rolagem já valeu, só não aparece para o mestre.
      registrarRolagem(campanhaId, id, r).then(
        (res) => {
          if (!res.ok) console.error('[registrarRolagem]', res.error)
        },
        (erro: unknown) => console.error('[registrarRolagem]', erro),
      )
    },
    [id, campanhaId],
  )
  return (
    <RollProvider aoTestar={ehDono ? aoTestar : undefined} aoRolar={aoRolar}>
      {children}
    </RollProvider>
  )
}

export default function FichaEditor({
  initialFicha,
  ehDono,
  podeEditar,
  subidaLivre,
  temAvatar,
  donoNome,
  campanhas,
  catalogoArmas,
  elementosDosItens,
  condicoes,
}: { initialFicha: FichaPersonagem; subidaLivre: boolean } & Acesso) {
  return (
    <FichaProvider initialFicha={initialFicha} podeEditar={podeEditar} subidaLivre={subidaLivre}>
      <DesfazerProvider>
      <ModoJogoProvider>
      <ModoFocoProvider>
        <EdicaoProvider>
        <RolagensDaFicha ehDono={ehDono}>
          <AvatarProvider temAvatarInicial={temAvatar}>
          <CondicoesProvider fichaId={initialFicha.id}>
            <EditorInner ehDono={ehDono} podeEditar={podeEditar} donoNome={donoNome} campanhas={campanhas} catalogoArmas={catalogoArmas} elementosDosItens={elementosDosItens} condicoes={condicoes} />
          </CondicoesProvider>
          </AvatarProvider>
        </RolagensDaFicha>
        </EdicaoProvider>
      </ModoFocoProvider>
      </ModoJogoProvider>
      </DesfazerProvider>
    </FichaProvider>
  )
}
