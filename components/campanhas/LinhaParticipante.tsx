'use client'

import { useState } from 'react'
import { Eye, EyeOff, X } from 'lucide-react'
import type { AcaoDeEspera, MudancaDoParticipante } from '@/actions/combates'
import IconeD20 from '@/components/ficha/IconeD20'
import EsperaDoTurno from './EsperaDoTurno'
import { badgeCls, btnDanger, btnGhost, cardCls, inputCls } from '@/components/ui-classes'
import { soDoJogador, textoDaDuracao } from '@/lib/combate-da-ficha'
import { calcularEfeitos } from '@/lib/condicoes-efeitos'
import type { ParticipanteCombate } from '@/lib/types'

export type ParteDoDano = 'inteiro' | 'metade'

const iconeCls =
  'flex h-10 w-10 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

const semSetas = '[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'

/** Campo com rascunho local: só envia ao sair dele ou no Enter; Esc desiste. A atualização automática não apaga o que se digita. */
function CampoComRascunho({ valor, onConfirmar, ...props }: { valor: string; onConfirmar: (valor: string) => void } & Omit<React.ComponentProps<'input'>, 'value' | 'onChange' | 'onBlur' | 'onKeyDown'>) {
  const [rascunho, setRascunho] = useState<string | null>(null)
  return (
    <input
      {...props}
      value={rascunho ?? valor}
      onChange={(e) => setRascunho(e.target.value)}
      onBlur={() => {
        if (rascunho !== null && rascunho !== valor) onConfirmar(rascunho)
        setRascunho(null)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
        if (e.key === 'Escape') setRascunho(null)
      }}
    />
  )
}

const DURACOES_RAPIDAS = [1, 2, 3, 4]

/** Por quantas rodadas a condição vale, a contar de agora. */
function DuracaoDaCondicao({ condicao, alvo, faltam, onMudar }: { condicao: string; alvo: string; faltam: number | null; onMudar: (rodadas: number) => void }) {
  const opcaoCls = (ligada: boolean) =>
    `h-8 min-w-8 rounded border px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${ligada ? 'border-primary bg-primary font-semibold text-primary-foreground' : 'border-border hover:bg-accent'}`
  return (
    <div role="group" aria-label={`Duração de ${condicao} em ${alvo}`} className="mt-2 flex flex-wrap items-center gap-1.5">
      <span className="text-muted-foreground">Rodadas:</span>
      <button type="button" aria-pressed={faltam === null} onClick={() => onMudar(0)} className={opcaoCls(faltam === null)}>
        Sem prazo
      </button>
      {DURACOES_RAPIDAS.map((n) => (
        <button key={n} type="button" aria-pressed={faltam === n} onClick={() => onMudar(n)} className={opcaoCls(faltam === n)}>
          {n}
        </button>
      ))}
      <CampoComRascunho
        inputMode="numeric"
        maxLength={2}
        valor={faltam !== null && faltam > DURACOES_RAPIDAS.length ? String(faltam) : ''}
        placeholder="outra"
        onConfirmar={(v) => {
          if (/^\s*\d{1,2}\s*$/.test(v) && Number(v) > 0) onMudar(Number(v))
        }}
        aria-label={`Outra duração de ${condicao}, em rodadas`}
        className="h-8 w-14 rounded border border-border bg-transparent px-1 text-center text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
      />
    </div>
  )
}

/** "7" ou "-7" é dano, "+7" é cura; null = não é um número que sirva. */
export function lerQuantia(texto: string): { quantia: number; cura: boolean } | null {
  const m = texto.replace(/\s+/g, '').match(/^([+-]?)(\d{1,5})$/)
  if (!m || Number(m[2]) === 0) return null
  return { quantia: Number(m[2]), cura: m[1] === '+' }
}

/** Quantidade e o que fazer com ela. Enter aplica o dano, o caso mais comum. */
export function DanoOuCura({ alvo, onPv, desligado = false }: { alvo: string; onPv: (variacao: number) => Promise<boolean>; desligado?: boolean }) {
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const lido = lerQuantia(texto)
  const travado = !lido || enviando || desligado

  async function aplicar(cura: boolean) {
    if (!lido || travado) return
    setEnviando(true)
    // O número só sai do campo quando o servidor aceita.
    if (await onPv(cura ? lido.quantia : -lido.quantia)) setTexto('')
    setEnviando(false)
  }

  return (
    <form
      onClick={(e) => e.stopPropagation()}
      onSubmit={(e) => {
        e.preventDefault()
        void aplicar(lido?.cura ?? false)
      }}
      className="flex items-center gap-1"
    >
      <input
        inputMode="numeric"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        maxLength={6}
        placeholder="0"
        title="Enter aplica o dano; com + na frente, cura"
        aria-label={`Quantidade de dano ou cura em ${alvo}`}
        className={`${inputCls} w-16 px-1 text-center`}
      />
      <button type="submit" disabled={travado} aria-label={`${lido?.cura ? 'Curar' : 'Aplicar dano em'} ${alvo}`} className={`${lido?.cura ? btnGhost : btnDanger} px-2.5`}>
        {lido?.cura ? 'Curar' : 'Dano'}
      </button>
      {!lido?.cura && (
        <button type="button" disabled={travado} onClick={() => void aplicar(true)} aria-label={`Curar ${alvo}`} className={`${btnGhost} px-2.5`}>
          Cura
        </button>
      )}
    </form>
  )
}

interface Props {
  p: ParticipanteCombate
  ativo: boolean
  ehMestre: boolean
  /** false = combate encerrado: nada muda mais. */
  emCombate: boolean
  surpreendido: boolean
  /** A surpresa só se marca até o fim da 1ª rodada. */
  podeSurpreender: boolean
  /** Texto de cada condição, pelo nome em minúsculas. */
  descricoes: Map<string, string>
  podeRolar: boolean
  rolando: boolean
  /** O resumo deste participante está aberto. */
  aberto: boolean
  /** Mostrado dentro da linha, nas telas sem coluna ao lado. */
  resumo?: React.ReactNode
  /** Escolhendo alvos de um dano em vários; null = este ainda não é alvo, undefined = fora desse modo. */
  parte?: ParteDoDano | null
  onParte: (parte: ParteDoDano | null) => void
  onAbrir?: () => void
  onPv: (variacao: number) => Promise<boolean>
  onEditar: (mudanca: MudancaDoParticipante) => void
  onRemover: () => void
  onRolar: () => void
  onTirarDoJogador: (nome: string) => void
  /** Encerra "morrendo" (Medicina DT 20). Ausente = quem vê não pode. */
  onEstabilizar?: () => void
  /** Ausente = quem vê não pode atrasar nem preparar por este participante. */
  onEspera?: (acao: AcaoDeEspera, texto?: string) => void
  /** Mudança a caminho do servidor. */
  ocupado: boolean
}

export default function LinhaParticipante({ p, ativo, ehMestre, emCombate, surpreendido, podeSurpreender, descricoes, podeRolar, rolando, aberto, resumo, parte, onParte, onAbrir, onPv, onEditar, onRemover, onRolar, onTirarDoJogador, onEstabilizar, onEspera, ocupado }: Props) {
  const [condicao, setCondicao] = useState('')
  const [explicada, setExplicada] = useState<string | null>(null)
  // Some quando o mestre troca a iniciativa à mão: os dados já não explicam o número.
  const rolagem = p.rolagemIniciativa?.total === p.iniciativa ? p.rolagemIniciativa : undefined
  const pct = p.pvMax > 0 ? Math.max(0, Math.min(100, (p.pvAtual / p.pvMax) * 100)) : 0
  const caido = !p.pvOculto && p.pvMax > 0 && p.pvAtual <= 0
  const escolhendo = parte !== undefined

  const condicoes = [...p.condicoes.map((nome) => ({ nome, doJogador: false })), ...soDoJogador(p).map((nome) => ({ nome, doJogador: true }))]
  const { defesa: perdaDeDefesa } = calcularEfeitos([...condicoes.map((c) => c.nome), ...(surpreendido ? ['Surpreendido'] : [])])
  const emExplicacao = condicoes.find((c) => c.nome === explicada)

  function addCondicao(e: React.FormEvent) {
    e.preventDefault()
    const c = condicao.trim()
    setCondicao('')
    if (!c || p.condicoes.includes(c)) return
    onEditar({ condicoes: [...p.condicoes, c] })
    // Abre a regra, onde se escolhe por quantas rodadas ela vale.
    setExplicada(c)
  }

  return (
    <li
      id={`participante-${p.id}`}
      aria-current={ativo ? 'step' : undefined}
      // Descontos do cabeçalho do site e da barra de turno, que ficam por cima ao rolar.
      className={`${cardCls} scroll-mt-44 space-y-2 sm:scroll-mt-36 ${aberto ? 'bg-accent/40' : ''} ${ativo ? 'border-primary ring-1 ring-primary' : ''} ${parte ? 'border-destructive' : ''} ${caido ? 'opacity-70' : ''}`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="w-12 shrink-0 text-center">
          {ehMestre && emCombate ? (
            <CampoComRascunho
              type="number"
              valor={p.semIniciativa ? '' : String(p.iniciativa)}
              placeholder="—"
              onConfirmar={(v) => {
                // Campo apagado não é zero: fica como estava.
                if (v.trim() !== '' && Number.isFinite(Number(v))) onEditar({ iniciativa: Math.max(-99, Math.min(999, Math.trunc(Number(v)))) })
              }}
              aria-label={`Iniciativa de ${p.nome}`}
              className={`${inputCls} w-full px-0 text-center ${semSetas}`}
            />
          ) : (
            <span className="text-lg font-bold text-foreground">{p.semIniciativa ? '—' : p.iniciativa}</span>
          )}
          <span className="block text-xs uppercase tracking-wider text-muted-foreground">ini.</span>
          {podeRolar && emCombate && (
            <button
              type="button"
              onClick={onRolar}
              disabled={rolando}
              title={`Rolar a iniciativa de ${p.nome} (Agilidade + bônus da ficha)`}
              aria-label={`Rolar iniciativa de ${p.nome}`}
              className="mt-0.5 inline-flex min-h-8 max-sm:min-h-11 w-full items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
            >
              <IconeD20 size={16} />
            </button>
          )}
          {rolagem && (
            <span className="block text-xs leading-tight text-muted-foreground" title={`d20: ${rolagem.dados.join(', ')} (${rolagem.modo === 'maior' ? 'maior' : 'menor'})`}>
              {rolagem.escolhido}
              {rolagem.bonus !== 0 && (rolagem.bonus > 0 ? `+${rolagem.bonus}` : `−${Math.abs(rolagem.bonus)}`)}
            </span>
          )}
        </span>

        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium text-foreground">
            {onAbrir ? (
              <button
                type="button"
                onClick={onAbrir}
                aria-expanded={aberto}
                title={aberto ? 'Fechar o resumo' : 'Ver o resumo'}
                className="min-h-8 max-sm:min-h-11 min-w-0 break-words rounded text-left underline decoration-border underline-offset-4 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {p.nome}
              </button>
            ) : (
              <span className="min-w-0 break-words">{p.nome}</span>
            )}
            <span className={badgeCls}>{p.tipo === 'agente' ? 'Agente' : 'Inimigo'}</span>
            {ativo && <span className="text-xs text-primary">▶ agindo</span>}
            {emCombate && p.espera && (
              <span className="text-xs text-amber-700 dark:text-amber-400">{p.espera.tipo === 'atrasar' ? 'atrasou a vez' : 'ação preparada'}</span>
            )}
            {p.semIniciativa && <span className="text-xs text-amber-700 dark:text-amber-400">não rolou</span>}
            {surpreendido && !podeSurpreender && <span className="text-xs text-amber-700 dark:text-amber-400">surpreendido</span>}
            {p.oculto && <span className="text-xs text-amber-700 dark:text-amber-400">oculto dos jogadores</span>}
            {p.morrendo ? (
              <span className="text-xs text-red-700 dark:text-red-300" title="Turnos iniciados morrendo nesta cena (3 = morte), marcados na ficha">
                morrendo{caido ? '' : ', acordado'} · {p.turnosMorrendo ?? 0} de 3 turnos
              </span>
            ) : (
              caido && <span className="text-xs text-red-700 dark:text-red-300">caído</span>
            )}
          </p>
          {!p.pvOculto && p.defesa !== undefined && (
            <p className="text-xs text-muted-foreground">
              Defesa{' '}
              {emCombate && perdaDeDefesa.valor > 0 ? (
                <>
                  <strong className="text-foreground">{p.defesa - perdaDeDefesa.valor}</strong> ({p.defesa} −{perdaDeDefesa.valor} por {perdaDeDefesa.causa})
                </>
              ) : (
                p.defesa
              )}
            </p>
          )}
        </div>

        {p.pvOculto ? (
          <span className="text-xs text-muted-foreground">PV oculto</span>
        ) : (
          <div className="order-last flex w-full flex-wrap items-center gap-2 sm:order-none sm:w-auto" role="group" aria-label={`PV de ${p.nome}`}>
            <span className="text-sm tabular-nums text-muted-foreground">
              <strong className="text-lg text-foreground">{p.pvAtual}</strong> / {p.pvMax}
            </span>
            {escolhendo ? (
              <div className="flex gap-1" role="group" aria-label={`Dano em ${p.nome}`}>
                {(['inteiro', 'metade'] as const).map((opcao) => (
                  <button
                    key={opcao}
                    type="button"
                    aria-pressed={parte === opcao}
                    onClick={() => onParte(parte === opcao ? null : opcao)}
                    className={`min-h-10 rounded border px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      parte === opcao ? 'border-destructive bg-destructive/15 font-semibold text-foreground' : 'border-dashed border-border text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {opcao === 'inteiro' ? 'Alvo' : 'Metade'}
                  </button>
                ))}
              </div>
            ) : (
              ehMestre && emCombate && <DanoOuCura alvo={p.nome} onPv={onPv} />
            )}
          </div>
        )}

        {ehMestre && emCombate && p.tipo === 'inimigo' && (
          <button
            type="button"
            className={iconeCls}
            onClick={() => onEditar({ oculto: !p.oculto })}
            aria-label={p.oculto ? `Mostrar ${p.nome} aos jogadores` : `Esconder ${p.nome} dos jogadores`}
            title={p.oculto ? 'Mostrar aos jogadores' : 'Esconder dos jogadores'}
          >
            {p.oculto ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
          </button>
        )}
        {ehMestre && emCombate && (
          <button type="button" className={iconeCls} onClick={onRemover} title="Tirar do combate" aria-label={`Remover ${p.nome} do combate`}>
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {!p.pvOculto && p.pvMax > 0 && (
        <div className="h-1.5 overflow-hidden rounded bg-muted" aria-hidden>
          <div className={`h-full transition-[width] motion-reduce:transition-none ${pct > 50 ? 'bg-emerald-600' : pct > 25 ? 'bg-amber-600' : 'bg-red-700'}`} style={{ width: `${pct}%` }} />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        {condicoes.map(({ nome, doJogador }) => (
          <span key={nome} className={`inline-flex items-center overflow-hidden rounded-full border text-xs text-foreground ${doJogador ? 'border-amber-500/60 bg-amber-500/10' : 'border-border bg-muted'}`}>
            <button
              type="button"
              onClick={() => setExplicada((atual) => (atual === nome ? null : nome))}
              aria-expanded={explicada === nome}
              title={doJogador ? 'Marcada pelo jogador. Toque para ver a regra' : 'Toque para ver a regra'}
              className="min-h-7 pl-2.5 pr-1.5 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              {nome}
              {!doJogador && p.duracoes?.[nome] !== undefined && (
                <span title={textoDaDuracao(p.duracoes[nome])} className="ml-1 font-semibold tabular-nums text-primary">
                  {p.duracoes[nome]} rod.
                </span>
              )}
            </button>
            {ehMestre && emCombate && (
              <button
                type="button"
                onClick={() => (doJogador ? onTirarDoJogador(nome) : onEditar({ condicoes: p.condicoes.filter((x) => x !== nome) }))}
                aria-label={`Remover condição ${nome} de ${p.nome}`}
                className="flex h-7 w-7 items-center justify-center text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </span>
        ))}
        {podeSurpreender && (
          <button
            type="button"
            aria-pressed={surpreendido}
            onClick={() => onEditar({ surpreendido: !surpreendido })}
            title="Não age na 1ª rodada e fica desprevenido até ela acabar"
            className={`h-7 max-sm:h-9 rounded border px-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              surpreendido ? 'border-amber-500 bg-amber-500/15 font-medium text-foreground' : 'border-dashed border-border text-muted-foreground hover:text-foreground'
            }`}
          >
            {surpreendido ? 'Surpreendido ✓' : 'Surpreendido?'}
          </button>
        )}
        {ehMestre && emCombate && (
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

      {emCombate && p.espera?.texto && (
        <p className="break-words text-xs text-foreground">
          <strong>Preparado:</strong> {p.espera.texto}
        </p>
      )}
      {onEstabilizar && p.morrendo && (
        <button
          type="button"
          disabled={ocupado}
          onClick={onEstabilizar}
          aria-label={`Estabilizar ${p.nome}`}
          title={`Medicina (DT 20, +5 por vez já estabilizado na cena) ou efeito que encerre morrendo${caido ? '. Fica com 1 PV' : ''}`}
          className="min-h-8 rounded border border-border px-2.5 text-xs font-semibold text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        >
          Estabilizar
        </button>
      )}
      {onEspera && (ativo || p.espera) && (
        <div className="flex flex-wrap items-center gap-1.5 text-foreground">
          <EsperaDoTurno agindo={ativo} espera={p.espera} nome={p.nome} passaAVez={ehMestre} ocupado={ocupado} onEspera={onEspera} />
        </div>
      )}

      {emExplicacao && (
        <div className="rounded border border-border bg-muted/50 px-3 py-2 text-xs text-foreground">
          <p className="whitespace-pre-wrap">
            <strong>{emExplicacao.nome}.</strong> {descricoes.get(emExplicacao.nome.toLowerCase()) || 'Sem texto no catálogo.'}
            {emExplicacao.doJogador && <span className="text-muted-foreground"> Marcada pelo jogador na ficha.</span>}
          </p>
          {ehMestre && emCombate && !emExplicacao.doJogador && (
            <DuracaoDaCondicao
              key={emExplicacao.nome}
              condicao={emExplicacao.nome}
              alvo={p.nome}
              faltam={p.duracoes?.[emExplicacao.nome] ?? null}
              onMudar={(rodadas) => onEditar({ duracao: { condicao: emExplicacao.nome, rodadas } })}
            />
          )}
        </div>
      )}

      {ehMestre && (
        <CampoComRascunho
          valor={p.notas ?? ''}
          onConfirmar={(notas) => onEditar({ notas })}
          maxLength={500}
          placeholder="Notas (só o mestre vê)"
          aria-label={`Notas sobre ${p.nome}`}
          className="min-h-8 w-full border-0 border-b border-border bg-transparent py-1 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
        />
      )}

      {resumo}
    </li>
  )
}
