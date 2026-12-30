'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { resumoDoGrupo } from '@/actions/campanhas'
import { atualizarCombate, listarCombates } from '@/actions/combates'
import { DicePanel } from '@/components/ficha/DiceTray'
import { RollProvider } from '@/components/ficha/RollContext'
import { BotaoHistorico, PainelHistorico, RollToast } from '@/components/ficha/RollToast'
import { badgeCls, btnGhost, btnPrimary, cardCls, inputCls, secaoTitulo } from '@/components/ui-classes'
import type { CondicaoCatalogo, Combate, FichaCampanhaItem, RegrasCampanha, ResumoFicha } from '@/lib/types'
import { soDoJogador } from '@/lib/combate-da-ficha'
import { repetirComAbaVisivel } from '@/lib/repetir-com-aba-visivel'

const REFERENCIAS = [
  { href: '/rituais', rotulo: 'Rituais' },
  { href: '/poderes', rotulo: 'Poderes' },
  { href: '/armas', rotulo: 'Armas' },
  { href: '/equipamentos', rotulo: 'Equipamentos' },
  { href: '/modificacoes', rotulo: 'Modificações' },
  { href: '/origens', rotulo: 'Origens' },
  { href: '/trilhas', rotulo: 'Trilhas' },
] as const

const ATUALIZAR_GRUPO_MS = 10000

interface Props {
  campanhaId: number
  fichas: FichaCampanhaItem[]
  condicoes: CondicaoCatalogo[]
  ehAdmin: boolean
  /** Regras padronizadas pela campanha (null = cada ficha usa as suas). */
  regras: RegrasCampanha | null
  onAbrirCombates: () => void
  onAbrirConfig: () => void
}

// ——— Barra de recurso (PV, PE, SAN) ———

function Barra({ rotulo, atual, max, cor }: { rotulo: string; atual: number; max: number; cor: string }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (atual / max) * 100)) : 0
  return (
    <div>
      <div className="flex items-baseline justify-between text-xs">
        <span className="text-muted-foreground">{rotulo}</span>
        <span className="font-semibold text-foreground">
          {atual} / {max}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded bg-muted" aria-hidden>
        <div className={`h-full ${cor}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

// ——— Estado do grupo ———

function GrupoAoVivo({
  campanhaId,
  fichas,
  regras,
  onAbrirConfig,
}: {
  campanhaId: number
  fichas: FichaCampanhaItem[]
  regras: RegrasCampanha | null
  onAbrirConfig: () => void
}) {
  const [resumo, setResumo] = useState<ResumoFicha[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  const carregar = useCallback(async () => {
    const r = await resumoDoGrupo(campanhaId)
    if (r.ok) {
      setResumo(r.data)
      setErro(null)
    } else setErro(r.error)
  }, [campanhaId])

  useEffect(() => {
    void carregar()
    return repetirComAbaVisivel(() => void carregar(), ATUALIZAR_GRUPO_MS)
  }, [carregar])

  // Campanha que padroniza manda; sem padrão, cada ficha mostra o que ela usa.
  const semSanidade = (f: ResumoFicha) => (regras ? regras.semSanidade : f.regraSemSanidade)
  const misturado = !regras && !!resumo && new Set(resumo.map((f) => f.regraSemSanidade)).size > 1

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className={secaoTitulo}>
          Grupo <span className="text-sm font-normal text-muted-foreground">({resumo?.length ?? fichas.length})</span>
        </h3>
        <button type="button" className={btnGhost} onClick={() => void carregar()}>
          Atualizar
        </button>
      </div>
      {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
      {misturado && (
        <p role="status" className="flex flex-wrap items-center gap-2 rounded border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-xs text-amber-400">
          Os agentes usam regras diferentes (uns com PD, outros com PE e SAN).
          <button type="button" onClick={onAbrirConfig} className="underline">Padronizar nas configurações</button>
        </p>
      )}
      {resumo && resumo.length === 0 && <p className="text-sm text-muted-foreground">Nenhum agente na campanha ainda.</p>}
      {!resumo && !erro && <p className="text-sm text-muted-foreground">Carregando…</p>}
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {resumo?.map((f) => {
          const pv = f.pvAtual ?? f.pvMax
          const pe = f.peAtual ?? f.peMax
          const san = f.sanAtual ?? f.sanMax
          const baixo = f.pvMax > 0 && pv <= f.pvMax / 2
          return (
            <li key={f.id}>
              <Link href={`/fichas/${f.id}`} className={`${cardCls} block space-y-2 hover:border-primary/60 ${pv <= 0 && f.pvMax > 0 ? 'opacity-70' : ''}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{f.nome ?? 'Sem nome'}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {f.donoNome}
                      {f.classe ? ` · ${f.classe}` : ''}
                      {f.nex != null ? ` · NEX ${f.nex}%` : ''}
                    </p>
                  </div>
                  <span className={badgeCls} title="Defesa">DEF {f.defesa}</span>
                </div>
                <Barra rotulo="PV" atual={pv} max={f.pvMax} cor={pv <= 0 ? 'bg-red-900' : baixo ? 'bg-red-700' : 'bg-emerald-600'} />
                <Barra rotulo={semSanidade(f) ? 'PD' : 'PE'} atual={pe} max={f.peMax} cor="bg-sky-600" />
                {!semSanidade(f) && <Barra rotulo="SAN" atual={san} max={f.sanMax} cor="bg-violet-600" />}
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

// ——— Combate ativo, em versão compacta ———

function CombateCompacto({ campanhaId, onAbrirCombates }: { campanhaId: number; onAbrirCombates: () => void }) {
  const [combates, setCombates] = useState<Combate[] | null>(null)
  const [escolhido, setEscolhido] = useState<number | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)

  const carregar = useCallback(async () => {
    const r = await listarCombates(campanhaId)
    if (!r.ok) return setErro(r.error)
    setErro(null)
    setCombates(r.data)
    setEscolhido((atual) => (atual !== null && r.data.some((c) => c.id === atual && c.ativo) ? atual : (r.data.find((c) => c.ativo)?.id ?? null)))
  }, [campanhaId])

  useEffect(() => {
    void carregar()
  }, [carregar])

  const ativos = combates?.filter((c) => c.ativo) ?? []
  const combate = ativos.find((c) => c.id === escolhido) ?? null

  async function mover(delta: 1 | -1) {
    if (!combate || combate.participantes.length === 0) return
    const total = combate.participantes.length
    let turno = combate.turnoAtual + delta
    let rodada = combate.rodada
    if (turno >= total) {
      turno = 0
      rodada += 1
    } else if (turno < 0) {
      if (rodada <= 1) return
      turno = total - 1
      rodada -= 1
    }
    setOcupado(true)
    const r = await atualizarCombate(campanhaId, combate.id, { turnoAtual: turno, rodada })
    setOcupado(false)
    if (!r.ok) return setErro(r.error)
    setCombates((lista) => lista?.map((c) => (c.id === combate.id ? r.data : c)) ?? null)
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className={secaoTitulo}>Combate</h3>
        <div className="flex gap-2">
          <button type="button" className={btnGhost} onClick={() => void carregar()}>
            Atualizar
          </button>
          <button type="button" className={btnGhost} onClick={onAbrirCombates}>
            Abrir combates
          </button>
        </div>
      </div>
      {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
      {combates && !combate && <p className="text-sm text-muted-foreground">Nenhum combate em andamento.</p>}
      {combate && (
        <div className={`${cardCls} space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <p className="flex flex-wrap items-center gap-2 text-sm">
                {ativos.length > 1 ? (
                  <select
                    value={combate.id}
                    onChange={(e) => setEscolhido(Number(e.target.value))}
                    aria-label="Combate em andamento"
                    className={`${inputCls} min-h-8 py-1`}
                  >
                    {ativos.map((c) => (
                      <option key={c.id} value={c.id}>{c.nome}</option>
                    ))}
                  </select>
                ) : (
                  <strong className="text-foreground">{combate.nome}</strong>
                )}
                <span className={badgeCls}>Rodada {combate.rodada}</span>
              </p>
              <p className="text-sm text-muted-foreground">
                Agindo: <strong className="text-foreground">{combate.participantes[combate.turnoAtual]?.nome ?? '—'}</strong>
                {combate.participantes.length > 1 && (
                  <>
                    {' '}· Próximo:{' '}
                    <span className="text-foreground">
                      {combate.participantes[(combate.turnoAtual + 1) % combate.participantes.length]?.nome}
                    </span>
                  </>
                )}
              </p>
            </div>
            <div className="flex gap-2">
              <button type="button" className={btnGhost} disabled={ocupado} onClick={() => void mover(-1)}>
                ← Anterior
              </button>
              <button type="button" className={btnPrimary} disabled={ocupado} onClick={() => void mover(1)}>
                Próximo turno →
              </button>
            </div>
          </div>
          <ol className="flex flex-wrap gap-1.5" aria-label="Ordem de iniciativa">
            {combate.participantes.map((p, i) => (
              <li
                key={p.id}
                aria-current={i === combate.turnoAtual ? 'step' : undefined}
                className={`rounded border px-2 py-1 text-xs ${
                  i === combate.turnoAtual ? 'border-primary bg-primary/15 text-foreground' : 'border-border text-muted-foreground'
                } ${p.pvMax > 0 && p.pvAtual <= 0 ? 'line-through opacity-60' : ''}`}
                title={[...p.condicoes, ...soDoJogador(p)].join(', ') || undefined}
              >
                {p.iniciativa} · {p.nome}
                {p.pvMax > 0 && <span className="ml-1">({p.pvAtual}/{p.pvMax})</span>}
                {p.condicoes.length + soDoJogador(p).length > 0 && <span className="ml-1 text-amber-400">●{p.condicoes.length + soDoJogador(p).length}</span>}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  )
}

// ——— Condições do catálogo ———

function CondicoesReferencia({ condicoes, ehAdmin }: { condicoes: CondicaoCatalogo[]; ehAdmin: boolean }) {
  const [termo, setTermo] = useState('')
  const [aberta, setAberta] = useState<number | null>(null)

  const visiveis = useMemo(() => {
    const t = termo.trim().toLowerCase()
    return t ? condicoes.filter((c) => `${c.nome} ${c.descricao}`.toLowerCase().includes(t)) : condicoes
  }, [condicoes, termo])

  return (
    <div className="space-y-2">
      <h3 className={secaoTitulo}>Condições</h3>
      {condicoes.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          O catálogo de condições está vazio.{' '}
          {ehAdmin ? (
            <>
              Cadastre pelo <Link href="/mestre" className="text-primary underline">Painel Admin</Link> (aba Condições).
            </>
          ) : (
            'Peça a um administrador para cadastrar.'
          )}
        </p>
      ) : (
        <>
          <input
            type="search"
            value={termo}
            onChange={(e) => setTermo(e.target.value)}
            placeholder="Buscar condição"
            aria-label="Buscar condição"
            className={`${inputCls} w-full sm:w-72`}
          />
          <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {visiveis.map((c) => {
              const expandida = aberta === c.id
              return (
                <li key={c.id} className="rounded border border-border bg-card">
                  <button
                    type="button"
                    onClick={() => setAberta(expandida ? null : c.id)}
                    aria-expanded={expandida}
                    className="flex min-h-10 w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm font-medium text-foreground"
                  >
                    <span className="truncate">
                      {c.nome}
                      {c.tipo && <span className="ml-2 text-[11px] font-normal uppercase tracking-wider text-muted-foreground">{c.tipo}</span>}
                    </span>
                    <span aria-hidden className={`text-muted-foreground transition-transform ${expandida ? 'rotate-180' : ''}`}>▾</span>
                  </button>
                  {expandida && (
                    <p className="whitespace-pre-wrap border-t border-border px-3 py-2 text-xs text-muted-foreground">
                      {c.descricao || 'Sem texto cadastrado.'}
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
          {visiveis.length === 0 && <p className="text-sm text-muted-foreground">Nada encontrado.</p>}
        </>
      )}
    </div>
  )
}

/** Painel de consulta rápida do mestre durante a sessão. Nada daqui é salvo no servidor. */
function EscudoInner({ campanhaId, fichas, condicoes, ehAdmin, regras, onAbrirCombates, onAbrirConfig }: Props) {
  const [historicoAberto, setHistoricoAberto] = useState(false)
  const [notas, setNotas] = useState('')
  const [notasCarregadas, setNotasCarregadas] = useState(false)
  const chaveNotas = `escudo-notas-${campanhaId}`

  // As anotações ficam só neste navegador (localStorage): são rascunho do mestre.
  useEffect(() => {
    try {
      setNotas(localStorage.getItem(chaveNotas) ?? '')
    } catch {
      /* armazenamento indisponível: segue sem persistir */
    }
    setNotasCarregadas(true)
  }, [chaveNotas])

  useEffect(() => {
    if (!notasCarregadas) return
    const t = setTimeout(() => {
      try {
        localStorage.setItem(chaveNotas, notas)
      } catch {
        /* cheio ou bloqueado */
      }
    }, 500)
    return () => clearTimeout(t)
  }, [notas, notasCarregadas, chaveNotas])

  return (
    <section className="space-y-6" aria-label="Escudo do Mestre">
      <GrupoAoVivo campanhaId={campanhaId} fichas={fichas} regras={regras} onAbrirConfig={onAbrirConfig} />
      <CombateCompacto campanhaId={campanhaId} onAbrirCombates={onAbrirCombates} />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={`${cardCls} space-y-3`}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-foreground">Dados</h3>
            <BotaoHistorico
              aberto={historicoAberto}
              onAlternar={() => setHistoricoAberto((v) => !v)}
              className="flex h-9 w-9 items-center justify-center rounded text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <DicePanel />
        </div>

        <div className={`${cardCls} space-y-2`}>
          <h3 className="text-sm font-semibold text-foreground">Anotações da sessão</h3>
          <textarea
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            rows={8}
            maxLength={20000}
            aria-label="Anotações da sessão"
            placeholder="Pistas, nomes, DTs, lembretes…"
            className={`${inputCls} w-full resize-y`}
          />
          <p className="text-[11px] text-muted-foreground">Ficam salvas só neste navegador. Não vão para o servidor nem para os jogadores.</p>
        </div>
      </div>

      <CondicoesReferencia condicoes={condicoes} ehAdmin={ehAdmin} />

      <div className="space-y-2">
        <h3 className={secaoTitulo}>Consulta rápida</h3>
        <p className="text-xs text-muted-foreground">Abre o acervo do site em outra aba, sem sair da campanha.</p>
        <div className="flex flex-wrap gap-2">
          {REFERENCIAS.map((r) => (
            <a key={r.href} href={r.href} target="_blank" rel="noopener noreferrer" className={btnGhost}>
              {r.rotulo} ↗
            </a>
          ))}
        </div>
      </div>
      <RollToast />
      <PainelHistorico aberto={historicoAberto} onFechar={() => setHistoricoAberto(false)} />
    </section>
  )
}

/** Mesmos dados da ficha (botões, bônus, soma ou maior), com toast e histórico. */
export default function EscudoMestre(props: Props) {
  return (
    <RollProvider>
      <EscudoInner {...props} />
    </RollProvider>
  )
}
