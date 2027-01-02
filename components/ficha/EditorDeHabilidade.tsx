'use client'

/** Edição de uma habilidade no cartão. Muda só a cópia desta ficha; o acervo fica como está. */

import { useState, type FormEvent } from 'react'
import { custosNoTexto } from '@/lib/esforco'
import { comQuebras } from '@/lib/utils'

const CUSTO_MAXIMO = 99
const ELEMENTOS = ['Conhecimento', 'Energia', 'Morte', 'Sangue', 'Medo']
const campo = 'min-h-9 w-full rounded border border-border bg-background px-2 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring'

export interface HabilidadeEditada {
  nome: string
  descricao: string
  elemento: string
  /** Ausente = usa o custo lido do texto. */
  custo?: number
}

interface Props {
  habilidade: HabilidadeEditada
  paranormal: boolean
  moeda: 'PE' | 'PD'
  onSalvar: (h: HabilidadeEditada) => void
  onCancelar: () => void
}

export default function EditorDeHabilidade({ habilidade, paranormal, moeda, onSalvar, onCancelar }: Props) {
  const [descricao, setDescricao] = useState(() => comQuebras(habilidade.descricao))
  const citados = custosNoTexto(descricao)

  function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const texto = (nome: string) => form.get(nome)?.toString().trim() ?? ''
    const nome = texto('nome')
    if (!nome) return
    onSalvar({
      nome,
      descricao: descricao.trim(),
      elemento: paranormal ? texto('elemento') : '',
      custo: texto('custo') === '' ? undefined : Number(texto('custo')),
    })
  }

  return (
    <form onSubmit={salvar} className="grid gap-2 border-t border-border p-3 text-xs font-semibold text-foreground">
      <label className="grid gap-1">
        Nome
        <input name="nome" defaultValue={habilidade.nome} required autoFocus maxLength={100} className={campo} />
      </label>
      <div className="grid grid-cols-2 items-start gap-2">
        <label className="grid gap-1">
          Custo em {moeda}
          <input
            name="custo"
            type="number"
            inputMode="numeric"
            min={0}
            max={CUSTO_MAXIMO}
            step={1}
            defaultValue={habilidade.custo ?? ''}
            placeholder={citados.length > 0 ? `${citados[0]} (do texto)` : 'Sem custo'}
            aria-describedby="ajuda-do-custo"
            className={campo}
          />
        </label>
        {paranormal && (
          <label className="grid gap-1">
            Elemento
            <select name="elemento" defaultValue={habilidade.elemento} className={campo}>
              <option value="">Sem elemento</option>
              {habilidade.elemento && !ELEMENTOS.includes(habilidade.elemento) && <option value={habilidade.elemento}>{habilidade.elemento}</option>}
              {ELEMENTOS.map((el) => (
                <option key={el} value={el}>
                  {el}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <p id="ajuda-do-custo" className="font-normal text-muted-foreground">
        {citados.length > 1 && `O texto cita ${citados.join(', ')} ${moeda}. `}
        Vazio usa o custo do texto. Zero esconde o botão Usar.
      </p>
      <label className="grid gap-1">
        Descrição
        <textarea value={descricao} onChange={(e) => setDescricao(e.target.value)} rows={6} maxLength={5000} className={campo} />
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
