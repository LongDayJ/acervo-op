'use client'

import { useEffect, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronLeft, Search } from 'lucide-react'
import {
  atualizarCampanha,
  desligarCodigoConvite,
  excluirCampanha,
  gerarCodigoConvite,
  mudarSubidas,
  removerMembro,
  sairDaCampanha,
  transferirMestria,
} from '@/actions/campanhas'
import { NoPeDaTela } from '@/components/pe-da-tela'
import { clonarFicha, criarFichaNaCampanha } from '@/actions/fichas'
import { RollProvider } from '@/components/ficha/RollContext'
import { comQueda } from '@/lib/sem-conexao'
import { useConfirmacao } from '@/components/ConfirmDialog'
import { ABRIR_BUSCA } from '@/components/global-search'
import { useRolagemPorAba } from '@/components/use-rolagem-por-aba'
import { badgeCls, btnDanger, btnGhost, btnPrimary, cardCls, inputCls, secaoTitulo } from '@/components/ui-classes'
import type { ActionResult } from '@/lib/api'
import type { CampanhaDetalhe, CondicaoCatalogo, Combate, FichaCampanhaItem, FichaListItem, RegrasCampanha, ResumoFicha } from '@/lib/types'
import AnotacoesDaSessao from './AnotacoesDaSessao'
import BarraDaCampanha, { type AbaDaCampanha } from './BarraDaCampanha'
import { CapaBanner, CapaEditor } from './CapaCampanha'
import CombateCompacto from './CombateCompacto'
import CombatesSecao from './CombatesSecao'
import EscudoMestre from './EscudoMestre'
import { ListaDeAgentes, ORDENS, type OrdemDosAgentes } from './ListaDeAgentes'
import RolagensDaCampanha from './RolagensDaCampanha'
import { useResumoDoGrupo } from './useResumoDoGrupo'

interface Props {
  campanha: CampanhaDetalhe
  fichas: FichaCampanhaItem[]
  /** PV, PE, SAN e defesa do grupo. Vazio para jogador. */
  resumo: ResumoFicha[]
  /** Fichas do usuario logado (todas), para trazer uma para a campanha. */
  minhasFichas: FichaListItem[]
  combates: Combate[]
  condicoes: CondicaoCatalogo[]
  /** Só para o atalho "cadastrar condições" no escudo. */
  ehAdmin: boolean
  userId: number
}

/** As rolagens ficam acima das abas: trocar de aba não apaga o histórico. */
export default function CampanhaView(props: Props) {
  return (
    <RollProvider>
      <Campanha {...props} />
    </RollProvider>
  )
}

function Campanha({ campanha, fichas, resumo, minhasFichas, combates, condicoes, ehAdmin, userId }: Props) {
  const router = useRouter()
  const [aba, setAba] = useState<AbaDaCampanha>('agentes')
  const guardarRolagem = useRolagemPorAba(aba)
  // Fica aqui para não se perder ao trocar de aba.
  const [ordem, setOrdem] = useState<OrdemDosAgentes>('nome')
  const [temCapa, setTemCapa] = useState(campanha.temCapa)
  const [versaoCapa, setVersaoCapa] = useState(0)
  const [pending, startTransition] = useTransition()
  const [erro, setErro] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  const ehMestre = campanha.papel === 'mestre'
  const codigo = campanha.codigoConvite ?? null
  const grupo = useResumoDoGrupo(campanha.id, resumo, ehMestre && (aba === 'agentes' || aba === 'escudo'))
  // O escudo e a aba de combates já trazem o combate: ao lado, ele ficaria repetido.
  const comLateral = aba !== 'combates' && aba !== 'escudo'
  const { pedir, dialogo } = useConfirmacao()

  const abas: { id: AbaDaCampanha; rotulo: string }[] = [
    { id: 'agentes', rotulo: `Agentes (${fichas.length})` },
    { id: 'jogadores', rotulo: `Participantes (${campanha.membros.length + 1})` },
    { id: 'combates', rotulo: 'Combates' },
    ...(ehMestre ? [{ id: 'escudo' as const, rotulo: 'Escudo do Mestre' }] : []),
    { id: 'config', rotulo: ehMestre ? 'Configurações' : 'Sair' },
  ]

  // A aba aberta vai para o endereço (#combates), para o link e o botão "voltar" funcionarem.
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (abas.some((a) => a.id === id)) setAba(id as AbaDaCampanha)
    // Só na montagem: depois disso a aba é controlada pelos cliques.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function irParaAba(id: AbaDaCampanha) {
    // No celular cada aba é uma tela; no computador a rolagem fica onde está.
    if (window.matchMedia('(width < 40rem)').matches && !guardarRolagem(id)) return
    setAba(id)
    window.history.replaceState(null, '', `#${id}`)
  }

  /** Setas, Home e End movem entre abas (padrão WAI-ARIA tabs). */
  function teclaAba(e: React.KeyboardEvent, i: number) {
    let alvo = -1
    if (e.key === 'ArrowRight') alvo = (i + 1) % abas.length
    else if (e.key === 'ArrowLeft') alvo = (i - 1 + abas.length) % abas.length
    else if (e.key === 'Home') alvo = 0
    else if (e.key === 'End') alvo = abas.length - 1
    if (alvo < 0) return
    e.preventDefault()
    irParaAba(abas[alvo].id)
    document.getElementById(`aba-camp-${abas[alvo].id}`)?.focus()
  }

  // Feedback de sucesso some sozinho (nao exige acao do usuario).
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), 4000)
    return () => clearTimeout(t)
  }, [aviso])

  /** Executa uma action e mostra o erro se houver. No sucesso, um texto vira aviso e a pagina se atualiza; uma funcao decide sozinha. */
  function rodar<T>(acao: () => Promise<ActionResult<T>>, aposSucesso?: ((data: T) => void) | string) {
    setErro(null)
    setAviso(null)
    startTransition(async () => {
      const res = await comQueda(acao())
      if (!res.ok) return setErro(res.error)
      if (typeof aposSucesso === 'function') return aposSucesso(res.data)
      if (aposSucesso) setAviso(aposSucesso)
      router.refresh()
    })
  }

  return (
    <main className="campanha-aberta space-y-4 px-4 py-4 max-sm:pt-0">
      <div className="sticky top-0 z-30 -mx-4 flex h-[52px] items-center border-b border-border bg-card pr-1 shadow-sm sm:hidden print:hidden">
        <Link
          href="/campanhas"
          aria-label={`${campanha.nome}. Voltar para Campanhas`}
          className="flex h-full min-w-0 flex-1 items-center gap-1 pl-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <ChevronLeft aria-hidden="true" className="size-5 shrink-0 text-foreground" />
          <span className="min-w-0">
            <span className="block truncate font-titulo text-lg font-bold leading-5 text-foreground">{campanha.nome}</span>
            <span className="block truncate text-xs text-muted-foreground">{ehMestre ? 'Você é o mestre' : 'Jogador'}</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event(ABRIR_BUSCA))}
          aria-label="Buscar no acervo"
          className="flex size-11 items-center justify-center rounded text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Search aria-hidden="true" className="size-5" />
        </button>
      </div>

      {/* No celular a descrição só aparece na primeira aba. */}
      {campanha.descricao && aba === 'agentes' && <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground sm:hidden">{campanha.descricao}</p>}

      <header className="max-sm:hidden">
        <div className="flex items-center gap-4">
          {/* Puxado para a esquerda: a seta, e não a borda do botão, alinha com as abas. */}
          <Link
            href="/campanhas"
            title="Voltar para Campanhas"
            aria-label="Voltar para Campanhas"
            className="-ml-2.5 -mr-3 flex size-10 shrink-0 items-center justify-center rounded text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronLeft aria-hidden="true" className="size-5" />
          </Link>
          <CapaBanner campanhaId={campanha.id} temCapa={temCapa} versao={versaoCapa} />
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h1 className="min-w-0 break-words font-titulo text-2xl font-bold leading-tight text-foreground">{campanha.nome}</h1>
              <span className={badgeCls}>{ehMestre ? 'Você é o mestre' : 'Jogador'}</span>
            </div>
            {campanha.descricao && <p className="max-w-[90ch] whitespace-pre-wrap break-words text-sm text-muted-foreground">{campanha.descricao}</p>}
          </div>
        </div>
      </header>

      {erro && (
        <p role="alert" className="rounded border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {erro}
        </p>
      )}
      {/* Fora do fluxo: nao desloca o layout (Doherty: resposta imediata e discreta). */}
      {aviso && (
        <NoPeDaTela lugar="rolagem">
          <p role="status" className="rounded-lg border border-border bg-card px-4 py-2 text-sm text-foreground shadow-lg">
            ✓ {aviso}
          </p>
        </NoPeDaTela>
      )}

      <div role="tablist" aria-label="Seções da campanha" className="flex flex-wrap gap-x-1 border-b border-border max-sm:hidden">
        {abas.map((a, i) => (
          <button
            key={a.id}
            id={`aba-camp-${a.id}`}
            type="button"
            role="tab"
            aria-selected={aba === a.id}
            aria-controls="painel-camp"
            tabIndex={aba === a.id ? 0 : -1}
            onClick={() => irParaAba(a.id)}
            onKeyDown={(e) => teclaAba(e, i)}
            className={`min-h-10 px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              aba === a.id ? 'border-b-2 border-primary font-semibold text-foreground' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {a.rotulo}
          </button>
        ))}
      </div>

      <div className={comLateral ? 'grid items-start gap-4 min-[1300px]:grid-cols-[20rem_minmax(0,1fr)]' : undefined}>
        <div id="painel-camp" role="tabpanel" aria-labelledby={`aba-camp-${aba}`} className="min-w-0 space-y-6">
          {aba === 'agentes' && (
            <FichasSecao
              campanha={campanha}
              fichas={fichas}
              resumo={grupo.resumo}
              aoAtualizar={() => void grupo.carregar()}
              minhasFichas={minhasFichas}
              ordem={ordem}
              aoOrdenar={setOrdem}
              pending={pending}
              rodar={rodar}
            />
          )}

          {aba === 'jogadores' && (
            <div className={ehMestre ? 'grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]' : undefined}>
              {ehMestre && (
                <ConviteRapido campanha={campanha} codigo={codigo} pending={pending} rodar={rodar} onAviso={setAviso} onErro={setErro} />
              )}
              <MembrosSecao
                campanha={campanha}
                fichas={fichas}
                userId={userId}
                ehMestre={ehMestre}
                pending={pending}
                rodar={rodar}
                pedir={pedir}
              />
            </div>
          )}

          {aba === 'combates' && <CombatesSecao campanhaId={campanha.id} ehMestre={ehMestre} iniciais={combates} condicoes={condicoes} fichas={fichas} userId={userId} />}

          {aba === 'escudo' && ehMestre && (
            <EscudoMestre campanhaId={campanha.id} fichas={fichas} userId={userId} resumo={grupo.resumo} erroDoResumo={grupo.erro} aoAtualizar={() => void grupo.carregar()} condicoes={condicoes} regras={campanha.regras} onAbrirConfig={() => irParaAba('config')} ehAdmin={ehAdmin} onAbrirCombates={() => irParaAba('combates')} />
          )}

          {aba === 'config' &&
            (ehMestre ? (
              <div className="grid items-start gap-6 lg:grid-cols-2">
                <section className="space-y-3">
                  <h2 className={secaoTitulo}>Capa</h2>
                  <div className={cardCls}>
                    <CapaEditor
                      campanhaId={campanha.id}
                      temCapa={temCapa}
                      onMudou={(v) => {
                        setTemCapa(v)
                        setVersaoCapa((n) => n + 1)
                      }}
                    />
                  </div>
                </section>
                <ConfigMestre campanha={campanha} codigo={codigo} pending={pending} rodar={rodar} pedir={pedir} />
              </div>
            ) : (
              <SairSecao campanhaId={campanha.id} pending={pending} rodar={rodar} pedir={pedir} />
            ))}
        </div>

        {comLateral && (
          <div className="grid min-w-0 items-start gap-4 md:max-[1299px]:grid-cols-2 min-[1300px]:order-first">
            <CombateCompacto campanhaId={campanha.id} ehMestre={ehMestre} onAbrirCombates={() => irParaAba('combates')} />
            {aba === 'agentes' && <RolagensDaCampanha campanhaId={campanha.id} ehMestre={ehMestre} fichas={fichas} userId={userId} />}
            {ehMestre && <AnotacoesDaSessao campanhaId={campanha.id} />}
          </div>
        )}
      </div>
      <BarraDaCampanha aba={aba} onAba={irParaAba} ehMestre={ehMestre} />
      {dialogo}
    </main>
  )
}

type Rodar = <T>(acao: () => Promise<ActionResult<T>>, aposSucesso?: ((data: T) => void) | string) => void
type Pedir = ReturnType<typeof useConfirmacao>['pedir']

// ——— Convite rapido (tarefa mais frequente do mestre, fica no topo) ———

function ConviteRapido({
  campanha,
  codigo,
  pending,
  rodar,
  onAviso,
  onErro,
}: {
  campanha: CampanhaDetalhe
  codigo: string | null
  pending: boolean
  rodar: Rodar
  onAviso: (msg: string | null) => void
  onErro: (msg: string | null) => void
}) {
  async function copiar(texto: string, rotulo: string) {
    try {
      await navigator.clipboard.writeText(texto)
      onErro(null)
      onAviso(`${rotulo} copiado`)
    } catch {
      onAviso(null)
      onErro('Não foi possível copiar. Selecione e copie manualmente.')
    }
  }

  if (!codigo) {
    return (
      <div className={`${cardCls} flex flex-wrap items-center justify-between gap-3 lg:order-last`}>
        <p className="text-sm text-muted-foreground">Os convites estão desligados. Ninguém novo consegue entrar.</p>
        <button type="button" disabled={pending} className={btnPrimary} onClick={() => rodar(() => gerarCodigoConvite(campanha.id))}>
          Ativar convites
        </button>
      </div>
    )
  }

  return (
    <div className={`${cardCls} flex flex-wrap items-center justify-between gap-3 lg:order-last`}>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Convidar jogadores</p>
        <code className="mt-1 block break-all text-sm text-foreground">{codigo}</code>
      </div>
      <div className="flex flex-wrap gap-2">
        {/* O link usa window.location, so existe no cliente: monta no clique (evita hydration mismatch). */}
        <button type="button" className={btnPrimary} onClick={() => copiar(`${window.location.origin}/convite/${codigo}`, 'Link')}>
          Copiar link
        </button>
        <button type="button" className={btnGhost} onClick={() => copiar(codigo, 'Código')}>
          Copiar código
        </button>
      </div>
    </div>
  )
}

// ——— Fichas ———

function FichasSecao({
  campanha,
  fichas,
  resumo,
  aoAtualizar,
  minhasFichas,
  ordem,
  aoOrdenar,
  pending,
  rodar,
}: {
  campanha: CampanhaDetalhe
  fichas: FichaCampanhaItem[]
  resumo: ResumoFicha[]
  aoAtualizar: () => void
  minhasFichas: FichaListItem[]
  ordem: OrdemDosAgentes
  aoOrdenar: (ordem: OrdemDosAgentes) => void
  pending: boolean
  rodar: Rodar
}) {
  const router = useRouter()
  const [novoNome, setNovoNome] = useState('')
  const [fichaTrazer, setFichaTrazer] = useState('')

  const queSobem = campanha.papel === 'mestre' ? resumo.filter((r) => !r.regraPatente).map((r) => r.id) : []
  const aoMudarSubidas = (ids: number[], variacao: 1 | -1) => rodar(() => mudarSubidas(campanha.id, ids, variacao), aoAtualizar)

  // Fichas que ainda nao estao nesta campanha.
  const trazíveis = minhasFichas.filter((f) => f.campanhaId !== campanha.id)

  const cabecalho = (
    <div className="relative flex flex-wrap items-center justify-between gap-3">
      <h2 className={secaoTitulo}>
        Agentes <span className="text-sm font-normal text-muted-foreground">({fichas.length})</span>
      </h2>
      {/* Uma acao principal em destaque; as alternativas ficam recolhidas (Lei de Hick). */}
      <div className="flex flex-wrap items-center gap-2">
        {fichas.length > 1 && (
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            Ordenar por
            <select
              value={ordem}
              onChange={(e) => {
                const escolhida = ORDENS.find((o) => o.id === e.target.value)
                if (escolhida) aoOrdenar(escolhida.id)
              }}
              className={inputCls}
            >
              {ORDENS.filter((o) => campanha.papel === 'mestre' || !o.soMestre).map((o) => (
                <option key={o.id} value={o.id}>
                  {o.rotulo}
                </option>
              ))}
            </select>
          </label>
        )}
        {queSobem.length > 0 && (
          <button type="button" disabled={pending} onClick={() => aoMudarSubidas(queSobem, 1)} className={btnGhost}>
            Liberar nível para todos
          </button>
        )}
        <details>
          <summary className={`${btnGhost} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>Outras formas</summary>
          <div className="absolute right-0 top-full z-20 mt-2 grid w-full max-w-3xl gap-6 rounded-lg border border-border bg-card p-4 shadow-lg md:grid-cols-2">
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault()
                rodar(
                  () => criarFichaNaCampanha(campanha.id, novoNome.trim()),
                  (ficha) => router.push(`/fichas/${ficha.codigo}`),
                )
              }}
            >
              <h3 className="text-sm font-semibold text-foreground">Ficha em branco</h3>
              <label className="block">
                <span className="sr-only">Nome do personagem</span>
                <input
                  maxLength={255}
                  value={novoNome}
                  onChange={(e) => setNovoNome(e.target.value)}
                  placeholder="Nome do personagem"
                  className={`${inputCls} w-full`}
                />
              </label>
              <button type="submit" disabled={pending} className={btnGhost}>
                Criar em branco
              </button>
            </form>

            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault()
                if (!fichaTrazer) return
                rodar(
                  () => clonarFicha(Number(fichaTrazer), campanha.id),
                  (ficha) => router.push(`/fichas/${ficha.codigo}`),
                )
              }}
            >
              <h3 className="text-sm font-semibold text-foreground">Trazer uma ficha existente</h3>
              <p className="text-xs text-muted-foreground">Cria uma cópia na campanha. A original não muda.</p>
              <select
                aria-label="Ficha para copiar"
                value={fichaTrazer}
                onChange={(e) => setFichaTrazer(e.target.value)}
                className={`${inputCls} w-full`}
                disabled={trazíveis.length === 0}
              >
                <option value="">{trazíveis.length === 0 ? 'Nenhuma ficha disponível' : 'Escolha a ficha'}</option>
                {trazíveis.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.nome ?? 'Sem nome'}
                    {f.classe ? ` — ${f.classe}` : ''}
                  </option>
                ))}
              </select>
              <button type="submit" disabled={pending || !fichaTrazer} className={btnGhost}>
                Copiar para a campanha
              </button>
            </form>
          </div>
        </details>
        <Link href={`/fichas/nova?campanha=${campanha.codigo}`} className={btnPrimary}>
          + Criar agente
        </Link>
      </div>
    </div>
  )

  if (fichas.length > 0) return <ListaDeAgentes fichas={fichas} resumo={resumo} minhasFichas={minhasFichas} ordem={ordem} cabecalho={cabecalho} aoMudarSubidas={aoMudarSubidas} pending={pending} />

  return (
    <section className="space-y-3">
      {cabecalho}
      <div className={`${cardCls} border-dashed py-8 text-center`}>
        <p className="font-medium text-foreground">Nenhuma ficha nesta campanha ainda</p>
        <p className="mt-1 text-sm text-muted-foreground">Crie um agente pelo passo a passo ou traga uma ficha que você já tem.</p>
      </div>
    </section>
  )
}

// ——— Membros ———

function Inicial({ nome }: { nome: string }) {
  return (
    <span
      aria-hidden
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary-forte"
    >
      {nome.trim().charAt(0).toUpperCase() || '?'}
    </span>
  )
}

/** Nome da pessoa e, embaixo, os agentes dela. */
function Pessoa({ nome, voce, agentes }: { nome: string; voce: boolean; agentes: string }) {
  return (
    <span className="flex min-w-0 items-center gap-3 text-foreground">
      <Inicial nome={nome} />
      <span className="min-w-0">
        <span className="block break-words">
          {nome}
          {voce ? ' (você)' : ''}
        </span>
        {agentes && <span className="block break-words text-xs text-muted-foreground">{agentes}</span>}
      </span>
    </span>
  )
}

function MembrosSecao({
  campanha,
  fichas,
  userId,
  ehMestre,
  pending,
  rodar,
  pedir,
}: {
  campanha: CampanhaDetalhe
  fichas: FichaCampanhaItem[]
  userId: number
  ehMestre: boolean
  pending: boolean
  rodar: Rodar
  pedir: Pedir
}) {
  const agentesDe = (id: number) => fichas.filter((f) => f.donoId === id).map((f) => f.nome ?? 'Sem nome').join(', ')

  return (
    <section className="space-y-3">
      <h2 className={secaoTitulo}>
        Participantes <span className="text-sm font-normal text-muted-foreground">({campanha.membros.length + 1})</span>
      </h2>
      <ul className={`${cardCls} divide-y divide-border p-0`}>
        <li className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
          <Pessoa nome={campanha.mestre.nome} voce={campanha.mestre.id === userId} agentes={agentesDe(campanha.mestre.id)} />
          <span className={badgeCls}>Mestre</span>
        </li>

        {campanha.membros.map((m) => (
          <li key={m.userId} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
            <Pessoa nome={m.nome} voce={m.userId === userId} agentes={agentesDe(m.userId)} />
            {ehMestre && (
              <span className="flex gap-2">
                <button
                  type="button"
                  disabled={pending}
                  className={btnGhost}
                  onClick={() =>
                    pedir({
                      titulo: `Transferir a mestria para ${m.nome}?`,
                      texto: 'Você passa a ser jogador desta campanha.',
                      confirmar: 'Transferir',
                      aoConfirmar: () => rodar(() => transferirMestria(campanha.id, m.userId)),
                    })
                  }
                >
                  Transferir mestria
                </button>
                <button
                  type="button"
                  disabled={pending}
                  className={btnDanger}
                  onClick={() =>
                    pedir({
                      titulo: `Remover ${m.nome}?`,
                      texto: 'As fichas dele ficam com ele, fora da campanha.',
                      confirmar: 'Remover',
                      perigo: true,
                      aoConfirmar: () => rodar(() => removerMembro(campanha.id, m.userId)),
                    })
                  }
                >
                  Remover
                </button>
              </span>
            )}
          </li>
        ))}

        {campanha.membros.length === 0 && (
          <li className="px-4 py-3 text-sm text-muted-foreground">
            Nenhum jogador ainda.{ehMestre ? (campanha.codigoConvite ? ' Envie o link de convite.' : ' Ative os convites para chamar jogadores.') : ''}
          </li>
        )}
      </ul>
    </section>
  )
}

// ——— Configuracoes do mestre (recolhidas: uso raro, fora do caminho principal) ———

function Recolhivel({ titulo, perigo, children }: { titulo: string; perigo?: boolean; children: React.ReactNode }) {
  return (
    <details className={`${cardCls} group ${perigo ? 'border-destructive/40' : ''}`}>
      <summary
        className={`flex min-h-8 max-sm:min-h-11 cursor-pointer list-none items-center justify-between text-sm font-semibold ${
          perigo ? 'text-destructive' : 'text-foreground'
        }`}
      >
        {titulo}
        <span aria-hidden className="text-muted-foreground transition-transform group-open:rotate-180">
          ▾
        </span>
      </summary>
      <div className="mt-3 space-y-2">{children}</div>
    </details>
  )
}

function ConfigMestre({
  campanha,
  codigo,
  pending,
  rodar,
  pedir,
}: {
  campanha: CampanhaDetalhe
  codigo: string | null
  pending: boolean
  rodar: Rodar
  pedir: Pedir
}) {
  const router = useRouter()
  const [nome, setNome] = useState(campanha.nome)
  const [descricao, setDescricao] = useState(campanha.descricao ?? '')
  const [confirmacao, setConfirmacao] = useState('')
  const [padronizar, setPadronizar] = useState(campanha.regras !== null)
  const [regras, setRegras] = useState<RegrasCampanha>(
    campanha.regras ?? { semSanidade: false, patente: false, nexExperiencia: false, municao: false, criticoBrutal: false },
  )

  return (
    <section className="space-y-3">
      <h2 className={secaoTitulo}>Configurações</h2>

      <Recolhivel titulo="Regras das fichas">
        <p className="text-xs text-muted-foreground">
          Padronize as regras opcionais para que todos os agentes da campanha usem as mesmas (por exemplo, todos com PD).
          Fichas que entrarem depois já seguem o padrão, e o dono da ficha deixa de poder mudar essas regras.
        </p>
        <label className="flex min-h-10 items-center gap-2 text-sm text-foreground">
          <input type="checkbox" checked={padronizar} onChange={(e) => setPadronizar(e.target.checked)} />
          Padronizar as regras desta campanha
        </label>
        <fieldset disabled={!padronizar} className="space-y-1 border-0 p-0 disabled:opacity-50">
          {(
            [
              ['semSanidade', 'Jogando sem Sanidade (PD no lugar de PE e SAN)'],
              ['patente', 'Evolução por patente'],
              ['nexExperiencia', 'NEX & Experiência'],
              ['municao', 'Contagem de munição'],
              ['criticoBrutal', 'Crítico brutal'],
            ] as const
          ).map(([chave, rotulo]) => (
            <label key={chave} className="flex min-h-9 items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={regras[chave] ?? false}
                onChange={(e) => setRegras((r) => ({ ...r, [chave]: e.target.checked }))}
              />
              {rotulo}
            </label>
          ))}
        </fieldset>
        <p className="text-xs text-amber-400">
          Ao salvar, as regras valem para todas as fichas da campanha. PV, PE e SAN máximos não são recalculados na hora:
          cada ficha se ajusta quando classe, NEX, Vigor ou Presença mudam, ou à mão.
        </p>
        <button
          type="button"
          disabled={pending}
          className={btnPrimary}
          onClick={() => rodar(() => atualizarCampanha(campanha.id, { regras: padronizar ? regras : null }), 'Regras salvas')}
        >
          Salvar regras
        </button>
      </Recolhivel>

      <Recolhivel titulo="Dados da campanha">
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault()
            rodar(() => atualizarCampanha(campanha.id, { nome: nome.trim(), descricao: descricao.trim() }), 'Dados salvos')
          }}
        >
          <label className="block text-xs text-muted-foreground">
            Nome
            <input
              required
              maxLength={255}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className={`${inputCls} mt-1 w-full`}
            />
          </label>
          <label className="block text-xs text-muted-foreground">
            Descrição
            <textarea
              maxLength={5000}
              rows={3}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              className={`${inputCls} mt-1 w-full resize-y`}
            />
          </label>
          <button type="submit" disabled={pending || !nome.trim()} className={btnPrimary}>
            Salvar
          </button>
        </form>
      </Recolhivel>

      <Recolhivel titulo="Gerenciar convite">
        {codigo ? (
          <>
            <p className="text-xs text-muted-foreground">
              Quem tiver o código ou o link entra na campanha. Se vazar, gere um novo: o antigo deixa de funcionar.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={pending}
                className={btnGhost}
                onClick={() =>
                  pedir({
                    titulo: 'Gerar um novo código?',
                    texto: 'O código e o link atuais deixam de funcionar.',
                    confirmar: 'Gerar novo código',
                    aoConfirmar: () => rodar(() => gerarCodigoConvite(campanha.id)),
                  })
                }
              >
                Gerar novo código
              </button>
              <button
                type="button"
                disabled={pending}
                className={btnDanger}
                onClick={() =>
                  pedir({
                    titulo: 'Desligar os convites?',
                    texto: 'Ninguém novo consegue entrar até você ativar de novo.',
                    confirmar: 'Desligar',
                    perigo: true,
                    aoConfirmar: () => rodar(() => desligarCodigoConvite(campanha.id)),
                  })
                }
              >
                Desligar convites
              </button>
            </div>
          </>
        ) : (
          <button type="button" disabled={pending} className={btnPrimary} onClick={() => rodar(() => gerarCodigoConvite(campanha.id))}>
            Ativar convites
          </button>
        )}
      </Recolhivel>

      <Recolhivel titulo="Apagar campanha" perigo>
        <p className="text-xs text-muted-foreground">
          As fichas dos jogadores não são apagadas: ficam com cada dono, fora da campanha. Para sair sem apagar,
          transfira a mestria antes.
        </p>
        <input
          value={confirmacao}
          onChange={(e) => setConfirmacao(e.target.value)}
          placeholder={`Digite "${campanha.nome}" para confirmar`}
          className={`${inputCls} w-full`}
          aria-label="Confirmação do nome da campanha"
        />
        <button
          type="button"
          disabled={pending || confirmacao !== campanha.nome}
          className={btnDanger}
          onClick={() => rodar(() => excluirCampanha(campanha.id), () => router.push('/campanhas'))}
        >
          Apagar campanha
        </button>
      </Recolhivel>
    </section>
  )
}

// ——— Sair (jogador) ———

function SairSecao({
  campanhaId,
  pending,
  rodar,
  pedir,
}: {
  campanhaId: number
  pending: boolean
  rodar: Rodar
  pedir: Pedir
}) {
  const router = useRouter()
  const [aberto, setAberto] = useState(false)
  const [fichas, setFichas] = useState<'manter' | 'excluir'>('manter')

  function sair() {
    rodar(() => sairDaCampanha(campanhaId, fichas), () => router.push('/campanhas'))
  }

  return (
    <section className={`${cardCls} max-w-2xl space-y-2`}>
      <h2 className="text-sm font-semibold text-foreground">Sair da campanha</h2>
      {!aberto ? (
        <button type="button" className={btnDanger} onClick={() => setAberto(true)}>
          Sair da campanha
        </button>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (fichas === 'excluir') {
              pedir({
                titulo: 'Excluir as suas fichas desta campanha?',
                texto: 'Isso não pode ser desfeito.',
                confirmar: 'Excluir e sair',
                perigo: true,
                aoConfirmar: sair,
              })
              return
            }
            sair()
          }}
        >
          <fieldset className="space-y-1 border-0 p-0">
            <legend className="mb-1 text-xs text-muted-foreground">O que fazer com as suas fichas nesta campanha?</legend>
            <label className="flex min-h-10 items-center gap-2 text-sm text-foreground">
              <input type="radio" name="fichas" checked={fichas === 'manter'} onChange={() => setFichas('manter')} />
              Manter as cópias (ficam como fichas avulsas)
            </label>
            <label className="flex min-h-10 items-center gap-2 text-sm text-foreground">
              <input type="radio" name="fichas" checked={fichas === 'excluir'} onChange={() => setFichas('excluir')} />
              Excluir as cópias
            </label>
          </fieldset>
          <div className="flex gap-2">
            <button type="submit" disabled={pending} className={btnDanger}>
              Confirmar saída
            </button>
            <button type="button" className={btnGhost} onClick={() => setAberto(false)}>
              Cancelar
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
