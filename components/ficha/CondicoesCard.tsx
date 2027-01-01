'use client'

import { useEffect, useRef, useState } from 'react'
import type { CondicaoCatalogo } from '@/lib/types'
import { Plus, Trash2 } from 'lucide-react'
import { resumoDosEfeitos, selosDaCondicao } from '@/lib/condicoes-efeitos'
import { textoDaDuracao } from '@/lib/combate-da-ficha'
import SeletorDeCondicoes, { semAcento } from './SeletorDeCondicoes'
import IconeDeTipo from './IconeDeTipo'
import { useCondicoes } from './CondicoesContext'
import { useFicha } from './FichaContext'

// Usadas só se o catálogo não carregar; o campo aceita qualquer texto (efeitos de itens, rituais etc.).
const SUGESTOES = [
  'Abalado', 'Agarrado', 'Alquebrado', 'Apavorado', 'Atordoado', 'Caído', 'Cego', 'Confuso', 'Debilitado',
  'Desprevenido', 'Doente', 'Em chamas', 'Enjoado', 'Enredado', 'Envenenado', 'Esmorecido', 'Exausto',
  'Fascinado', 'Fatigado', 'Fraco', 'Frustrado', 'Imóvel', 'Indefeso', 'Lento', 'Ofuscado', 'Paralisado',
  'Pasmo', 'Petrificado', 'Sangrando', 'Surdo', 'Surpreendido', 'Vulnerável',
]

const MAX_TEXTO = 40

/**
 * Em combate, condição do livro marcada aqui vai para o mestre ver. Texto livre, e tudo fora de
 * combate, fica só neste navegador.
 */
export default function CondicoesCard({ catalogo }: { catalogo: CondicaoCatalogo[] }) {
  const { combate, marcarNoCombate, anotacoes, anotar, apagar, calcular, alternarCalculo, efeitos } = useCondicoes()
  const { podeEditar } = useFicha()
  const [erro, setErro] = useState<string | null>(null)
  const [adicionando, setAdicionando] = useState(false)
  /** Condição com o balão aberto; `seta` é o meio do ícone dela, em px. */
  const [aberta, setAberta] = useState<{ nome: string; seta: number } | null>(null)
  const barra = useRef<HTMLDivElement>(null)

  // Como todo balão: fecha com Esc ou tocando fora dele e da barra.
  useEffect(() => {
    if (aberta === null) return
    const fora = (e: PointerEvent) => {
      if (!barra.current?.contains(e.target as Node)) setAberta(null)
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAberta(null)
    }
    document.addEventListener('pointerdown', fora)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('pointerdown', fora)
      document.removeEventListener('keydown', tecla)
    }
  }, [aberta])
  const doMestre = combate.doMestre
  const doJogador = combate.doJogador.filter((c) => !doMestre.some((m) => m.toLowerCase() === c.toLowerCase()))
  // Cada condição uma vez só; vale a origem mais forte (mestre, depois combate, depois anotação).
  const lista = [
    ...doMestre.map((nome) => {
      const faltam = combate.duracoes[nome] ?? null
      return { nome, faltam, origem: `Marcada pelo mestre${faltam === null ? '' : `: ${textoDaDuracao(faltam)}`}`, remover: null }
    }),
    ...doJogador.map((nome) => ({ nome, faltam: null, origem: 'No combate, por você', remover: () => void marcar(nome, false) })),
    ...anotacoes
      .filter((nome) => ![...doMestre, ...doJogador].some((c) => semAcento(c) === semAcento(nome)))
      .map((nome) => ({ nome, faltam: null, origem: 'Anotação sua', remover: () => apagar(nome) })),
  ]
  const selecionada = lista.find((c) => c.nome === aberta?.nome) ?? null
  const resumo = resumoDosEfeitos(efeitos)

  async function marcar(nome: string, marcada: boolean) {
    setErro(await marcarNoCombate(nome, marcada))
  }
  const regras = new Map(catalogo.map((c) => [c.nome.toLowerCase(), c.descricao]))

  const ativas = new Set([...doMestre, ...doJogador, ...anotacoes].map(semAcento))
  const opcoes = catalogo.length > 0 ? catalogo : SUGESTOES.map((nome) => ({ nome, descricao: '', tipo: null }))

  const tipos = new Map(catalogo.map((c) => [c.nome.toLowerCase(), c.tipo]))
  const icone = (nome: string) => <IconeDeTipo nome={nome} tipo={tipos.get(nome.toLowerCase())} />

  function escolher(nome: string) {
    setAdicionando(false)
    if (combate.vaga && catalogo.length > 0) void marcar(nome, true)
    else anotar(nome)
  }

  return (
    <section className="space-y-2" aria-label="Condições e efeitos">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-foreground dark:text-slate-100">Condições e efeitos</h3>
        {lista.length > 0 && (
          <button
            type="button"
            role="switch"
            aria-checked={calcular}
            onClick={alternarCalculo}
            className="flex min-h-8 items-center gap-2 text-[11px] text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Aplicar nos números
            <span className={`flex h-4 w-7 rounded-full p-0.5 ${calcular ? 'justify-end bg-primary' : 'justify-start bg-muted-foreground/40'}`}>
              <span className="h-3 w-3 rounded-full bg-white" />
            </span>
          </button>
        )}
      </div>

      <div ref={barra} className="relative">
        <ul className="flex flex-wrap gap-2" aria-live="polite">
          {lista.map((c) => {
            const selos = selosDaCondicao(c.nome)
            const marcada = c.nome === selecionada?.nome
            const alternar = ({ parentElement: icone }: HTMLElement) => {
              if (!icone) return
              setAdicionando(false)
              setAberta(marcada ? null : { nome: c.nome, seta: icone.offsetLeft + icone.offsetWidth / 2 })
            }
            return (
              <li key={c.nome} className="relative">
                {/* div, e não button: numa ficha só de leitura o fieldset desativaria a consulta. */}
                <div
                  role="button"
                  tabIndex={0}
                  title={c.faltam === null ? c.nome : `${c.nome}: ${textoDaDuracao(c.faltam)}`}
                  aria-label={[c.nome, ...selos, ...(c.faltam === null ? [] : [textoDaDuracao(c.faltam)])].join(', ')}
                  aria-expanded={marcada}
                  onClick={(e) => alternar(e.currentTarget)}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter' && e.key !== ' ') return
                    e.preventDefault()
                    alternar(e.currentTarget)
                  }}
                  className={`flex h-12 w-12 cursor-pointer items-center justify-center rounded border-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&>span]:pointer-events-none [&_svg]:h-8 [&_svg]:w-8 ${
                    selos.length > 0 ? 'border-amber-500 bg-amber-500/10' : 'border-slate-500 bg-muted'
                  } ${marcada ? 'ring-2 ring-ring' : ''}`}
                >
                  {icone(c.nome)}
                </div>
                {c.faltam !== null && (
                  <span aria-hidden="true" className="pointer-events-none absolute -bottom-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full border border-border bg-card px-1 text-[11px] font-bold tabular-nums text-foreground">
                    {c.faltam}
                  </span>
                )}
              </li>
            )
          })}
          {podeEditar && <li>
            <button
              type="button"
              onClick={() => {
                setAberta(null)
                setAdicionando((v) => !v)
              }}
              aria-label="Adicionar condição"
              aria-expanded={adicionando}
              title="Adicionar condição"
              className="flex h-12 w-12 items-center justify-center rounded border-2 border-dashed border-border text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
            </button>
          </li>}
        </ul>

        {selecionada && aberta && (
          <div
            role="dialog"
            aria-label={selecionada.nome}
            className="absolute inset-x-0 top-full z-20 mt-2 space-y-1 rounded border border-border bg-card p-2 text-[11px] leading-relaxed text-muted-foreground shadow-xl"
          >
            <span
              aria-hidden="true"
              className="absolute -top-[5px] h-2 w-2 -translate-x-1/2 rotate-45 border-l border-t border-border bg-card"
              style={{ left: aberta.seta - 1 }}
            />
            <div className="flex items-center justify-between gap-2">
              <b className="text-sm text-foreground">{selecionada.nome}</b>
              {podeEditar && selecionada.remover && (
                <button
                  type="button"
                  onClick={() => {
                    selecionada.remover?.()
                    setAberta(null)
                  }}
                  className="flex min-h-8 shrink-0 items-center gap-1.5 rounded border border-border px-2 text-xs font-semibold text-red-600 hover:bg-red-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-red-400"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Remover
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1">
              {selosDaCondicao(selecionada.nome).map((selo) => (
                <span key={selo} className="rounded bg-amber-500/20 px-1 text-[10px] font-bold text-amber-700 dark:text-amber-400">
                  {selo}
                </span>
              ))}
              <span>{selecionada.origem}</span>
            </div>
            {regras.get(selecionada.nome.toLowerCase()) && <p>{regras.get(selecionada.nome.toLowerCase())}</p>}
          </div>
        )}
      </div>

      {adicionando && (
        <SeletorDeCondicoes
          opcoes={opcoes}
          ativas={ativas}
          maxTexto={MAX_TEXTO}
          onEscolher={escolher}
          onAnotar={(texto) => {
            setAdicionando(false)
            anotar(texto)
          }}
          onFechar={() => setAdicionando(false)}
        />
      )}

      {erro && <p className="text-xs text-red-500">{erro}</p>}
      {(resumo || efeitos.avisos.length > 0) && (
        <div className="space-y-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
          {resumo && <p>Agora: {resumo}</p>}
          {efeitos.avisos.map((a) => (
            <p key={a} className="font-medium">
              {a}
            </p>
          ))}
        </div>
      )}
    </section>
  )
}
