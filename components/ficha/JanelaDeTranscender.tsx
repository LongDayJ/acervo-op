'use client'

/** Escolha do poder paranormal ao transcender: pré-requisitos, afinidade e preço antes de confirmar. */

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ChevronDown, Lock, X } from 'lucide-react'
import { catalogoPoderes, catalogoRituais, type ItemCatalogo } from '@/actions/catalogo'
import { btnPrimary, inputCls } from '@/components/ui-classes'
import { combina } from '@/lib/busca'
import { ELEMENTOS_DE_COMPONENTE, type ElementoDeComponente } from '@/lib/componentes'
import { lerRitual } from '@/lib/ritual-da-ficha'
import {
  circuloDeAprender,
  custoDeTranscender,
  ganhaAfinidade,
  opcoesDeTranscender,
  patchDeTranscender,
  type OpcaoDeTranscender,
  type RitualAprendido,
} from '@/lib/transcender'
import type { FichaPersonagem, RituaisData } from '@/lib/types'
import { getElementStyle } from '@/lib/utils'
import { useDesfazer } from './DesfazerContext'
import { useFicha } from './FichaContext'
import { TARJA } from './HabilidadeVisual'
import { MarkdownText } from '@/components/markdown-text'
import { duracaoDaCena, prepararCena, type CenaDoElemento } from './Manifestacao'

const foco = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

export default function JanelaDeTranscender({ onFechar, onTranscender }: { onFechar: () => void; onTranscender: (cena: CenaDoElemento) => void }) {
  const { ficha } = useFicha()
  const { mudar } = useDesfazer()
  const ref = useRef<HTMLDialogElement>(null)
  const titulo = useId()
  const [acervo, setAcervo] = useState<ItemCatalogo[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [termo, setTermo] = useState('')
  const [elemento, setElemento] = useState<string | null>(null)
  const [aberta, setAberta] = useState<string | null>(null)
  const [afinidade, setAfinidade] = useState<ElementoDeComponente | null>(null)
  const [ritual, setRitual] = useState<RitualAprendido | null>(null)

  useEffect(() => {
    const el = ref.current
    if (el && !el.open) el.showModal()
    let vivo = true
    catalogoPoderes().then((r) => {
      if (!vivo) return
      if (r.ok) setAcervo(r.data)
      else setErro(r.error)
    })
    return () => {
      vivo = false
    }
  }, [])

  const custo = custoDeTranscender(ficha)
  const pedeAfinidade = ganhaAfinidade(ficha)
  const opcoes = useMemo(() => (acervo ? opcoesDeTranscender(ficha, acervo) : []), [acervo, ficha])
  // O acervo tem mais que os quatro do livro (Intenção, Transmissão...).
  const elementos = [...new Set(opcoes.flatMap((o) => o.elemento ?? []))].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  const busca = termo.trim()
  const visiveis = opcoes.filter(
    (o) => (!elemento || o.elemento === elemento || o.pedeRitual) && (!busca || combina([o.nome, o.descricao], busca)),
  )

  function confirmar(opcao: OpcaoDeTranscender) {
    const poder = ritual ? `${opcao.nome}: ${ritual.nome}` : opcao.nome
    mudar(`Transcendeu: ${poder}`, patchDeTranscender(ficha, { opcao, ritual: opcao.pedeRitual ? ritual : null, afinidade }), duracaoDaCena(afinidade !== null))
    ref.current?.close()
    // Quando a afinidade desperta, a cena é dela, mesmo que o poder seja de outro elemento.
    onTranscender({ elemento: afinidade ?? ritual?.elemento ?? opcao.elemento ?? '', poder, afinidade: afinidade !== null })
  }

  /** O que ainda falta preencher para confirmar. */
  function pendencia(o: OpcaoDeTranscender): string | null {
    if (pedeAfinidade && !afinidade) return 'Escolha o elemento da afinidade, no topo.'
    return o.pedeRitual && !ritual ? 'Escolha o ritual.' : null
  }

  return (
    <dialog
      ref={ref}
      onClose={onFechar}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close()
      }}
      aria-labelledby={titulo}
      className="m-auto h-[min(46rem,94dvh)] max-h-none w-[min(44rem,calc(100vw-1rem))] flex-col overflow-hidden rounded-2xl border border-border bg-card p-0 text-foreground shadow-2xl open:flex backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <header className="space-y-3 border-b border-border px-4 py-3 sm:px-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id={titulo} className="text-lg font-semibold">
              Transcender
            </h2>
            <p className="text-sm text-muted-foreground">
              {custo > 0 ? `Você ganha um poder paranormal e perde ${custo} de Sanidade máxima (${ficha.sanMax} → ${ficha.sanMax - custo}).` : 'Você ganha um poder paranormal.'}
            </p>
          </div>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Fechar" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-accent ${foco}`}>
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {pedeAfinidade && (
          <fieldset className="rounded-lg border border-primary/50 p-3">
            <legend className="px-1 text-sm font-semibold">Sua afinidade</legend>
            <p className="mb-2 text-xs text-muted-foreground">Você chegou a NEX 50%: desta vez, desenvolve afinidade com um elemento.</p>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {ELEMENTOS_DE_COMPONENTE.map((e) => (
                <button
                  key={e}
                  type="button"
                  aria-pressed={afinidade === e}
                  onClick={() => {
                    setAfinidade(e)
                    prepararCena(e, true)
                  }}
                  className={`min-h-10 rounded border px-2 text-sm font-semibold ${foco} ${afinidade === e ? `${getElementStyle(e).active} ring-2 ring-current` : getElementStyle(e).filter}`}
                >
                  {e}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        <input type="search" value={termo} onChange={(e) => setTermo(e.target.value)} placeholder="Buscar poder" aria-label="Buscar poder" className={`${inputCls} w-full`} />
        <div role="group" aria-label="Filtrar por elemento" className="flex flex-wrap gap-1.5">
          {elementos.map((e) => (
            <button
              key={e}
              type="button"
              aria-pressed={elemento === e}
              onClick={() => setElemento(elemento === e ? null : e)}
              className={`h-9 rounded-full border px-3 text-xs font-semibold ${foco} ${elemento === e ? getElementStyle(e).active : getElementStyle(e).filter}`}
            >
              {e}
            </button>
          ))}
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {erro && <p role="alert" className="p-5 text-sm text-destructive">{erro}</p>}
        {!erro && !acervo && <p className="p-5 text-sm text-muted-foreground">Carregando poderes…</p>}
        {acervo && visiveis.length === 0 && <p className="p-5 text-sm text-muted-foreground">Nenhum poder com esse filtro.</p>}
        <ul className="divide-y divide-border">
          {visiveis.map((o) => {
            const expandida = aberta === o.nome
            const falta = pendencia(o)
            return (
              <li key={o.nome} className={expandida ? 'bg-background' : ''}>
                <button
                  type="button"
                  aria-expanded={expandida}
                  onClick={() => {
                    setAberta(expandida ? null : o.nome)
                    if (!afinidade && o.elemento) prepararCena(o.elemento, false)
                    setRitual(null)
                  }}
                  className={`flex min-h-12 w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-background/60 sm:px-5 ${foco} focus-visible:ring-inset`}
                >
                  <span className="min-w-0 flex-1">
                    <span className={`flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold ${o.bloqueio ? 'text-muted-foreground' : ''}`}>
                      {o.nome}
                      {o.elemento && <span className={`${TARJA} ${getElementStyle(o.elemento).pill}`}>{o.elemento}</span>}
                      {o.segunda && <span className={`${TARJA} bg-primary/15 text-primary-forte`}>Com afinidade</span>}
                    </span>
                    {o.bloqueio && (
                      <span className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                        <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                        {o.bloqueio}
                      </span>
                    )}
                  </span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${expandida ? 'rotate-180' : ''}`} aria-hidden="true" />
                </button>

                {expandida && (
                  <div className="space-y-3 px-4 pb-4 text-sm sm:px-5">
                    {o.requisitos.length > 0 && (
                      <p>
                        <strong>Pré-requisito:</strong> {o.requisitos.join(', ')}
                      </p>
                    )}
                    <MarkdownText text={o.descricao} quebras className="[&_p]:text-sm" />
                    {o.afinidade && (
                      <p className={`leading-relaxed ${o.segunda ? 'rounded border border-primary/50 p-2' : 'text-muted-foreground'}`}>
                        <strong>Afinidade:</strong> {o.afinidade}
                      </p>
                    )}
                    {!o.bloqueio && (
                      <>
                        {o.pedeRitual && <EscolhaDeRitual ficha={ficha} maximo={circuloDeAprender(ficha.nex)} ritual={ritual} onEscolher={(r) => {
                          setRitual(r)
                          if (!afinidade && r) prepararCena(r.elemento, false)
                        }} />}
                        <div className="flex flex-wrap items-center justify-end gap-3">
                          {falta && <p className="text-xs text-muted-foreground">{falta}</p>}
                          <button type="button" disabled={falta !== null} onClick={() => confirmar(o)} className={btnPrimary}>
                            {custo > 0 ? `Transcender (−${custo} SAN)` : 'Transcender'}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </dialog>
  )
}

interface EscolhaDeRitualProps {
  ficha: Pick<FichaPersonagem, 'rituais'>
  /** Maior círculo que pode ser aprendido. */
  maximo: number
  ritual: RitualAprendido | null
  onEscolher: (r: RitualAprendido | null) => void
}

/** Um ritual que a ficha ainda não tem, até o círculo `maximo`. */
export function EscolhaDeRitual({ ficha, maximo, ritual, onEscolher }: EscolhaDeRitualProps) {
  const [lista, setLista] = useState<ItemCatalogo[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    let vivo = true
    catalogoRituais().then((r) => {
      if (!vivo) return
      if (r.ok) setLista(r.data)
      else setErro(r.error)
    })
    return () => {
      vivo = false
    }
  }, [])

  // Ritual de vários elementos é aprendido em um deles: cada par vira uma opção.
  const opcoes = useMemo<RitualAprendido[]>(
    () =>
      (lista ?? [])
        .flatMap((i) => {
          const circulo = i.circulo ?? 0
          if (circulo < 1 || circulo > maximo) return []
          const naFicha = ficha.rituais[`c${circulo}` as keyof RituaisData].filter((r) => r.nome === i.nome).map((r) => lerRitual(r.descricao ?? '').elementos)
          return (i.elementos ?? [i.elemento ?? ''])
            .filter((e) => !naFicha.some((tem) => tem.length === 0 || tem.includes(e)))
            .map((e) => ({ nome: i.nome, circulo, elemento: e, descricao: i.descricao.replace(/^\[[^\]]*\]/, `[${e}]`) }))
        })
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    [lista, maximo, ficha.rituais],
  )

  if (erro) return <p role="alert" className="text-sm text-destructive">{erro}</p>

  const chave = (r: RitualAprendido) => `${r.nome}|${r.elemento}`
  return (
    <div className="space-y-2">
      <label className="block space-y-1">
        <span className="text-sm font-semibold">Ritual aprendido</span>
        <select
          value={ritual ? chave(ritual) : ''}
          disabled={!lista}
          onChange={(e) => onEscolher(opcoes.find((r) => chave(r) === e.target.value) ?? null)}
          className={`${inputCls} w-full`}
        >
          <option value="">{lista ? 'Escolha um ritual' : 'Carregando rituais…'}</option>
          {[1, 2, 3, 4]
            .filter((c) => c <= maximo)
            .map((c) => (
              <optgroup key={c} label={`${c}º círculo`}>
                {opcoes
                  .filter((r) => r.circulo === c)
                  .map((r) => (
                    <option key={chave(r)} value={chave(r)}>
                      {r.nome} ({r.elemento})
                    </option>
                  ))}
              </optgroup>
            ))}
        </select>
      </label>
      {ritual && <p className="line-clamp-4 text-xs leading-relaxed text-muted-foreground">{lerRitual(ritual.descricao).descricao}</p>}
    </div>
  )
}
