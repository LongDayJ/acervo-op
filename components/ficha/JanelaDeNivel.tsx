'use client'

/** Subir um nível, passo a passo: só aparecem os passos que este NEX dá, e nada muda na ficha até confirmar. */

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { catalogoPoderes, catalogoTrilhas, type ItemCatalogo } from '@/actions/catalogo'
import { MarkdownText } from '@/components/markdown-text'
import { btnGhost, btnPrimary, inputCls } from '@/components/ui-classes'
import { bonusParaConferir, type BonusDeRecurso } from '@/lib/bonus-de-recursos'
import { combina } from '@/lib/busca'
import { ELEMENTOS_DE_COMPONENTE } from '@/lib/componentes'
import { avaliarRequisitos, maiorCirculo, NOME_GRAU, normalizar, ORDEM_ATRIBUTOS, type TrilhaResumo } from '@/lib/criacao'
import { ATRIBUTO_NOME, grauDaPericia, PERICIAS, sugerirRecursos, usaDeterminacao, valorAtributo } from '@/lib/ficha-rules'
import { PROGRESSAO } from '@/lib/progressao-classes'
import {
  fichaNoNivel,
  grausDaSubida,
  habilidadesDoNivel,
  patchDaSubida,
  podeAumentarAtributo,
  poderesDaClasse,
  SEM_ESCOLHAS,
  siglaDoEsforco,
  type EscolhasDaSubida,
  type Subida,
} from '@/lib/subir-de-nivel'
import { circuloDeAprender, custoDeTranscender, ganhaAfinidade, opcoesDeTranscender } from '@/lib/transcender'
import type { FichaPersonagem } from '@/lib/types'
import { getElementStyle } from '@/lib/utils'
import { useDesfazer } from './DesfazerContext'
import { useFicha } from './FichaContext'
import { TARJA } from './HabilidadeVisual'
import { EscolhaDeRitual } from './JanelaDeTranscender'

const foco = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const NOME_COMPLETO = { agi: 'Agilidade', for: 'Força', int: 'Intelecto', pre: 'Presença', vig: 'Vigor' } as const

type Passo = 'trilha' | 'atributo' | 'poder' | 'grau' | 'ritual' | 'resumo'
const TITULO: Record<Passo, string> = { trilha: 'Trilha', atributo: 'Atributo', poder: 'Poder', grau: 'Grau de treinamento', ritual: 'Ritual', resumo: 'Revisão' }

type ModoDoPoder = 'classe' | 'transcender' | 'trilha'

/** Botão de escolha única ou múltipla, com o mesmo desenho em todos os passos. */
function Opcao({ marcada, desabilitada, onClick, children }: { marcada: boolean; desabilitada?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={marcada}
      disabled={desabilitada}
      onClick={onClick}
      className={`min-h-11 rounded border px-3 py-2 text-left text-sm disabled:cursor-not-allowed disabled:opacity-40 ${foco} ${marcada ? 'border-primary bg-primary/10 ring-1 ring-primary' : 'border-border hover:bg-accent/60'}`}
    >
      {children}
    </button>
  )
}

interface ItemDaLista {
  chave: string
  nome: string
  descricao: string
  etiqueta?: string | null
  elemento?: string | null
  /** Impede a escolha e diz por quê. */
  bloqueio?: string | null
  /** O jogador confere com a mesa. */
  confira?: string | null
}

/** Lista com busca: abre o escolhido com o texto embaixo. */
function Lista({ itens, escolhido, onEscolher, rotulo, children }: { itens: ItemDaLista[]; escolhido: string | null; onEscolher: (chave: string) => void; rotulo: string; children?: ReactNode }) {
  const [termo, setTermo] = useState('')
  const visiveis = itens.filter((i) => !termo.trim() || combina([i.nome, i.descricao], termo.trim()))
  return (
    <div className="space-y-2">
      <input type="search" value={termo} onChange={(e) => setTermo(e.target.value)} placeholder={rotulo} aria-label={rotulo} className={`${inputCls} w-full`} />
      {visiveis.length === 0 && <p className="text-sm text-muted-foreground">Nada com esse nome.</p>}
      <ul className="space-y-1.5">
        {visiveis.map((i) => {
          const marcada = escolhido === i.chave
          return (
            <li key={i.chave} className={`rounded border ${marcada ? 'border-primary bg-primary/10' : 'border-border'}`}>
              <button type="button" aria-pressed={marcada} onClick={() => onEscolher(i.chave)} className={`flex min-h-11 w-full flex-col justify-center rounded px-3 py-2 text-left hover:bg-accent/40 ${foco}`}>
                <span className={`flex flex-wrap items-center gap-2 font-semibold ${i.bloqueio ? 'text-muted-foreground' : ''}`}>
                  {i.nome}
                  {i.elemento && <span className={`${TARJA} ${getElementStyle(i.elemento).pill}`}>{i.elemento}</span>}
                  {i.etiqueta && <span className={`${TARJA} bg-muted text-muted-foreground`}>{i.etiqueta}</span>}
                </span>
                {i.bloqueio && <span className="text-xs text-muted-foreground">{i.bloqueio}</span>}
                {!i.bloqueio && i.confira && <span className="text-xs text-amber-700 dark:text-amber-400">Confira: {i.confira}</span>}
              </button>
              {marcada && (
                <div className="space-y-3 px-3 pb-3">
                  <MarkdownText text={i.descricao} quebras className="[&_p]:text-sm" />
                  {children}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** "Classe e Vigor +6, Calejado +1": de onde veio o ganho. */
function origemDoGanho(total: number, campo: 'pv' | 'pe' | 'san', base: string, antes: BonusDeRecurso[], depois: BonusDeRecurso[]): string {
  const bonus = depois
    .map((b) => ({ nome: b.nome, valor: b[campo] - (antes.find((a) => a.nome === b.nome)?.[campo] ?? 0) }))
    .filter((b) => b.valor !== 0)
  const resto = total - bonus.reduce((t, b) => t + b.valor, 0)
  const sinal = (n: number) => (n < 0 ? `−${-n}` : `+${n}`)
  return [...(resto !== 0 ? [`${base} ${sinal(resto)}`] : []), ...bonus.map((b) => `${b.nome} ${sinal(b.valor)}`)].join(', ')
}

export default function JanelaDeNivel({ subida, onFechar }: { subida: Subida; onFechar: () => void }) {
  const { ficha, subidaLivre, salvarJunto } = useFicha()
  const { oferecer } = useDesfazer()
  const ref = useRef<HTMLDialogElement>(null)
  const corpoRef = useRef<HTMLDivElement>(null)
  const titulo = useId()
  const [poderes, setPoderes] = useState<ItemCatalogo[] | null>(null)
  const [trilhas, setTrilhas] = useState<TrilhaResumo[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [posicao, setPosicao] = useState(0)
  const [modo, setModo] = useState<ModoDoPoder>(normalizar(ficha.trilha ?? '') === 'possuido' ? 'transcender' : 'classe')
  const [e, setE] = useState<EscolhasDaSubida>(SEM_ESCOLHAS)
  const [aberto, setAberto] = useState<string | null>(null)

  useEffect(() => {
    const el = ref.current
    if (el && !el.open) el.showModal()
    let vivo = true
    void Promise.all([catalogoPoderes(), catalogoTrilhas()])
      .then(([p, t]) => {
        if (!vivo) return
        if (p.ok) setPoderes(p.data)
        if (t.ok) setTrilhas(t.data)
        if (!p.ok) setErro(p.error)
        else if (!t.ok) setErro(t.error)
      })
      .catch(() => vivo && setErro('Servidor indisponível.'))
    return () => {
      vivo = false
    }
  }, [])

  const daClasse = useMemo(() => (trilhas ?? []).filter((t) => t.classeSlug === subida.classe.slug), [trilhas, subida])
  const trilhaDaFicha = daClasse.find((t) => normalizar(t.nome) === normalizar(ficha.trilha ?? '')) ?? null
  const trilha = subida.escolheTrilha ? e.trilha : trilhaDaFicha
  const escolhas: EscolhasDaSubida = { ...e, trilha }
  const depois = fichaNoNivel(ficha, subida, escolhas)
  const ganhaPericia = depois.intAttr > ficha.intAttr
  const habilidades = subida.habilidadeDeTrilha ? habilidadesDoNivel(trilha, subida.nex) : []
  const graus = grausDaSubida(depois, subida)
  const possuido = normalizar(ficha.trilha ?? '') === 'possuido'
  const sigla = siglaDoEsforco(ficha)

  const passos: Passo[] = [
    ...(subida.escolheTrilha ? (['trilha'] as const) : []),
    ...(subida.atributo || ganhaPericia ? (['atributo'] as const) : []),
    ...(subida.poder ? (['poder'] as const) : []),
    ...(subida.grau && graus.quantas > 0 ? (['grau'] as const) : []),
    ...(subida.ritual ? (['ritual'] as const) : []),
    'resumo',
  ]
  const indice = Math.min(posicao, passos.length - 1)
  const passo = passos[indice]

  /** Mudar trilha ou atributo derruba o que foi conferido com eles. */
  function escolher(patch: Partial<EscolhasDaSubida>, derruba = false) {
    setE((atual) => ({ ...atual, ...(derruba ? { pericia: null, poder: null, transcender: null, graus: [] } : {}), ...patch }))
    if (derruba) setAberto(null)
  }

  const contexto = {
    atributos: { agi: depois.agi, for: depois.forAttr, int: depois.intAttr, pre: depois.pre, vig: depois.vig },
    treinadas: new Set(PERICIAS.map((p) => p.nome).filter((n) => grauDaPericia(depois.pericias[n]) > 0)),
    nex: subida.nex,
  }
  const jaTem = new Set(ficha.poderesClasse.map((p) => normalizar(p.nome)))
  const listaDeClasse: ItemDaLista[] = poderesDaClasse(poderes ?? [], subida.classe).map((p) => {
    const r = avaliarRequisitos(p.requisitos ?? null, contexto)
    return {
      chave: p.nome,
      nome: p.nome,
      descricao: p.descricao,
      etiqueta: jaTem.has(normalizar(p.nome)) ? 'Já na ficha' : normalizar(p.rotulo) === 'geral' ? 'Geral' : null,
      bloqueio: r.atende ? null : `Falta: ${r.naoAtendidos.join(', ')}`,
      confira: r.naoVerificados.join(', ') || null,
    }
  })
  const outrasTrilhas: ItemDaLista[] = daClasse
    .filter((t) => t.slug !== trilha?.slug)
    .flatMap((t) => habilidadesDoNivel(t, 10).map((h) => ({ chave: `${t.slug}|${h.nome}`, nome: h.nome.replace(/\.$/, ''), descricao: h.descricao, etiqueta: t.nome })))
  const transcendencias = useMemo(() => (modo === 'transcender' && poderes ? opcoesDeTranscender(ficha, poderes) : []), [modo, poderes, ficha])
  const pedeAfinidade = ganhaAfinidade(depois)
  const ritualNovo = e.transcender?.ritual ?? null

  function abrir(chave: string) {
    setAberto(chave)
    if (modo === 'transcender') {
      const opcao = transcendencias.find((o) => o.nome === chave)
      return escolher({ poder: null, transcender: opcao && !opcao.bloqueio ? { opcao, ritual: null, afinidade: e.transcender?.afinidade ?? null } : null })
    }
    const item = (modo === 'trilha' ? outrasTrilhas : listaDeClasse).find((i) => i.chave === chave)
    escolher({ transcender: null, poder: item && !item.bloqueio ? { nome: item.nome, descricao: item.descricao } : null })
  }

  function mudarModo(novo: ModoDoPoder) {
    setModo(novo)
    setAberto(null)
    escolher({ poder: null, transcender: null })
  }

  /** O que falta no passo para seguir. */
  const falta: string | null =
    passo === 'trilha'
      ? e.trilha ? null : 'Escolha a trilha.'
      : passo === 'atributo'
        ? subida.atributo && !e.atributo ? 'Escolha o atributo.' : ganhaPericia && !e.pericia ? 'Escolha a perícia nova.' : null
        : passo === 'poder'
          ? e.transcender
            ? pedeAfinidade && !e.transcender.afinidade
              ? 'Escolha a afinidade.'
              : e.transcender.opcao.pedeRitual && !e.transcender.ritual ? 'Escolha o ritual.' : null
            : e.poder ? null : 'Escolha o poder.'
          : passo === 'grau'
            ? e.graus.length < graus.quantas ? `Escolha mais ${graus.quantas - e.graus.length}.` : null
            : passo === 'ritual'
              ? e.ritual ? null : 'Escolha o ritual.'
              : null

  const { patch, ganho } = patchDaSubida(ficha, subida, escolhas)
  const novaFicha = { ...ficha, ...patch }
  const bonusAntes = sugerirRecursos(ficha)?.bonus ?? []
  const bonusDepois = sugerirRecursos(novaFicha)?.bonus ?? []
  const avisoManual = bonusParaConferir(novaFicha, subida.nivel)
  const daTabela = PROGRESSAO[subida.classe.slug]?.find((l) => l.nex === `${subida.nex}%`)
  const nomeDoNivel = ficha.regraNexExperiencia ? `nível ${subida.nivel}` : `NEX ${subida.nex}%`

  function ir(para: number) {
    setErro(null)
    setPosicao(para)
    corpoRef.current?.scrollTo({ top: 0 })
  }

  async function confirmar() {
    setSalvando(true)
    setErro(null)
    const recusa = await salvarJunto(patch)
    setSalvando(false)
    if (recusa) return setErro(recusa)
    const antes = Object.fromEntries(Object.keys(patch).map((campo) => [campo, ficha[campo as keyof FichaPersonagem]])) as Partial<FichaPersonagem>
    oferecer({ texto: `Subiu para ${nomeDoNivel}`, reverter: () => antes })
    ref.current?.close()
  }

  const carregando = !poderes || !trilhas
  const ritualNaFicha = ritualNovo ? { rituais: { ...ficha.rituais, [`c${ritualNovo.circulo}`]: [...ficha.rituais[`c${ritualNovo.circulo}` as 'c1'], ritualNovo] } } : ficha

  return (
    <dialog
      ref={ref}
      onClose={onFechar}
      onCancel={(ev) => salvando && ev.preventDefault()}
      aria-labelledby={titulo}
      className="m-auto h-[min(46rem,94dvh)] max-h-none w-[min(44rem,calc(100vw-1rem))] flex-col overflow-hidden rounded-2xl border border-border bg-card p-0 text-foreground shadow-2xl open:flex backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <header className="space-y-2 border-b border-border px-4 py-3 sm:px-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id={titulo} className="text-lg font-semibold">Subir para {nomeDoNivel}</h2>
            <p className="text-sm text-muted-foreground">
              Passo {indice + 1} de {passos.length}: {TITULO[passo]}
              {!subidaLivre && ` · ${ficha.subidasLiberadas === 1 ? '1 nível liberado' : `${ficha.subidasLiberadas} níveis liberados`}`}
            </p>
          </div>
          <button type="button" disabled={salvando} onClick={() => ref.current?.close()} aria-label="Fechar" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-accent ${foco}`}>
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div aria-hidden="true" className="flex gap-1">
          {passos.map((p, i) => (
            <span key={p} className={`h-1 flex-1 rounded-full ${i <= indice ? 'bg-primary' : 'bg-muted'}`} />
          ))}
        </div>
      </header>

      <div ref={corpoRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
        {carregando && !erro && <p role="status" className="text-sm text-muted-foreground">Carregando…</p>}

        {!carregando && passo === 'trilha' && (
          <Lista
            rotulo="Buscar trilha"
            escolhido={e.trilha?.slug ?? null}
            onEscolher={(slug) => escolher({ trilha: daClasse.find((t) => t.slug === slug) ?? null }, true)}
            itens={daClasse.map((t) => ({ chave: t.slug, nome: t.nome, etiqueta: t.fonte.sigla, descricao: [t.descricao, ...habilidadesDoNivel(t, subida.nex).map((h) => `**${h.nome}** ${h.descricao}`)].join('\n\n') }))}
          />
        )}

        {!carregando && passo === 'atributo' && (
          <>
            {subida.atributo && (
              <fieldset className="space-y-2">
                <legend className="text-sm font-semibold">Aumente um atributo em +1 (máximo 5)</legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {ORDEM_ATRIBUTOS.map((a) => (
                    <Opcao key={a} marcada={e.atributo === a} desabilitada={!podeAumentarAtributo(ficha, a)} onClick={() => escolher({ atributo: a }, true)}>
                      <span className="block font-semibold">{NOME_COMPLETO[a]}</span>
                      <span className="text-muted-foreground">
                        {valorAtributo(ficha, a)}{podeAumentarAtributo(ficha, a) && ` → ${valorAtributo(ficha, a) + 1}`}
                      </span>
                    </Opcao>
                  ))}
                </div>
              </fieldset>
            )}
            {ganhaPericia && (
              <fieldset className="space-y-2">
                <legend className="text-sm font-semibold">O Intelecto aumentou: treine uma perícia nova</legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {PERICIAS.filter((p) => grauDaPericia(ficha.pericias[p.nome]) === 0).map((p) => (
                    <Opcao key={p.nome} marcada={e.pericia === p.nome} onClick={() => escolher({ pericia: p.nome, graus: [] })}>
                      {p.nome} <span className="text-xs text-muted-foreground">{ATRIBUTO_NOME[p.atributo]}</span>
                    </Opcao>
                  ))}
                </div>
              </fieldset>
            )}
          </>
        )}

        {!carregando && passo === 'poder' && (
          <>
            {possuido ? (
              <p className="text-sm text-muted-foreground">Possuído: todo poder novo de ocultista é Transcender.</p>
            ) : (
              <div role="group" aria-label="De onde vem o poder" className="flex flex-wrap gap-2">
                <Opcao marcada={modo === 'classe'} onClick={() => mudarModo('classe')}>Poder de {subida.classe.nome}</Opcao>
                {subida.versatilidade && <Opcao marcada={modo === 'trilha'} onClick={() => mudarModo('trilha')}>Habilidade de outra trilha</Opcao>}
                <Opcao marcada={modo === 'transcender'} onClick={() => mudarModo('transcender')}>Transcender</Opcao>
              </div>
            )}
            {modo === 'transcender' && (
              <>
                {custoDeTranscender(depois) > 0 && <p className="text-sm text-muted-foreground">Ao transcender, você não recebe a Sanidade deste nível ({custoDeTranscender(depois)}).</p>}
                {pedeAfinidade && (
                  <fieldset className="space-y-2">
                    <legend className="text-sm font-semibold">Escolha o poder e, com ele, a sua afinidade</legend>
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                      {ELEMENTOS_DE_COMPONENTE.map((el) => (
                        <button
                          key={el}
                          type="button"
                          disabled={!e.transcender}
                          aria-pressed={e.transcender?.afinidade === el}
                          onClick={() => e.transcender && escolher({ transcender: { ...e.transcender, afinidade: el } })}
                          className={`min-h-10 rounded border px-2 text-sm font-semibold disabled:opacity-40 ${foco} ${e.transcender?.afinidade === el ? `${getElementStyle(el).active} ring-2 ring-current` : getElementStyle(el).filter}`}
                        >
                          {el}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                )}
              </>
            )}
            <Lista
              key={modo}
              rotulo="Buscar poder"
              escolhido={aberto}
              onEscolher={abrir}
              itens={
                modo === 'classe'
                  ? listaDeClasse
                  : modo === 'trilha'
                    ? outrasTrilhas
                    : transcendencias.map((o) => ({
                        chave: o.nome,
                        nome: o.nome,
                        elemento: o.elemento,
                        etiqueta: o.segunda ? 'Com afinidade' : null,
                        descricao: o.afinidade ? `${o.descricao}\n\n**Afinidade:** ${o.afinidade}` : o.descricao,
                        bloqueio: o.bloqueio,
                      }))
              }
            >
              {e.transcender?.opcao.pedeRitual && (
                <EscolhaDeRitual ficha={ficha} maximo={circuloDeAprender(depois.nex)} ritual={ritualNovo} onEscolher={(ritual) => e.transcender && escolher({ transcender: { ...e.transcender, ritual } })} />
              )}
            </Lista>
          </>
        )}

        {!carregando && passo === 'grau' && (
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">
              Suba {graus.quantas} {graus.quantas === 1 ? 'perícia treinada' : 'perícias treinadas'} em um grau ({e.graus.length} de {graus.quantas})
            </legend>
            <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:grid-cols-3">
              {graus.opcoes.map((nome) => {
                const marcada = e.graus.includes(nome)
                const grau = grauDaPericia(depois.pericias[nome])
                return (
                  <Opcao key={nome} marcada={marcada} desabilitada={!marcada && e.graus.length >= graus.quantas} onClick={() => escolher({ graus: marcada ? e.graus.filter((g) => g !== nome) : [...e.graus, nome] })}>
                    <span className="block font-semibold">{nome}</span>
                    <span className="text-xs text-muted-foreground">{NOME_GRAU[grau]} → {NOME_GRAU[grau + 1]}</span>
                  </Opcao>
                )
              })}
            </div>
          </fieldset>
        )}

        {!carregando && passo === 'ritual' && (
          <>
            <p className="text-sm text-muted-foreground">A cada avanço você aprende um ritual de até {maiorCirculo(subida.nex)}º círculo.</p>
            <EscolhaDeRitual ficha={ritualNaFicha} maximo={maiorCirculo(subida.nex)} ritual={e.ritual} onEscolher={(ritual) => escolher({ ritual })} />
          </>
        )}

        {!carregando && passo === 'resumo' && (
          <>
            <dl className="space-y-2">
              {([
                { rotulo: 'PV', campo: 'pv', valor: ganho.pv, de: ficha.pvMax, para: novaFicha.pvMax, base: 'classe e Vigor' },
                { rotulo: sigla, campo: 'pe', valor: ganho.pe, de: ficha.peMax, para: novaFicha.peMax, base: 'classe e Presença' },
                ...(usaDeterminacao(ficha) ? [] : [{ rotulo: 'SAN', campo: 'san' as const, valor: ganho.san, de: ficha.sanMax, para: novaFicha.sanMax, base: e.transcender ? 'classe, menos o transcender' : 'classe' }]),
              ] as const).map((r) => (
                <div key={r.rotulo} className="flex flex-wrap items-baseline gap-x-3 rounded border border-border px-3 py-2">
                  <dt className="w-10 font-bold">{r.rotulo}</dt>
                  <dd className="font-semibold tabular-nums">{r.de} → {r.para}</dd>
                  <dd className="text-sm text-muted-foreground">{origemDoGanho(r.valor, r.campo, r.base, bonusAntes, bonusDepois) || 'não muda'}</dd>
                </div>
              ))}
            </dl>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {subida.escolheTrilha && e.trilha && <li>Trilha: {e.trilha.nome}</li>}
              {habilidades.map((h) => <li key={h.nome}>{trilha?.nome}: {h.nome.replace(/\.$/, '')}</li>)}
              {e.atributo && <li>{NOME_COMPLETO[e.atributo]} {valorAtributo(ficha, e.atributo)} → {valorAtributo(ficha, e.atributo) + 1}</li>}
              {ganhaPericia && e.atributo !== 'int' && <li>Intelecto {ficha.intAttr} → {depois.intAttr}</li>}
              {ganhaPericia && e.pericia && <li>Treinado em {e.pericia}</li>}
              {e.poder && <li>Poder: {e.poder.nome}</li>}
              {e.transcender && <li>Transcender: {ritualNovo ? `${e.transcender.opcao.nome}: ${ritualNovo.nome}` : e.transcender.opcao.nome}{e.transcender.afinidade && pedeAfinidade && ` · afinidade com ${e.transcender.afinidade}`}</li>}
              {e.graus.length > 0 && <li>Sobem de grau: {e.graus.join(', ')}</li>}
              {e.ritual && <li>Ritual: {e.ritual.nome}</li>}
              {daTabela && <li className="text-muted-foreground">Na tabela da classe: {daTabela.habilidades}</li>}
            </ul>
            {subida.habilidadeDeTrilha && habilidades.length === 0 && (
              <p className="text-sm text-amber-700 dark:text-amber-400">Não achei a habilidade de NEX {subida.nex}% da trilha {trilha?.nome ?? ficha.trilha} no acervo. Adicione à mão na aba Habilidades.</p>
            )}
            {avisoManual && <p className="text-sm text-amber-700 dark:text-amber-400">{avisoManual}</p>}
          </>
        )}
      </div>

      <footer className="space-y-2 border-t border-border px-4 py-3 sm:px-5">
        {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
        <div className="flex items-center justify-between gap-3">
          <button type="button" disabled={indice === 0 || salvando} onClick={() => ir(indice - 1)} className={btnGhost}>Voltar</button>
          <div className="flex items-center gap-3">
            {falta && !carregando && <span role="status" className="text-right text-xs text-muted-foreground">{falta}</span>}
            {passo === 'resumo' ? (
              <button type="button" disabled={salvando || carregando} onClick={() => void confirmar()} className={btnPrimary}>{salvando ? 'Salvando…' : 'Subir de nível'}</button>
            ) : (
              <button type="button" disabled={falta !== null || carregando} onClick={() => ir(indice + 1)} className={btnPrimary}>Próximo</button>
            )}
          </div>
        </div>
      </footer>
    </dialog>
  )
}
