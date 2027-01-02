'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import {
  adicionarParticipante,
  atualizarCombate,
  atualizarParticipante,
  comecarCombate,
  criarCombate,
  excluirCombate,
  marcarCondicao,
  moverTurno,
  mudarPv,
  removerParticipante,
  esperarTurno,
  type AcaoDeEspera,
  rolarIniciativa,
  rolarIniciativasQueFaltam,
  type MudancaDoParticipante,
  type NovoParticipante,
} from '@/actions/combates'
import { NoPeDaTela, useBarraFixa } from '@/components/pe-da-tela'
import { BotaoTelaAcesa } from '@/components/tela-acesa'
import type { ActionResult } from '@/lib/api'
import { useConfirmacao } from '@/components/ConfirmDialog'
import { RollToast } from '@/components/ficha/RollToast'
import AdicionarAoCombate from './AdicionarAoCombate'
import AmeacaMiniPainel from './AmeacaMiniPainel'
import FichaMiniPainel from './FichaMiniPainel'
import LinhaParticipante, { DanoOuCura, type ParteDoDano } from './LinhaParticipante'
import RolagensDaCampanha from './RolagensDaCampanha'
import { useAtalhoDeTurno } from './useAtalhoDeTurno'
import { badgeCls, btnDanger, btnGhost, btnPrimary, cardCls, inputCls, secaoTitulo } from '@/components/ui-classes'
import type { CondicaoCatalogo, Combate, FichaCampanhaItem, ParticipanteCombate } from '@/lib/types'
import { repetirComAbaVisivel } from '@/lib/repetir-com-aba-visivel'
import { buscarCombates, comTurnoMovido, condicoesQueAcabaram, estaSurpreendido, proximoNaVez, soDoJogador } from '@/lib/combate-da-ficha'
import { calcularEfeitos } from '@/lib/condicoes-efeitos'
import { comQueda } from '@/lib/sem-conexao'
import { TELA_COM_COLUNA, useTela } from '@/lib/use-tela'

/** Sugestões quando o catálogo de condições ainda está vazio. O campo é livre: vale qualquer texto. */
const CONDICOES_PADRAO = [
  'Abalado', 'Agarrado', 'Apavorado', 'Atordoado', 'Caído', 'Cego', 'Confuso', 'Debilitado', 'Desprevenido',
  'Em chamas', 'Enjoado', 'Enredado', 'Envenenado', 'Exausto', 'Fatigado', 'Fraco', 'Imóvel', 'Inconsciente',
  'Indefeso', 'Lento', 'Machucado', 'Morrendo', 'Paralisado', 'Sangrando', 'Surdo', 'Vulnerável',
]

/** Lista e, ao lado, rolagens e resumo. */
const COM_COLUNA = 'grid-cols-1 lg:grid-cols-[minmax(0,1fr)_20rem] 2xl:grid-cols-[minmax(0,1fr)_26rem]'

const ATUALIZAR_MS = 8000
const ERRO_AO_ATUALIZAR = 'Não foi possível atualizar os combates'

const ERRO_SOME_EM_MS = 10000
const DESFAZER_SOME_EM_MS = 12000

/** d20 a menos na Iniciativa pelas condições, como na rolagem feita pela ficha. */
const penalidadeNaIniciativa = (p: ParticipanteCombate) =>
  calcularEfeitos([...p.condicoes, ...soDoJogador(p)]).dados({ atributo: 'agi', pericia: 'Iniciativa' }).valor

interface MudancaDePv {
  p: ParticipanteCombate
  variacao: number
  /** Falso = estabilizar. */
  morrendo?: boolean
}

/** Mudança de PV que ainda dá para desfazer. */
interface PvMudado {
  combateId: number
  texto: string
  alvos: { pid: string; variacao: number; morrendo?: boolean }[]
}

interface Props {
  campanhaId: number
  ehMestre: boolean
  iniciais: Combate[]
  /** Catálogo cadastrado no Painel Admin: vira a lista de sugestões e o texto ao passar o mouse. */
  condicoes: CondicaoCatalogo[]
  /** Fichas da campanha: o mestre as traz para o combate e o jogador só rola a iniciativa das próprias. */
  fichas: FichaCampanhaItem[]
  userId: number
}

export default function CombatesSecao({ campanhaId, ehMestre, iniciais, condicoes, fichas, userId }: Props) {
  const [combates, setCombates] = useState<Combate[]>(iniciais)
  const [selecionado, setSelecionado] = useState<number | null>(() => (iniciais.find((c) => c.ativo) ?? iniciais[0])?.id ?? null)
  /** Os iniciais são de quando a página abriu: até a primeira busca, lista vazia não quer dizer que não há combate. */
  const [conferido, setConferido] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  /** Mudanças ainda sem resposta do servidor. */
  const [enviando, setEnviando] = useState(0)
  const [novoNome, setNovoNome] = useState('')
  const [incluirAgentes, setIncluirAgentes] = useState(true)
  const [criando, setCriando] = useState(false)
  const [rolando, setRolando] = useState<string | null>(null)
  const [pvMudado, setPvMudado] = useState<PvMudado | null>(null)
  /** Condições que venceram na última passagem de turno. */
  const [acabaram, setAcabaram] = useState<string | null>(null)
  const { pedir, dialogo } = useConfirmacao()

  /** Conta início e fim de cada mudança: uma leitura que cruzou com alguma chega velha e é descartada. */
  const mudancas = useRef(0)
  const pendentes = useRef(0)
  /** Último estado que veio do servidor: é para ele que a tela volta se um envio falhar. */
  const confirmados = useRef(iniciais)
  const ativoVisto = useRef(iniciais.find((c) => c.ativo)?.id ?? null)

  const atual = combates.find((c) => c.id === selecionado) ?? null
  // Um combate ativo por campanha (a API também recusa).
  const emAndamento = combates.find((c) => c.ativo) ?? null

  const recarregar = useCallback(async () => {
    const antes = mudancas.current
    if (pendentes.current > 0) return
    const lista = await buscarCombates(campanhaId).catch(() => null)
    if (antes !== mudancas.current) return
    if (!lista) return setErro(ERRO_AO_ATUALIZAR)
    // Só o próprio aviso: o erro de uma ação continua na tela.
    setErro((e) => (e === ERRO_AO_ATUALIZAR ? null : e))
    confirmados.current = lista
    setCombates(lista)
    setConferido(true)
    // Combate que acabou de abrir passa à frente do que estava na tela.
    const ativo = lista.find((c) => c.ativo)?.id ?? null
    const abriu = ativo !== null && ativo !== ativoVisto.current
    ativoVisto.current = ativo
    setSelecionado((s) => (!abriu && s !== null && lista.some((c) => c.id === s) ? s : (ativo ?? lista[0]?.id ?? null)))
  }, [campanhaId])

  // Mestre, jogadores e escudo mexem no mesmo combate: a tela acompanha o servidor.
  useEffect(() => {
    void recarregar()
    return repetirComAbaVisivel(() => void recarregar(), ATUALIZAR_MS)
  }, [recarregar])

  useEffect(() => {
    if (!erro || erro === ERRO_AO_ATUALIZAR) return
    const t = setTimeout(() => setErro(null), ERRO_SOME_EM_MS)
    return () => clearTimeout(t)
  }, [erro])

  useEffect(() => {
    if (!pvMudado) return
    const t = setTimeout(() => setPvMudado(null), DESFAZER_SOME_EM_MS)
    return () => clearTimeout(t)
  }, [pvMudado])

  useEffect(() => {
    if (!acabaram) return
    const t = setTimeout(() => setAcabaram(null), DESFAZER_SOME_EM_MS)
    return () => clearTimeout(t)
  }, [acabaram])

  /** Muda a tela antes da resposta. */
  const adiantar = (id: number, como: (c: Combate) => Combate) => setCombates((lista) => lista.map((c) => (c.id === id ? como(c) : c)))

  /**
   * Manda uma mudança. Com várias a caminho, só a última resposta vai para a tela: as anteriores
   * ainda não têm o que foi feito depois delas. (O Next manda as actions em fila, na ordem.)
   */
  async function mudar<T>(pedido: Promise<ActionResult<T>>, ler: (dados: T) => Combate): Promise<T | null> {
    mudancas.current++
    pendentes.current++
    setEnviando((n) => n + 1)
    const r = await comQueda(pedido)
    mudancas.current++
    pendentes.current--
    setEnviando((n) => n - 1)
    if (r.ok) {
      const novo = ler(r.data)
      confirmados.current = confirmados.current.map((c) => (c.id === novo.id ? novo : c))
    } else setErro(r.error)
    if (pendentes.current === 0) setCombates(confirmados.current)
    return r.ok ? r.data : null
  }
  const mudarCombate = async (pedido: Promise<ActionResult<Combate>>) => (await mudar(pedido, (c) => c)) !== null

  async function mover(combate: Combate, passo: 1 | -1) {
    setAcabaram(null)
    adiantar(combate.id, (c) => comTurnoMovido(c, passo))
    const novo = await mudar(moverTurno(campanhaId, combate.id, passo), (c) => c)
    if (novo && passo === 1) setAcabaram((atual) => condicoesQueAcabaram(combate, novo) ?? atual)
  }

  function editar(combate: Combate, pid: string, mudanca: MudancaDoParticipante) {
    const { duracao, ...campos } = mudanca
    // A iniciativa reordena a lista: essa espera o servidor.
    if (mudanca.iniciativa === undefined) {
      adiantar(combate.id, (c) => ({
        ...c,
        participantes: c.participantes.map((p) => {
          if (p.id !== pid) return p
          if (!duracao) return { ...p, ...campos }
          const { [duracao.condicao]: _antiga, ...outras } = p.duracoes ?? {}
          return { ...p, ...campos, duracoes: duracao.rodadas > 0 ? { ...outras, [duracao.condicao]: duracao.rodadas } : outras }
        }),
      }))
    }
    void mudarCombate(atualizarParticipante(campanhaId, combate.id, pid, mudanca))
  }

  /** Aplica dano ou cura e deixa pronto o desfazer, com o que de fato mudou (o PV para em 0 e no máximo). */
  async function aplicarPv(combate: Combate, alvos: MudancaDePv[]): Promise<boolean> {
    setPvMudado(null)
    const feitos: { nome: string; pid: string; variacao: number; morrendo?: boolean; texto: string }[] = []
    let todos = true
    for (const { p, variacao, morrendo } of alvos) {
      const depois = (await mudar(mudarPv(campanhaId, combate.id, p.id, variacao, morrendo), (c) => c))?.participantes.find((x) => x.id === p.id)
      if (!depois) {
        todos = false
        continue
      }
      const mudou = depois.pvAtual - p.pvAtual
      const eraMorrendo = p.morrendo ?? false
      const mudouMorrendo = eraMorrendo !== (depois.morrendo ?? false)
      if (mudou === 0 && !mudouMorrendo) continue
      feitos.push({
        nome: p.nome,
        pid: p.id,
        variacao: mudou,
        ...(mudouMorrendo ? { morrendo: eraMorrendo } : {}),
        texto: morrendo === false ? `${p.nome}: estabilizado` : `${p.nome}: ${p.pvAtual} → ${depois.pvAtual} PV`,
      })
    }
    if (feitos.length > 0) {
      const [um] = feitos
      setPvMudado({
        combateId: combate.id,
        texto: feitos.length === 1 ? um.texto : `PV mudado em ${feitos.length} participantes`,
        alvos: feitos.map(({ pid, variacao, morrendo }) => ({ pid, variacao, morrendo })),
      })
    }
    return todos
  }

  async function desfazerPv() {
    if (!pvMudado) return
    setPvMudado(null)
    for (const { pid, variacao, morrendo } of pvMudado.alvos) await mudarCombate(mudarPv(campanhaId, pvMudado.combateId, pid, -variacao, morrendo))
  }

  async function rolar(combate: Combate, p: ParticipanteCombate) {
    if (rolando) return
    setRolando(p.id)
    await mudar(rolarIniciativa(campanhaId, combate.id, p.id, { penalidade: penalidadeNaIniciativa(p) }), (d) => d.combate)
    setRolando(null)
  }

  async function rolarQuemFalta(combate: Combate) {
    // A rolagem em grupo não conhece as condições: quem tem desconto rola antes, um a um.
    for (const p of combate.participantes) {
      const penalidade = p.semIniciativa ? penalidadeNaIniciativa(p) : 0
      if (penalidade > 0) await mudar(rolarIniciativa(campanhaId, combate.id, p.id, { penalidade, soSeFaltar: true }), (d) => d.combate)
    }
    await mudarCombate(rolarIniciativasQueFaltam(campanhaId, combate.id))
  }

  function pedirRolagem(combate: Combate, p: ParticipanteCombate) {
    if (p.semIniciativa) return void rolar(combate, p)
    pedir({
      titulo: `Rolar de novo a iniciativa de ${p.nome}?`,
      texto: `O resultado atual (${p.iniciativa}) será trocado e a ordem pode mudar.`,
      confirmar: 'Rolar de novo',
      aoConfirmar: () => void rolar(combate, p),
    })
  }

  function remover(combate: Combate, p: ParticipanteCombate) {
    pedir({
      titulo: `Tirar ${p.nome} do combate?`,
      texto: p.tipo === 'agente' ? 'A ficha não muda. Se voltar, entra sem iniciativa.' : 'Os PV, as condições e as notas deste inimigo se perdem.',
      confirmar: 'Tirar do combate',
      perigo: true,
      aoConfirmar: () => void mudarCombate(removerParticipante(campanhaId, combate.id, p.id)),
    })
  }

  async function criar(e: React.FormEvent) {
    e.preventDefault()
    const nome = novoNome.trim()
    if (!nome) return
    setCriando(true)
    setErro(null)
    mudancas.current++
    const r = await comQueda(criarCombate(campanhaId, nome, incluirAgentes))
    mudancas.current++
    setCriando(false)
    if (!r.ok) return setErro(r.error)
    confirmados.current = [r.data, ...confirmados.current]
    ativoVisto.current = r.data.id
    setCombates(confirmados.current)
    setSelecionado(r.data.id)
    setNovoNome('')
  }

  function excluir(c: Combate) {
    pedir({
      titulo: `Excluir o combate "${c.nome}"?`,
      texto: 'Isso não pode ser desfeito.',
      confirmar: 'Excluir combate',
      perigo: true,
      aoConfirmar: async () => {
        mudancas.current++
        const r = await comQueda(excluirCombate(campanhaId, c.id))
        mudancas.current++
        if (!r.ok) return setErro(r.error)
        confirmados.current = confirmados.current.filter((x) => x.id !== c.id)
        setCombates(confirmados.current)
        setSelecionado((s) => (s === c.id ? (confirmados.current[0]?.id ?? null) : s))
      },
    })
  }

  const avisos = (erro || pvMudado || acabaram) && (
    <>
      {erro && (
        <p role="alert" className="flex items-center gap-2 rounded-lg border border-destructive bg-card py-1 pl-3 pr-1 text-sm text-foreground shadow-lg">
          {erro}
          <button type="button" onClick={() => setErro(null)} aria-label="Fechar o aviso" className="flex h-10 w-10 shrink-0 items-center justify-center rounded hover:bg-accent">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </p>
      )}
      {acabaram && (
        <p role="status" className="flex items-center gap-2 rounded-lg border border-border bg-card py-1 pl-3 pr-1 text-sm text-foreground shadow-lg">
          Acabou: {acabaram}
          <button type="button" onClick={() => setAcabaram(null)} aria-label="Fechar o aviso" className="flex h-10 w-10 shrink-0 items-center justify-center rounded hover:bg-accent">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </p>
      )}
      {pvMudado && (
        <p role="status" className="flex items-center gap-2 rounded-lg border border-border bg-card py-1 pl-3 pr-1 text-sm text-foreground shadow-lg">
          {pvMudado.texto}
          <button type="button" onClick={() => void desfazerPv()} className="min-h-10 shrink-0 rounded px-3 font-semibold text-primary hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Desfazer
          </button>
        </p>
      )}
    </>
  )

  const formulario = (
    <form onSubmit={criar} className="flex flex-wrap items-end gap-3">
      <label className="min-w-0 flex-1 basis-64 text-xs text-muted-foreground">
        Novo combate
        <input
          value={novoNome}
          onChange={(e) => setNovoNome(e.target.value)}
          maxLength={255}
          placeholder="Ex.: Emboscada no galpão"
          className={`${inputCls} mt-1 w-full`}
        />
      </label>
      <label className="flex min-h-10 items-center gap-2 text-sm text-foreground">
        <input type="checkbox" checked={incluirAgentes} onChange={(e) => setIncluirAgentes(e.target.checked)} />
        Incluir os agentes da campanha
      </label>
      <button type="submit" disabled={criando || !novoNome.trim()} className={btnPrimary}>
        Criar combate
      </button>
    </form>
  )
  const rolagens = <RolagensDaCampanha campanhaId={campanhaId} ehMestre={ehMestre} fichas={fichas} userId={userId} altura="max-h-60" />

  return (
    <section className="space-y-4" aria-label="Combates">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={secaoTitulo}>
          Combates <span className="text-sm font-normal text-muted-foreground">({combates.length})</span>
        </h2>
        <div className="flex gap-2">
          <BotaoTelaAcesa className={btnGhost} onFalha={setErro} rotulo={<span className="max-sm:hidden">Tela acesa</span>} />
          <button type="button" className={btnGhost} onClick={() => void recarregar()}>
            Atualizar
          </button>
        </div>
      </div>

      {combates.length === 0 ? (
        <div className={`grid items-start gap-3 ${COM_COLUNA}`}>
          {conferido ? (
            <div className={`${cardCls} space-y-4`}>
              <div>
                <h3 className="font-semibold text-foreground">Nenhum combate ainda</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {ehMestre ? 'Crie um combate para controlar iniciativa, turnos e vida dos inimigos.' : 'O mestre ainda não abriu nenhum combate.'}
                </p>
              </div>
              {ehMestre && formulario}
            </div>
          ) : (
            <p role="status" className={`${cardCls} text-sm text-muted-foreground`}>
              {erro ? 'Os combates não carregaram. Toque em Atualizar.' : 'Carregando os combates…'}
            </p>
          )}
          {rolagens}
        </div>
      ) : (
        ehMestre && conferido && !emAndamento && <div className={cardCls}>{formulario}</div>
      )}

      {combates.length > 1 && (
        <div role="group" aria-label="Combates da campanha" className="flex flex-wrap gap-2">
          {combates.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={c.id === selecionado}
              onClick={() => setSelecionado(c.id)}
              className={`min-h-10 rounded border px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                c.id === selecionado ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground hover:bg-accent hover:text-foreground'
              }`}
            >
              {c.nome}
              {!c.ativo && <span className="ml-2 text-xs opacity-80">encerrado</span>}
            </button>
          ))}
        </div>
      )}

      {atual && (
        <Painel
          key={atual.id}
          combate={atual}
          ehMestre={ehMestre}
          enviando={enviando > 0}
          fichas={fichas}
          userId={userId}
          condicoes={condicoes}
          rolando={rolando}
          avisos={avisos}
          rolagens={rolagens}
          podeReabrir={emAndamento === null}
          onAtivo={(ativo) => void mudarCombate(atualizarCombate(campanhaId, atual.id, { ativo }))}
          onEditar={(pid, mudanca) => editar(atual, pid, mudanca)}
          onPv={(alvos) => aplicarPv(atual, alvos)}
          onRemover={(p) => remover(atual, p)}
          onAdicionar={(novo) => mudarCombate(adicionarParticipante(campanhaId, atual.id, novo))}
          onMover={(passo) => void mover(atual, passo)}
          onRolarTodos={() => void rolarQuemFalta(atual)}
          onComecar={() => void mudarCombate(comecarCombate(campanhaId, atual.id))}
          onExcluir={() => excluir(atual)}
          onRolar={(p) => pedirRolagem(atual, p)}
          onEspera={(pid, acao, texto) => void mudarCombate(esperarTurno(campanhaId, atual.id, pid, acao, texto))}
          onTirarDoJogador={(pid, nome) => {
            adiantar(atual.id, (c) => ({
              ...c,
              participantes: c.participantes.map((p) => (p.id === pid ? { ...p, condicoesJogador: p.condicoesJogador?.filter((x) => x !== nome) } : p)),
            }))
            void mudarCombate(marcarCondicao(campanhaId, atual.id, pid, nome, false))
          }}
        />
      )}

      {!atual && avisos && <NoPeDaTela lugar="aviso"><div className={AVISOS_NO_PE}>{avisos}</div></NoPeDaTela>}
      <RollToast />
      {dialogo}
    </section>
  )
}

// ——— Painel de um combate ———

/** No pé da tela: a lista é longa e o aviso no topo não seria visto. */
const AVISOS_NO_PE = 'flex flex-col items-start gap-2 sm:max-w-md'

interface PainelProps {
  combate: Combate
  ehMestre: boolean
  enviando: boolean
  fichas: FichaCampanhaItem[]
  userId: number
  condicoes: CondicaoCatalogo[]
  rolando: string | null
  /** Erro, desfazer e condições que acabaram. Falso = nada a avisar. */
  avisos: ReactNode
  /** Cartão das rolagens: no topo da coluna ou, sem ela, depois da lista. */
  rolagens: ReactNode
  /** false quando já há um combate ativo. */
  podeReabrir: boolean
  onAtivo: (ativo: boolean) => void
  onEditar: (pid: string, mudanca: MudancaDoParticipante) => void
  onPv: (alvos: MudancaDePv[]) => Promise<boolean>
  onRemover: (p: ParticipanteCombate) => void
  onAdicionar: (novo: NovoParticipante) => Promise<boolean>
  onMover: (passo: 1 | -1) => void
  onRolarTodos: () => void
  onComecar: () => void
  onExcluir: () => void
  onRolar: (p: ParticipanteCombate) => void
  onTirarDoJogador: (pid: string, nome: string) => void
  onEspera: (pid: string, acao: AcaoDeEspera, texto?: string) => void
}

function Painel({ combate, ehMestre, enviando, fichas, userId, condicoes, rolando, avisos, rolagens, podeReabrir, onAtivo, onEditar, onPv, onRemover, onAdicionar, onMover, onRolarTodos, onComecar, onExcluir, onRolar, onTirarDoJogador, onEspera }: PainelProps) {
  const temColuna = useTela(TELA_COM_COLUNA)
  const { participantes } = combate
  const preparando = combate.ativo && !combate.iniciado
  const emAndamento = combate.ativo && combate.iniciado
  const vazio = participantes.length === 0
  const emTurno = emAndamento ? participantes[combate.turnoAtual] : undefined
  const proximo = emAndamento && participantes.length > 1 ? proximoNaVez(combate) : undefined
  const agentes = participantes.filter((p) => p.fichaId !== undefined).length
  const faltam = participantes.filter((p) => p.semIniciativa).length

  /** Resumo aberto à mão. Vale até o turno passar; depois o painel volta a acompanhar quem age. */
  const [escolha, setEscolha] = useState<{ turno: string | undefined; pid: string | null } | null>(null)
  const [adicionando, setAdicionando] = useState<boolean | null>(null)
  /** Alvos do dano em vários; null = fora desse modo. */
  const [alvos, setAlvos] = useState<Record<string, ParteDoDano> | null>(null)
  const barraDeAlvos = useBarraFixa<HTMLDivElement>(alvos !== null)

  const minhas = useMemo(() => new Set(fichas.filter((f) => f.donoId === userId).map((f) => f.id)), [fichas, userId])
  const descricoes = useMemo(() => new Map(condicoes.map((c) => [c.nome.toLowerCase(), c.descricao])), [condicoes])
  const sugestoes = condicoes.length > 0 ? condicoes.map((c) => c.nome) : CONDICOES_PADRAO
  const agentesDeFora = fichas.filter((f) => !participantes.some((p) => p.fichaId === f.id))
  // Na preparação o mestre monta a lista; depois, o formulário só atrapalha a passagem dos turnos.
  const formularioAberto = adicionando ?? preparando

  const temResumo = (p: ParticipanteCombate) => p.fichaId !== undefined || (ehMestre && p.ameacaSlug !== undefined)
  const escolhido = escolha && escolha.turno === emTurno?.id ? escolha : null
  // Sem escolha: o mestre acompanha a vez e o jogador vê a própria ficha. Sem coluna ao lado, começa fechado.
  const padrao = temColuna
    ? ((ehMestre && emTurno && temResumo(emTurno) ? emTurno : undefined) ?? participantes.find((p) => p.fichaId !== undefined && minhas.has(p.fichaId)) ?? participantes.find(temResumo))
    : undefined
  const aberto = escolhido ? participantes.find((p) => p.id === escolhido.pid) : padrao

  useAtalhoDeTurno(ehMestre && emAndamento && !vazio, onMover)

  // Só para o mestre, que é quem passa o turno: no jogador a página rolaria sozinha.
  const turnoVisto = useRef(emTurno?.id)
  useEffect(() => {
    if (turnoVisto.current === emTurno?.id) return
    turnoVisto.current = emTurno?.id
    if (!ehMestre || !emTurno) return
    const calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document.getElementById(`participante-${emTurno.id}`)?.scrollIntoView({ block: 'nearest', behavior: calmo ? 'auto' : 'smooth' })
  }, [emTurno, ehMestre])

  const escolhidos = alvos ? participantes.filter((p) => alvos[p.id] && !p.pvOculto) : []

  async function danoEmVarios(variacao: number): Promise<boolean> {
    if (escolhidos.length === 0) return false
    const lista = escolhidos.map((p) => ({ p, variacao: alvos?.[p.id] === 'metade' ? Math.trunc(variacao / 2) : variacao })).filter((a) => a.variacao !== 0)
    const ok = await onPv(lista)
    if (ok) setAlvos(null)
    return ok
  }

  function resumoDe(p: ParticipanteCombate) {
    if (p.fichaId !== undefined) return <FichaMiniPainel fichaId={p.fichaId} pv={p.pvAtual} />
    if (p.ameacaSlug === undefined) return null
    return <AmeacaMiniPainel slug={p.ameacaSlug} nome={p.nome} condicoes={[...p.condicoes, ...soDoJogador(p), ...(estaSurpreendido(combate, p) ? ['Surpreendido'] : [])]} />
  }

  return (
    <div className="space-y-3">
      {/* Fica logo abaixo do cabeçalho do site (52px) ao rolar a lista. */}
      <div className="sticky top-[52px] z-20 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-lg border border-border bg-card p-3 shadow">
        <div className="min-w-0 flex-1 basis-56">
          <p role="status" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <span className={badgeCls}>{preparando ? 'Preparando' : `Rodada ${combate.rodada}`}</span>
            {preparando ? (
              <span>{vazio ? 'Sem participantes' : faltam > 0 ? `${agentes - faltam} de ${agentes} agentes rolaram a iniciativa` : 'Tudo pronto para começar'}</span>
            ) : combate.ativo ? (
              emTurno ? (
                <span>
                  Turno de <strong className="text-base text-foreground">{emTurno.nome}</strong>
                </span>
              ) : (
                <span>{combate.turnoAtual === -1 && !vazio ? 'Turno do mestre' : 'Sem participantes'}</span>
              )
            ) : (
              <span>Combate encerrado</span>
            )}
          </p>
          {emTurno && proximo && <p className="mt-0.5 truncate text-xs text-muted-foreground">Depois: {proximo.nome}</p>}
        </div>
        {ehMestre && combate.ativo && (
          <div className="flex w-full items-center gap-2 sm:w-auto">
            {preparando ? (
              <button type="button" className={`${btnPrimary} flex-1 sm:flex-none`} onClick={onComecar} disabled={enviando || vazio}>
                Começar
              </button>
            ) : (
              <>
                <button type="button" className={btnGhost} onClick={() => onMover(-1)} disabled={vazio} title="Voltar um turno (Shift + N)">
                  ← <span className="max-sm:sr-only">Anterior</span>
                </button>
                <button type="button" className={`${btnPrimary} flex-1 sm:flex-none`} onClick={() => onMover(1)} disabled={vazio} title="Passar o turno (N)">
                  Próximo turno →
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {ehMestre && (
        <div className="flex flex-wrap items-center gap-2">
          {combate.ativo && faltam > 0 && (
            <button type="button" className={btnGhost} onClick={onRolarTodos} disabled={enviando}>
              {faltam === agentes ? 'Rolar para todos' : `Rolar quem falta (${faltam})`}
            </button>
          )}
          {combate.ativo && (
            <button type="button" className={btnGhost} aria-expanded={formularioAberto} onClick={() => setAdicionando(!formularioAberto)}>
              {formularioAberto ? 'Fechar formulário' : '+ Participante'}
            </button>
          )}
          {combate.ativo && participantes.length > 1 && (
            <button type="button" className={btnGhost} aria-pressed={alvos !== null} onClick={() => setAlvos(alvos ? null : {})}>
              {alvos ? 'Cancelar dano em vários' : 'Dano em vários'}
            </button>
          )}
          <span role="status" className="min-w-16 text-xs text-muted-foreground">
            {enviando ? 'Salvando…' : ''}
          </span>
          <div className="ml-auto flex gap-2">
            <button
              type="button"
              className={btnGhost}
              onClick={() => onAtivo(!combate.ativo)}
              disabled={enviando || (!combate.ativo && !podeReabrir)}
              title={!combate.ativo && !podeReabrir ? 'Encerre o combate ativo antes de reabrir este' : undefined}
            >
              {combate.ativo ? 'Encerrar' : 'Reabrir'}
            </button>
            <button type="button" className={btnDanger} onClick={onExcluir}>
              Excluir
            </button>
          </div>
        </div>
      )}

      {ehMestre && combate.ativo && formularioAberto && <AdicionarAoCombate agentesDeFora={agentesDeFora} ocupado={enviando} onAdicionar={onAdicionar} />}

      <div className={`grid items-start gap-3 ${COM_COLUNA}`}>
        {vazio ? (
          <p className={`${cardCls} text-sm text-muted-foreground`}>{ehMestre && combate.ativo ? 'Nenhum participante. Adicione um inimigo ou um agente no formulário acima.' : 'Nenhum participante.'}</p>
        ) : (
          <ol className="min-w-0 space-y-2">
            {participantes.map((p, i) => (
              <LinhaParticipante
                key={p.id}
                p={p}
                ativo={emAndamento && i === combate.turnoAtual}
                ehMestre={ehMestre}
                emCombate={combate.ativo}
                surpreendido={combate.ativo && estaSurpreendido(combate, p)}
                podeSurpreender={ehMestre && combate.ativo && combate.rodada === 1}
                descricoes={descricoes}
                // O jogador rola uma vez por combate; de novo, só o mestre.
                podeRolar={p.fichaId !== undefined && (ehMestre || (minhas.has(p.fichaId) && p.semIniciativa === true))}
                rolando={rolando === p.id}
                aberto={aberto?.id === p.id}
                resumo={!temColuna && aberto?.id === p.id ? resumoDe(p) : undefined}
                parte={alvos ? (alvos[p.id] ?? null) : undefined}
                onParte={(parte) =>
                  setAlvos((atual) => {
                    const novo = { ...atual }
                    if (parte) novo[p.id] = parte
                    else delete novo[p.id]
                    return novo
                  })
                }
                onAbrir={temResumo(p) ? () => setEscolha({ turno: emTurno?.id, pid: aberto?.id === p.id && !temColuna ? null : p.id }) : undefined}
                onPv={(variacao) => onPv([{ p, variacao }])}
                onEstabilizar={ehMestre && emAndamento ? () => void onPv([{ p, variacao: p.pvAtual <= 0 ? 1 : 0, morrendo: false }]) : undefined}
                onEditar={(mudanca) => onEditar(p.id, mudanca)}
                onRemover={() => onRemover(p)}
                onRolar={() => onRolar(p)}
                onTirarDoJogador={(nome) => onTirarDoJogador(p.id, nome)}
                onEspera={emAndamento && (ehMestre || (p.fichaId !== undefined && minhas.has(p.fichaId))) ? (acao, texto) => onEspera(p.id, acao, texto) : undefined}
                ocupado={enviando}
              />
            ))}
          </ol>
        )}
        {temColuna && (
          <div className="sticky top-36 max-h-[calc(100vh-10rem)] space-y-3 overflow-y-auto">
            {rolagens}
            {(aberto && resumoDe(aberto)) ?? (!vazio && <aside className={`${cardCls} text-sm text-muted-foreground`}>Ninguém aqui tem ficha para mostrar.</aside>)}
          </div>
        )}
      </div>

      {!temColuna && rolagens}

      {avisos && <NoPeDaTela lugar="aviso"><div className={AVISOS_NO_PE}>{avisos}</div></NoPeDaTela>}

      {alvos && (
        <div ref={barraDeAlvos} className="sticky bottom-[calc(0.75rem+var(--pe))] z-20">
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-destructive bg-card p-3 shadow-lg" role="group" aria-label="Dano em vários">
            <p role="status" className="min-w-0 flex-1 basis-48 text-sm text-foreground">
              {escolhidos.length === 0 ? 'Marque os alvos na lista.' : escolhidos.map((p) => `${p.nome}${alvos[p.id] === 'metade' ? ' (metade)' : ''}`).join(', ')}
            </p>
            <DanoOuCura alvo="todos os alvos marcados" onPv={danoEmVarios} desligado={escolhidos.length === 0} />
            <button type="button" className={btnGhost} onClick={() => setAlvos(null)}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      <datalist id="condicoes-sugeridas">
        {sugestoes.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
    </div>
  )
}
