'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { atualizarCombate, criarCombate, excluirCombate, listarCombates, marcarCondicao, rolarIniciativa } from '@/actions/combates'
import { useConfirmacao } from '@/components/ConfirmDialog'
import IconeD20 from '@/components/ficha/IconeD20'
import FichaMiniPainel from './FichaMiniPainel'
import { badgeCls, btnDanger, btnGhost, btnPrimary, cardCls, inputCls, secaoTitulo } from '@/components/ui-classes'
import type { CondicaoCatalogo, Combate, ParticipanteCombate, RolagemIniciativa } from '@/lib/types'
import { repetirComAbaVisivel } from '@/lib/repetir-com-aba-visivel'
import { soDoJogador } from '@/lib/combate-da-ficha'

/** Sugestões quando o catálogo de condições ainda está vazio. O campo é livre: vale qualquer texto. */
const CONDICOES_PADRAO = [
  'Abalado', 'Agarrado', 'Apavorado', 'Atordoado', 'Caído', 'Cego', 'Confuso', 'Debilitado', 'Desprevenido',
  'Em chamas', 'Enjoado', 'Enredado', 'Envenenado', 'Exausto', 'Fatigado', 'Fraco', 'Imóvel', 'Inconsciente',
  'Indefeso', 'Lento', 'Machucado', 'Morrendo', 'Paralisado', 'Sangrando', 'Surdo', 'Vulnerável',
]

const SALVAR_APOS_MS = 700
const ATUALIZAR_JOGADOR_MS = 8000

/** Maior iniciativa age primeiro. O sort é estável: empate mantém a ordem em que foram inseridos. */
/** Copia só o que o jogador marcou; o resto continua como está na tela do mestre. */
function comMarcasDoJogador(combate: Combate, novo: Combate | undefined): Combate {
  if (!novo) return combate
  const marcas = new Map(novo.participantes.map((p) => [p.id, p.condicoesJogador]))
  return { ...combate, participantes: combate.participantes.map((p) => ({ ...p, condicoesJogador: marcas.get(p.id) })) }
}

function ordenar(lista: ParticipanteCombate[]): ParticipanteCombate[] {
  return [...lista].sort((a, b) => b.iniciativa - a.iniciativa)
}

type Patch = Partial<Pick<Combate, 'nome' | 'rodada' | 'turnoAtual' | 'ativo' | 'participantes'>>

interface Props {
  campanhaId: number
  ehMestre: boolean
  iniciais: Combate[]
  /** Catálogo cadastrado no Painel Admin: vira a lista de sugestões e o texto ao passar o mouse. */
  condicoes: CondicaoCatalogo[]
  /** Fichas do usuario logado: o jogador so rola a iniciativa dos proprios agentes. */
  minhasFichaIds: number[]
}

export default function CombatesSecao({ campanhaId, ehMestre, iniciais, condicoes, minhasFichaIds }: Props) {
  const [combates, setCombates] = useState<Combate[]>(iniciais)
  const [selecionado, setSelecionado] = useState<number | null>(() => (iniciais.find((c) => c.ativo) ?? iniciais[0])?.id ?? null)
  const [erro, setErro] = useState<string | null>(null)
  const [status, setStatus] = useState<'idle' | 'salvando' | 'salvo'>('idle')
  const [novoNome, setNovoNome] = useState('')
  const [incluirAgentes, setIncluirAgentes] = useState(true)
  const [criando, setCriando] = useState(false)
  const [rolagem, setRolagem] = useState<{ participanteId: string; r: RolagemIniciativa } | null>(null)
  const [rolando, setRolando] = useState<string | null>(null)
  const { pedir, dialogo } = useConfirmacao()

  const pendente = useRef<{ id: number; patch: Patch } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const atual = combates.find((c) => c.id === selecionado) ?? null
  // Um combate ativo por campanha (a API também recusa).
  const emAndamento = combates.find((c) => c.ativo) ?? null

  const recarregar = useCallback(async () => {
    const r = await listarCombates(campanhaId)
    if (!r.ok) return setErro(r.error)
    // Edição do mestre ainda não enviada vence a resposta do servidor.
    if (pendente.current) return
    setCombates(r.data)
    setSelecionado((s) => (s !== null && r.data.some((c) => c.id === s) ? s : (r.data.find((c) => c.ativo) ?? r.data[0])?.id ?? null))
  }, [campanhaId])

  // Outras abas (ex.: o escudo) podem ter mexido no combate desde o carregamento da página.
  useEffect(() => {
    void recarregar()
  }, [recarregar])

  // O mestre não recarrega a lista (perderia o que está digitando): só busca o que os jogadores marcaram.
  useEffect(() => {
    if (!ehMestre) return
    return repetirComAbaVisivel(async () => {
      const res = await fetch(`/api/campanhas/${campanhaId}/combates`, { cache: 'no-store' }).catch(() => null)
      if (!res?.ok) return
      const novos = (await res.json()) as Combate[]
      setCombates((lista) => lista.map((c) => comMarcasDoJogador(c, novos.find((n) => n.id === c.id))))
    }, ATUALIZAR_JOGADOR_MS)
  }, [ehMestre, campanhaId])

  // Jogadores veem o combate andar: atualiza sozinho.
  useEffect(() => {
    if (ehMestre) return
    return repetirComAbaVisivel(() => void recarregar(), ATUALIZAR_JOGADOR_MS)
  }, [ehMestre, recarregar])

  const enviar = useCallback(async () => {
    const p = pendente.current
    if (!p) return
    pendente.current = null
    setStatus('salvando')
    const r = await atualizarCombate(campanhaId, p.id, p.patch)
    if (!r.ok) {
      setErro(r.error)
      setStatus('idle')
      // Reabertura recusada: desfaz o que a tela já mostrava.
      if (p.patch.ativo) void recarregar()
      return
    }
    setErro(null)
    setStatus(pendente.current ? 'salvando' : 'salvo')
  }, [campanhaId, recarregar])

  // Não perde a edição ao sair da aba.
  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current)
      if (pendente.current) void enviar()
    }
  }, [enviar])

  function editar(patch: Patch) {
    if (!atual) return
    const id = atual.id
    setCombates((lista) => lista.map((c) => (c.id === id ? { ...c, ...patch } : c)))
    pendente.current = { id, patch: { ...(pendente.current?.id === id ? pendente.current.patch : {}), ...patch } }
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => void enviar(), SALVAR_APOS_MS)
  }

  function editarParticipante(pid: string, patch: Partial<ParticipanteCombate>) {
    if (!atual) return
    const mudouIniciativa = patch.iniciativa !== undefined
    const idDoTurno = atual.participantes[atual.turnoAtual]?.id
    let lista = atual.participantes.map((p) => (p.id === pid ? { ...p, ...patch } : p))
    let turnoAtual = atual.turnoAtual
    if (mudouIniciativa) {
      lista = ordenar(lista)
      turnoAtual = Math.max(0, lista.findIndex((p) => p.id === idDoTurno))
    }
    editar({ participantes: lista, turnoAtual })
  }

  async function tirarDoJogador(pid: string, nome: string) {
    if (!atual) return
    const r = await marcarCondicao(campanhaId, atual.id, pid, nome, false)
    if (!r.ok) return setErro(r.error)
    setCombates((lista) => lista.map((c) => (c.id === r.data.id ? comMarcasDoJogador(c, r.data) : c)))
  }

  async function rolar(pid: string) {
    if (!atual || rolando) return
    setRolando(pid)
    // Salva antes a edicao pendente do mestre, para o servidor nao trabalhar sobre dados velhos.
    if (timer.current) clearTimeout(timer.current)
    await enviar()
    const r = await rolarIniciativa(campanhaId, atual.id, pid)
    setRolando(null)
    if (!r.ok) return setErro(r.error)
    setErro(null)
    setCombates((lista) => lista.map((c) => (c.id === r.data.combate.id ? r.data.combate : c)))
    setRolagem({ participanteId: pid, r: r.data.rolagem })
  }

  function removerParticipante(pid: string) {
    if (!atual) return
    const idx = atual.participantes.findIndex((p) => p.id === pid)
    const lista = atual.participantes.filter((p) => p.id !== pid)
    // Se saiu alguém antes do turno atual, o turno recua para continuar na mesma pessoa.
    const turnoAtual = idx >= 0 && idx < atual.turnoAtual ? atual.turnoAtual - 1 : atual.turnoAtual
    editar({ participantes: lista, turnoAtual: Math.max(0, Math.min(turnoAtual, lista.length - 1)) })
  }

  function adicionarInimigo(nome: string, iniciativa: number, pv: number) {
    if (!atual) return
    const novo: ParticipanteCombate = {
      id: crypto.randomUUID(),
      nome,
      tipo: 'inimigo',
      iniciativa,
      pvAtual: pv,
      pvMax: pv,
      condicoes: [],
    }
    const idDoTurno = atual.participantes[atual.turnoAtual]?.id
    const lista = ordenar([...atual.participantes, novo])
    editar({ participantes: lista, turnoAtual: Math.max(0, lista.findIndex((p) => p.id === idDoTurno)) })
  }

  function proximoTurno() {
    if (!atual || atual.participantes.length === 0) return
    const proximo = atual.turnoAtual + 1
    if (proximo >= atual.participantes.length) editar({ turnoAtual: 0, rodada: atual.rodada + 1 })
    else editar({ turnoAtual: proximo })
  }

  function turnoAnterior() {
    if (!atual || atual.participantes.length === 0) return
    if (atual.turnoAtual > 0) return editar({ turnoAtual: atual.turnoAtual - 1 })
    if (atual.rodada > 1) editar({ turnoAtual: atual.participantes.length - 1, rodada: atual.rodada - 1 })
  }

  async function criar(e: React.FormEvent) {
    e.preventDefault()
    const nome = novoNome.trim()
    if (!nome) return
    setCriando(true)
    setErro(null)
    const r = await criarCombate(campanhaId, nome, incluirAgentes)
    setCriando(false)
    if (!r.ok) return setErro(r.error)
    setCombates((lista) => [r.data, ...lista])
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
        const r = await excluirCombate(campanhaId, c.id)
        if (!r.ok) return setErro(r.error)
        setCombates((lista) => lista.filter((x) => x.id !== c.id))
        setSelecionado((s) => (s === c.id ? null : s))
      },
    })
  }

  return (
    <section className="space-y-4" aria-label="Combates">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={secaoTitulo}>
          Combates <span className="text-sm font-normal text-muted-foreground">({combates.length})</span>
        </h2>
        <button type="button" className={btnGhost} onClick={() => void recarregar()}>
          Atualizar
        </button>
      </div>

      {erro && (
        <p role="alert" className="rounded border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {erro}
        </p>
      )}

      {ehMestre && (
        <form onSubmit={criar} className={`${cardCls} flex flex-wrap items-end gap-3`}>
          <label className="min-w-0 flex-1 text-xs text-muted-foreground">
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
          <button type="submit" disabled={criando || !novoNome.trim() || emAndamento !== null} className={btnPrimary}>
            Criar combate
          </button>
          {emAndamento && <p className="w-full text-xs text-muted-foreground">Encerre o combate “{emAndamento.nome}” para criar outro.</p>}
        </form>
      )}

      {combates.length === 0 ? (
        <div className={`${cardCls} border-dashed py-8 text-center`}>
          <p className="font-medium text-foreground">Nenhum combate ainda</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {ehMestre ? 'Crie um combate para controlar iniciativa, turnos e vida dos inimigos.' : 'O mestre ainda não abriu nenhum combate.'}
          </p>
        </div>
      ) : (
        <div role="tablist" aria-label="Combates da campanha" className="flex flex-wrap gap-2">
          {combates.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={c.id === selecionado}
              onClick={() => setSelecionado(c.id)}
              className={`min-h-9 rounded border px-3 text-sm ${
                c.id === selecionado ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground hover:bg-accent hover:text-foreground'
              }`}
            >
              {c.nome}
              {!c.ativo && <span className="ml-2 text-[11px] opacity-80">encerrado</span>}
            </button>
          ))}
        </div>
      )}

      {atual && (
        <Painel
          combate={atual}
          ehMestre={ehMestre}
          status={status}
          onEditar={editar}
          onParticipante={editarParticipante}
          onRemover={removerParticipante}
          onAdicionarInimigo={adicionarInimigo}
          onProximo={proximoTurno}
          onAnterior={turnoAnterior}
          onExcluir={() => excluir(atual)}
          condicoes={condicoes}
          podeRolar={(p) => p.tipo === 'agente' && p.fichaId !== undefined && (ehMestre || minhasFichaIds.includes(p.fichaId))}
          onRolar={(pid) => void rolar(pid)}
          onTirarDoJogador={(pid, nome) => void tirarDoJogador(pid, nome)}
          rolando={rolando}
          rolagem={rolagem}
          podeReabrir={emAndamento === null}
        />
      )}
      {dialogo}
    </section>
  )
}

// ——— Painel de um combate ———

interface PainelProps {
  /** false quando já há um combate ativo. */
  podeReabrir: boolean
  onTirarDoJogador: (participanteId: string, nome: string) => void
  combate: Combate
  ehMestre: boolean
  status: 'idle' | 'salvando' | 'salvo'
  onEditar: (patch: Patch) => void
  onParticipante: (id: string, patch: Partial<ParticipanteCombate>) => void
  onRemover: (id: string) => void
  onAdicionarInimigo: (nome: string, iniciativa: number, pv: number) => void
  onProximo: () => void
  onAnterior: () => void
  onExcluir: () => void
  condicoes: CondicaoCatalogo[]
  podeRolar: (p: ParticipanteCombate) => boolean
  onRolar: (participanteId: string) => void
  rolando: string | null
  rolagem: { participanteId: string; r: RolagemIniciativa } | null
}

function Painel({ combate, ehMestre, status, onEditar, onParticipante, onRemover, onAdicionarInimigo, onProximo, onAnterior, onExcluir, condicoes, podeRolar, onRolar, rolando, rolagem, podeReabrir, onTirarDoJogador }: PainelProps) {
  const [nome, setNome] = useState('')
  const [iniciativa, setIniciativa] = useState('0')
  const [pv, setPv] = useState('10')
  const [fichaEscolhida, setFichaEscolhida] = useState<number | null>(null)

  const emTurno = combate.ativo ? combate.participantes[combate.turnoAtual] : undefined
  const vivos = useMemo(() => combate.participantes.length, [combate.participantes])
  const descricoes = useMemo(() => new Map(condicoes.map((c) => [c.nome.toLowerCase(), c.descricao])), [condicoes])
  // Painel ao lado: comeca na primeira ficha da lista; trocar clicando no agente.
  const fichaDoPainel =
    fichaEscolhida !== null && combate.participantes.some((p) => p.fichaId === fichaEscolhida)
      ? fichaEscolhida
      : (combate.participantes.find((p) => p.fichaId !== undefined)?.fichaId ?? null)
  const sugestoes = condicoes.length > 0 ? condicoes.map((c) => c.nome) : CONDICOES_PADRAO

  function adicionar(e: React.FormEvent) {
    e.preventDefault()
    const n = nome.trim()
    if (!n) return
    onAdicionarInimigo(n, Math.trunc(Number(iniciativa)) || 0, Math.max(0, Math.trunc(Number(pv)) || 0))
    setNome('')
  }

  return (
    <div className="space-y-3">
      <div className={`${cardCls} flex flex-wrap items-center justify-between gap-3`}>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span className={badgeCls}>Rodada {combate.rodada}</span>
            {combate.ativo ? (
              emTurno ? (
                <span>
                  Turno de <strong className="text-foreground">{emTurno.nome}</strong>
                </span>
              ) : (
                <span>Sem participantes</span>
              )
            ) : (
              <span>Combate encerrado</span>
            )}
          </p>
        </div>
        {ehMestre && (
          <div className="flex flex-wrap items-center gap-2">
            <span role="status" aria-live="polite" className="min-w-16 text-right text-xs text-muted-foreground">
              {status === 'salvando' ? 'Salvando…' : status === 'salvo' ? 'Salvo' : ''}
            </span>
            <button type="button" className={btnGhost} onClick={onAnterior} disabled={!combate.ativo || vivos === 0}>
              ← Anterior
            </button>
            <button type="button" className={btnPrimary} onClick={onProximo} disabled={!combate.ativo || vivos === 0}>
              Próximo turno →
            </button>
            <button
              type="button"
              className={btnGhost}
              onClick={() => onEditar({ ativo: !combate.ativo })}
              disabled={!combate.ativo && !podeReabrir}
              title={!combate.ativo && !podeReabrir ? 'Encerre o combate ativo antes de reabrir este' : undefined}
            >
              {combate.ativo ? 'Encerrar' : 'Reabrir'}
            </button>
            <button type="button" className={btnDanger} onClick={onExcluir}>
              Excluir
            </button>
          </div>
        )}
      </div>

      {ehMestre && (
        <form onSubmit={adicionar} className={`${cardCls} flex flex-wrap items-end gap-2`}>
          <label className="min-w-0 flex-[2_1_10rem] text-xs text-muted-foreground">
            Adicionar inimigo
            <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={100} placeholder="Nome" className={`${inputCls} mt-1 w-full`} />
          </label>
          <label className="w-24 text-xs text-muted-foreground">
            Iniciativa
            <input type="number" value={iniciativa} onChange={(e) => setIniciativa(e.target.value)} className={`${inputCls} mt-1 w-full`} />
          </label>
          <label className="w-24 text-xs text-muted-foreground">
            PV
            <input type="number" min={0} value={pv} onChange={(e) => setPv(e.target.value)} className={`${inputCls} mt-1 w-full`} />
          </label>
          <button type="submit" disabled={!nome.trim()} className={btnGhost}>
            Adicionar
          </button>
        </form>
      )}

      {combate.participantes.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum participante.</p>
      ) : (
        <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <ol className="space-y-2">
          {combate.participantes.map((p, i) => (
            <LinhaParticipante
              key={p.id}
              p={p}
              ativo={combate.ativo && i === combate.turnoAtual}
              ehMestre={ehMestre}
              descricoes={descricoes}
              onTirarDoJogador={(nome) => onTirarDoJogador(p.id, nome)}
              onEditar={(patch) => onParticipante(p.id, patch)}
              onRemover={() => onRemover(p.id)}
              podeRolar={podeRolar(p)}
              rolando={rolando === p.id}
              onRolar={() => onRolar(p.id)}
              rolagem={rolagem?.participanteId === p.id ? rolagem.r : null}
              selecionado={p.fichaId !== undefined && p.fichaId === fichaDoPainel}
              onSelecionar={p.fichaId !== undefined ? () => setFichaEscolhida(p.fichaId ?? null) : undefined}
            />
          ))}
        </ol>
        <div className="lg:sticky lg:top-4">
          <FichaMiniPainel fichaId={fichaDoPainel} />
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

function LinhaParticipante({
  p,
  ativo,
  ehMestre,
  descricoes,
  onEditar,
  onRemover,
  podeRolar,
  rolando,
  onRolar,
  rolagem,
  selecionado,
  onSelecionar,
  onTirarDoJogador,
}: {
  onTirarDoJogador: (nome: string) => void
  p: ParticipanteCombate
  ativo: boolean
  ehMestre: boolean
  descricoes: Map<string, string>
  onEditar: (patch: Partial<ParticipanteCombate>) => void
  onRemover: () => void
  podeRolar: boolean
  rolando: boolean
  onRolar: () => void
  rolagem: RolagemIniciativa | null
  selecionado: boolean
  onSelecionar?: () => void
}) {
  const [condicao, setCondicao] = useState('')
  const pct = p.pvMax > 0 ? Math.max(0, Math.min(100, (p.pvAtual / p.pvMax) * 100)) : 0
  const caido = !p.pvOculto && p.pvMax > 0 && p.pvAtual <= 0

  function addCondicao(e: React.FormEvent) {
    e.preventDefault()
    const c = condicao.trim()
    if (!c || p.condicoes.includes(c)) return setCondicao('')
    onEditar({ condicoes: [...p.condicoes, c] })
    setCondicao('')
  }

  return (
    <li
      aria-current={ativo ? 'step' : undefined}
      onClick={onSelecionar}
      title={onSelecionar ? 'Clique para ver o resumo da ficha' : undefined}
      className={`${cardCls} space-y-2 ${onSelecionar ? 'cursor-pointer' : ''} ${selecionado ? 'bg-accent/40' : ''} ${ativo ? 'border-primary ring-1 ring-primary' : ''} ${caido ? 'opacity-70' : ''}`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="w-12 shrink-0 text-center">
          {ehMestre ? (
            <input
              type="number"
              value={p.iniciativa}
              onChange={(e) => onEditar({ iniciativa: Math.max(-99, Math.min(999, Math.trunc(Number(e.target.value)) || 0)) })}
              aria-label={`Iniciativa de ${p.nome}`}
              className={`${inputCls} w-full px-0 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
            />
          ) : (
            <span className="text-lg font-bold text-foreground">{p.iniciativa}</span>
          )}
          <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">ini.</span>
          {podeRolar && (
            <button
              type="button"
              onClick={onRolar}
              disabled={rolando}
              title={`Rolar a iniciativa de ${p.nome} (Agilidade + bônus da ficha)`}
              aria-label={`Rolar iniciativa de ${p.nome}`}
              className="mt-0.5 inline-flex min-h-7 w-full items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-40"
            >
              <IconeD20 size={16} />
            </button>
          )}
          {rolagem && (
            <span role="status" className="block text-[10px] leading-tight text-muted-foreground" title={`d20: ${rolagem.dados.join(', ')} (${rolagem.modo === 'maior' ? 'maior' : 'menor'})`}>
              {rolagem.escolhido}
              {rolagem.bonus !== 0 && (rolagem.bonus > 0 ? `+${rolagem.bonus}` : `−${Math.abs(rolagem.bonus)}`)}
            </span>
          )}
        </span>

        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-medium text-foreground">
            <span className="truncate">{p.nome}</span>
            <span className={badgeCls}>{p.tipo === 'agente' ? 'Agente' : 'Inimigo'}</span>
            {ativo && <span className="text-xs text-primary">▶ agindo</span>}
            {caido && <span className="text-xs text-red-400">caído</span>}
          </p>
          {p.defesa !== undefined && !p.pvOculto && <p className="text-xs text-muted-foreground">Defesa {p.defesa}</p>}
        </div>

        {p.pvOculto ? (
          <span className="text-xs text-muted-foreground">PV oculto</span>
        ) : (
          <div className="flex items-center gap-1" role="group" aria-label={`PV de ${p.nome}`}>
            {ehMestre && (
              <button type="button" className={`${btnGhost} min-h-9 px-2`} onClick={() => onEditar({ pvAtual: p.pvAtual - 1 })} aria-label={`Tirar 1 PV de ${p.nome}`}>
                −
              </button>
            )}
            {ehMestre ? (
              <input
                type="number"
                value={p.pvAtual}
                onChange={(e) => onEditar({ pvAtual: Math.trunc(Number(e.target.value)) || 0 })}
                aria-label={`PV atual de ${p.nome}`}
                className={`${inputCls} w-16 px-1 text-center`}
              />
            ) : (
              <strong className="text-foreground">{p.pvAtual}</strong>
            )}
            <span className="text-sm text-muted-foreground">/ {p.pvMax}</span>
            {ehMestre && (
              <button type="button" className={`${btnGhost} min-h-9 px-2`} onClick={() => onEditar({ pvAtual: Math.min(p.pvMax, p.pvAtual + 1) })} aria-label={`Curar 1 PV de ${p.nome}`}>
                +
              </button>
            )}
          </div>
        )}

        {ehMestre && (
          <button type="button" className="text-xs text-muted-foreground hover:text-red-400" onClick={onRemover} aria-label={`Remover ${p.nome} do combate`}>
            ✕
          </button>
        )}
      </div>

      {!p.pvOculto && p.pvMax > 0 && (
        <div className="h-1.5 overflow-hidden rounded bg-muted" aria-hidden>
          <div className={`h-full ${pct > 50 ? 'bg-emerald-600' : pct > 25 ? 'bg-amber-600' : 'bg-red-700'}`} style={{ width: `${pct}%` }} />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        {p.condicoes.map((c) => (
          <span key={c} title={descricoes.get(c.toLowerCase()) || undefined} className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2 py-0.5 text-xs text-foreground">
            {c}
            {ehMestre && (
              <button type="button" onClick={() => onEditar({ condicoes: p.condicoes.filter((x) => x !== c) })} aria-label={`Remover condição ${c} de ${p.nome}`} className="text-muted-foreground hover:text-red-400">
                ✕
              </button>
            )}
          </span>
        ))}
        {soDoJogador(p).map((c) => (
          <span key={c} title={`Marcada pelo jogador. ${descricoes.get(c.toLowerCase()) ?? ''}`} className="inline-flex items-center gap-1 rounded-full border border-amber-500/60 bg-amber-500/10 px-2 py-0.5 text-xs text-foreground">
            {c}
            {ehMestre && (
              <button type="button" onClick={() => onTirarDoJogador(c)} aria-label={`Remover condição ${c} de ${p.nome}`} className="text-muted-foreground hover:text-red-400">
                ✕
              </button>
            )}
          </span>
        ))}
        {ehMestre && (
          <form onSubmit={addCondicao} className="inline-flex">
            <input
              list="condicoes-sugeridas"
              value={condicao}
              onChange={(e) => setCondicao(e.target.value)}
              maxLength={40}
              placeholder="+ condição"
              aria-label={`Adicionar condição a ${p.nome}`}
              className="h-7 w-28 rounded border border-dashed border-border bg-transparent px-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </form>
        )}
      </div>

      {ehMestre && (
        <input
          value={p.notas ?? ''}
          onChange={(e) => onEditar({ notas: e.target.value || undefined })}
          maxLength={500}
          placeholder="Notas (só o mestre vê)"
          aria-label={`Notas sobre ${p.nome}`}
          className="w-full border-0 border-b border-border bg-transparent py-1 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
        />
      )}
    </li>
  )
}
