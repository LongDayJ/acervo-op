'use client'

/** Edição dos dados de um item no cartão. Muda só a cópia desta ficha; o catálogo fica como está. */

import { useRef, useState, type FormEvent } from 'react'
import { comPericia, lerItemDePericia } from '@/lib/kit'
import { nomeDoItem } from '@/lib/item'
import { municaoDoItem } from '@/lib/municao'
import { iconeDoEquipamentoPorNome } from './EspacosDeCarga'
import type { CategoriaItem, EquipItem } from '@/lib/types'

const CATEGORIAS: CategoriaItem[] = ['0', 'I', 'II', 'III', 'IV']
const campo = 'min-h-9 w-full rounded border border-border bg-background px-2 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring'

export type DadosEditados = Pick<EquipItem, 'nome' | 'apelido' | 'descricao' | 'espacos'> & { categoria: CategoriaItem }

/** Item do livro mantém o nome original; o que o jogador escreve vira apelido. O criado à mão muda de nome. */
const ehDoLivro = (item: EquipItem): boolean => Boolean(item.tipo || municaoDoItem(item.nome) || iconeDoEquipamentoPorNome(item.nome))

interface Props {
  item: EquipItem
  /** Motivo para recusar o nome; nulo = pode. */
  recusarNome: (nome: string) => string | null
  onSalvar: (dados: DadosEditados) => void
  onCancelar: () => void
}

export default function DadosDoItem({ item, recusarNome, onSalvar, onCancelar }: Props) {
  const doLivro = ehDoLivro(item)
  const [nome, setNome] = useState(nomeDoItem(item))
  const [original, setOriginal] = useState(item.nome)
  const campoNome = useRef<HTMLInputElement>(null)
  // Kit e vestimenta guardam a perícia no nome original.
  const dePericia = lerItemDePericia(original)
  const pericia = dePericia?.pericias.find((p) => p.toLowerCase() === dePericia.pericia?.toLowerCase()) ?? dePericia?.pericia ?? ''

  function mudarNome(novo: string) {
    campoNome.current?.setCustomValidity('')
    setNome(novo)
    // Escrever o nome completo, "Vestimenta (Furtividade)", também troca a perícia.
    const lido = lerItemDePericia(novo)
    if (!doLivro || (lido?.pericia && lido.pericias.includes(lido.pericia))) setOriginal(novo)
  }

  function mudarPericia(noCatalogo: string, nova: string) {
    campoNome.current?.setCustomValidity('')
    const novo = comPericia(noCatalogo, nova)
    if (nome.trim() === original) setNome(novo)
    setOriginal(novo)
  }

  function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const texto = (campo: string) => form.get(campo)?.toString().trim() ?? ''
    const nomeFinal = original.trim()
    if (!nomeFinal) return
    const apelido = nome.trim()
    const recusa = nomeFinal === item.nome ? null : recusarNome(nomeFinal)
    if (recusa) {
      campoNome.current?.setCustomValidity(recusa)
      campoNome.current?.reportValidity()
      return
    }
    onSalvar({
      nome: nomeFinal,
      apelido: apelido && apelido !== nomeFinal ? apelido : undefined,
      descricao: texto('descricao'),
      espacos: Number(texto('espacos')) || 0,
      categoria: texto('categoria') as CategoriaItem,
    })
  }

  return (
    <form onSubmit={salvar} className="grid gap-2 border-t border-border p-3 text-xs font-semibold text-foreground">
      <label className="grid gap-1">
        Nome
        <input ref={campoNome} name="nome" value={nome} onChange={(e) => mudarNome(e.target.value)} placeholder={original} required={!doLivro} maxLength={100} autoFocus aria-describedby={doLivro ? 'ajuda-do-nome' : undefined} className={campo} />
        {doLivro && (
          <span id="ajuda-do-nome" className="font-normal text-muted-foreground">
            Bônus e ícone continuam os de {original}. Vazio volta ao nome do livro.
          </span>
        )}
      </label>
      {dePericia && (
        <label className="grid gap-1">
          Perícia
          <select value={pericia} onChange={(e) => mudarPericia(dePericia.noCatalogo, e.target.value)} className={campo}>
            {!dePericia.pericias.includes(pericia) && (
              <option value={pericia} disabled>
                {pericia || 'Escolha a perícia'}
              </option>
            )}
            {dePericia.pericias.map((p) => {
              const recusada = recusarNome(comPericia(dePericia.noCatalogo, p)) !== null
              return (
                <option key={p} value={p} disabled={recusada}>
                  {p}
                  {recusada && ' (já tem)'}
                </option>
              )
            })}
          </select>
        </label>
      )}
      <div className="grid grid-cols-2 gap-2">
        <label className="grid gap-1">
          Espaços
          <input name="espacos" type="number" min={0} step={0.5} defaultValue={item.espacos} required className={campo} />
        </label>
        <label className="grid gap-1">
          Categoria de origem
          <select name="categoria" defaultValue={item.categoria ?? '0'} className={campo}>
            {CATEGORIAS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="grid gap-1">
        Descrição
        <textarea name="descricao" defaultValue={item.descricao} rows={6} className={campo} />
      </label>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancelar} className="min-h-9 rounded-md border border-border px-3 text-xs font-semibold hover:bg-accent">
          Cancelar
        </button>
        <button type="submit" className="min-h-9 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90">
          Salvar
        </button>
      </div>
    </form>
  )
}
