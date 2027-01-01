'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Plus, X } from 'lucide-react'
import { catalogoModificacoes, type CatalogoModificacoes } from '@/actions/catalogo'
import { nomeDoItem } from '@/lib/item'
import { categoriaEfetiva, nivelDeCategoria } from '@/lib/ficha-rules'
import type { AplicaA, CategoriaItem, EquipItem, ModificacaoCatalogo, ModificacaoItem } from '@/lib/types'

const CATEGORIAS: CategoriaItem[] = ['0', 'I', 'II', 'III', 'IV']

interface Props {
  item: EquipItem
  onMudar: (item: EquipItem) => void
  onFechar: () => void
}

import { TIPO_PROTECAO, ehEscudo } from '@/lib/protecao'

/**
 * A que grupo de modificação o item pertence. 'nenhum' = tipo que o livro não modifica (operacionais,
 * explosivos, medicamentos...). null = desconhecido (item criado à mão): mostra todas.
 */
function grupoDoItem(item: EquipItem, armas: CatalogoModificacoes['armas']): AplicaA | 'nenhum' | null {
  const nome = item.nome.trim().toLowerCase()
  if (armas[nome]) return armas[nome]
  if (nome === 'câmera de aura paranormal' || nome === 'câmera de aura') return 'camera_aura'
  const tipo = item.tipo?.toLowerCase() ?? ''
  if (item.tipo === TIPO_PROTECAO) return ehEscudo(item) ? 'nenhum' : nome.includes('pesada') ? 'protecao_pesada' : 'protecao_leve'
  if (tipo.includes('muni')) return 'municao'
  if (tipo.includes('acess')) return 'acessorio'
  return tipo ? 'nenhum' : null
}

/** Modal de um item: categoria de origem, modificações e maldições. */
export default function EditorDeItem({ item, onMudar, onFechar }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [catalogo, setCatalogo] = useState<CatalogoModificacoes | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [aba, setAba] = useState<'modificacoes' | 'maldicoes'>('modificacoes')

  useEffect(() => {
    const el = ref.current
    if (el && !el.open) el.showModal()
    let vivo = true
    catalogoModificacoes().then((r) => {
      if (!vivo) return
      if (r.ok) setCatalogo(r.data)
      else setErro(r.error)
    })
    return () => {
      vivo = false
    }
  }, [])

  const aplicadas = item.modificacoes ?? []
  const grupo = catalogo ? grupoDoItem(item, catalogo.armas) : null
  const disponiveis = useMemo(() => {
    if (!catalogo) return []
    return catalogo.modificacoes
      .filter((m) => m.maldicao === (aba === 'maldicoes') && (grupo === null || (grupo !== 'nenhum' && m.aplicaA.includes(grupo))))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  }, [catalogo, aba, grupo])

  function alternar(m: ModificacaoCatalogo) {
    const tem = aplicadas.some((x) => x.nome === m.nome)
    const nova: ModificacaoItem = { nome: m.nome, efeito: m.efeito ?? m.descricao, maldicao: m.maldicao, incremento: m.incrementoCategoria }
    onMudar({ ...item, modificacoes: tem ? aplicadas.filter((x) => x.nome !== m.nome) : [...aplicadas, nova] })
  }

  return (
    <dialog
      ref={ref}
      onClose={onFechar}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close()
      }}
      aria-labelledby="editor-item-titulo"
      className="m-auto h-[min(40rem,90dvh)] max-h-none w-[min(34rem,calc(100vw-1rem))] flex-col overflow-hidden rounded-2xl border border-border bg-card p-0 text-foreground shadow-2xl open:flex backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <header className="space-y-3 border-b border-border px-5 pt-4">
        <div className="flex items-center justify-between gap-3">
          <h2 id="editor-item-titulo" className="truncate text-lg font-semibold">
            {nomeDoItem(item)}
          </h2>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Fechar"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <label className="flex items-center gap-2">
            Categoria de origem
            <select
              value={item.categoria ?? '0'}
              onChange={(e) => onMudar({ ...item, categoria: e.target.value as CategoriaItem })}
              className="h-8 rounded border border-border bg-background px-2 text-foreground"
            >
              {CATEGORIAS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
          <p aria-live="polite">
            Categoria final <strong className="text-base text-foreground">{categoriaEfetiva(item)}</strong>
          </p>
        </div>
        {nivelDeCategoria(item) > 4 && <p role="alert" className="text-xs text-red-400">Acima da categoria IV: retire alguma modificação.</p>}
        <div role="group" aria-label="Tipo de melhoria" className="flex">
          {(['modificacoes', 'maldicoes'] as const).map((a) => (
            <button
              key={a}
              type="button"
              aria-pressed={aba === a}
              onClick={() => setAba(a)}
              className={`border-b-2 px-3 py-2.5 text-xs font-semibold ${aba === a ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
            >
              {a === 'modificacoes' ? 'Modificações' : 'Maldições'}{' '}
              <span className="font-normal opacity-60">{aplicadas.filter((m) => m.maldicao === (a === 'maldicoes')).length || ''}</span>
            </button>
          ))}
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {erro && <p role="alert" className="p-5 text-sm text-destructive">{erro}</p>}
        {!catalogo && !erro && <p className="p-5 text-sm text-muted-foreground">Carregando…</p>}
        {catalogo && disponiveis.length === 0 && <p className="p-5 text-center text-sm text-muted-foreground">{grupo === 'nenhum' ? 'Este tipo de item não recebe modificações nem maldições.' : 'Nada disponível para este item.'}</p>}
        <ul className="divide-y divide-border">
          {disponiveis.map((m) => {
            const tem = aplicadas.some((x) => x.nome === m.nome)
            return (
              <li key={m.slug} className={`flex items-start gap-3 px-5 py-3 ${tem ? 'bg-background' : ''}`}>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground">
                    {m.nome}
                    {m.elemento && <span className="ml-2 rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">{m.elemento}</span>}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{m.efeito ?? m.descricao}</p>
                </div>
                <button
                  type="button"
                  onClick={() => alternar(m)}
                  aria-pressed={tem}
                  aria-label={tem ? `Retirar ${m.nome}` : `Aplicar ${m.nome}`}
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
                    tem ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'border-primary/50 text-primary hover:bg-primary hover:text-primary-foreground'
                  }`}
                >
                  {tem ? <Check className="h-5 w-5" aria-hidden="true" /> : <Plus className="h-5 w-5" aria-hidden="true" />}
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <footer className="flex justify-end border-t border-border px-5 py-3">
        <button type="button" onClick={() => ref.current?.close()} className="min-h-10 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90">
          Concluir
        </button>
      </footer>
    </dialog>
  )
}
