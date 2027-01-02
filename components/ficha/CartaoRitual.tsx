'use client'

/** Cartão de ritual da ficha: fundo do elemento, símbolo, conjuração, modificações e edição. */

import { useState, type FormEvent } from 'react'
import { ChevronDown, Pencil, Sparkles, Trash2 } from 'lucide-react'
import { Etiqueta } from '@/components/catalogo/catalogo-base'
import { CAMPOS, DescricaoSobreFundo, ModificacoesSobreFundo, RitualSymbol, ROMANOS } from '@/components/ritual-detail'
import type { Ritual, RitualFichaItem } from '@/lib/types'
import { lerRitual, montarDescricaoDoRitual, type DadoDoRitual } from '@/lib/ritual-da-ficha'
import ConjurarRitual from './ConjurarRitual'
import { useFicha } from './FichaContext'
import { FundoDoElemento, texturaDoElemento } from './texturas-de-ritual'

const ICONE_DO_CAMPO = new Map(CAMPOS.map((c) => [c.rotulo, c.Icone] as const))
const CAMPOS_EDITAVEIS = ['Execução', 'Alcance', 'Área', 'Alvo', 'Efeito', 'Duração', 'Resistência']
const ELEMENTOS = ['Conhecimento', 'Energia', 'Morte', 'Sangue', 'Medo']

const campo = 'min-h-9 w-full rounded border border-white/30 bg-black/50 px-2 py-1 text-xs text-white focus:outline-none focus:ring-1 focus:ring-white'
const botao = 'flex min-h-9 max-sm:min-h-11 items-center gap-1.5 rounded-md border border-white/60 px-2.5 text-xs font-semibold hover:bg-white/10'
const botaoDiscreto = 'flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium'

export interface RitualEditado extends RitualFichaItem {
  circulo: number
}

interface Props {
  ritual: RitualFichaItem
  circulo: number
  simbolo: { slug: string; variante: string } | null
  modificacoes: NonNullable<Ritual['modificacoes']>
  onSalvar: (ritual: RitualEditado) => void
  onRemover: () => void
}

export default function CartaoRitual({ ritual, circulo, simbolo, modificacoes, onSalvar, onRemover }: Props) {
  const { podeEditar } = useFicha()
  const [aberto, setAberto] = useState(false)
  const [editando, setEditando] = useState(false)
  const [conjurando, setConjurando] = useState(false)
  const { elementos, dados, descricao } = lerRitual(ritual.descricao ?? '')
  const elemento = elementos[0]

  // Alvo por último: é o texto mais longo. O círculo já aparece ao lado do nome.
  const conjuracao = [...dados].sort((a, b) => Number(a.rotulo === 'Alvo') - Number(b.rotulo === 'Alvo'))

  return (
    <li className="relative isolate overflow-hidden rounded-lg border border-white/20 text-white" style={texturaDoElemento(elemento)}>
      <FundoDoElemento elemento={elemento} />

      <div className="flex items-center gap-3 p-3">
        {simbolo && <RitualSymbol {...simbolo} size={96} className="text-white dark:text-white" />}
        <div className="flex min-h-24 min-w-0 flex-1 flex-col gap-2">
          <button type="button" onClick={() => setAberto((v) => !v)} aria-expanded={aberto} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
            <span className="shrink-0 rounded bg-black/40 px-2 py-0.5 font-serif text-sm font-bold">{ROMANOS[circulo - 1] ?? circulo}</span>
            <span className="min-w-0 flex-1 break-words font-serif text-xl font-bold">{ritual.nome}</span>
            {elementos.length > 0 && <span className="sr-only">{elementos.join(', ')}</span>}
            <ChevronDown aria-hidden="true" className={`h-4 w-4 shrink-0 self-start transition-transform ${aberto ? 'rotate-180' : ''}`} />
          </button>
          {podeEditar && <button
            type="button"
            onClick={() => setConjurando((v) => !v)}
            aria-expanded={conjurando}
            aria-label={`Conjurar ${ritual.nome}`}
            className={`${botao} self-start bg-black/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Conjurar
          </button>}
        </div>
      </div>

      {conjurando && <ConjurarRitual nome={ritual.nome} circulo={circulo} elementos={elementos} modificacoes={modificacoes} />}

      {aberto && editando && (
        <Editor
          ritual={ritual}
          circulo={circulo}
          onCancelar={() => setEditando(false)}
          onSalvar={(r) => {
            setEditando(false)
            onSalvar(r)
          }}
        />
      )}

      {aberto && !editando && (
        <div className="space-y-3 px-3 pb-3 text-[13px] leading-relaxed">
          {conjuracao.length > 0 && (
            <section className="border-t border-white/25 pt-3">
              <Etiqueta>Conjuração</Etiqueta>
              <dl>
                {conjuracao.map((d) => {
                  const Icone = ICONE_DO_CAMPO.get(d.rotulo)
                  return (
                    <div key={d.rotulo} className="flex gap-3 py-[3px]">
                      <dt className="flex h-5 w-28 shrink-0 items-center gap-1.5 text-xs font-bold uppercase tracking-wide">
                        {Icone && <Icone className="h-3.5 w-3.5 shrink-0" aria-hidden />}
                        {d.rotulo}
                      </dt>
                      <dd className="min-w-0 flex-1 break-words font-medium leading-5 first-letter:uppercase">{d.valor}</dd>
                    </div>
                  )
                })}
              </dl>
            </section>
          )}
          {descricao && <DescricaoSobreFundo texto={descricao} />}
          {modificacoes.length > 0 && <ModificacoesSobreFundo modificacoes={modificacoes} />}
          {podeEditar && <div className="flex justify-between gap-2">
            <button type="button" onClick={onRemover} aria-label={`Remover ${ritual.nome}`} className={`${botaoDiscreto} border-white/70 bg-black/40 text-white hover:bg-black/60`}>
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Remover
            </button>
            <button type="button" onClick={() => setEditando(true)} aria-label={`Editar ${ritual.nome}`} className={`${botaoDiscreto} border-transparent bg-white/90 text-black hover:bg-white`}>
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Editar
            </button>
          </div>}
        </div>
      )}
    </li>
  )
}

/** Muda só a cópia desta ficha; o catálogo fica como está. */
function Editor({ ritual, circulo, onSalvar, onCancelar }: { ritual: RitualFichaItem; circulo: number; onSalvar: (r: RitualEditado) => void; onCancelar: () => void }) {
  const lido = lerRitual(ritual.descricao ?? '')
  const elementoAtual = lido.elementos.join(', ')
  // Texto escrito à mão não tem os campos separados: oferece os principais, em branco.
  const campos: DadoDoRitual[] = lido.dados.length > 0 ? lido.dados : CAMPOS_EDITAVEIS.filter((r) => ['Execução', 'Alcance', 'Alvo', 'Duração'].includes(r)).map((rotulo) => ({ rotulo, valor: '' }))

  function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const texto = (nome: string) => form.get(nome)?.toString().trim() ?? ''
    const nome = texto('nome')
    if (!nome) return
    const descricao = montarDescricaoDoRitual({
      elementos: texto('elemento') ? texto('elemento').split(', ') : [],
      dados: campos.map((c) => ({ rotulo: c.rotulo, valor: texto(`dado:${c.rotulo}`) })),
      descricao: texto('descricao'),
    })
    onSalvar({ nome, descricao, circulo: Number(texto('circulo')) })
  }

  return (
    <form onSubmit={salvar} className="grid gap-2 border-t border-white/25 bg-black/40 p-3 text-xs font-semibold">
      <label className="grid gap-1">
        Nome
        <input name="nome" defaultValue={ritual.nome} required autoFocus className={campo} />
        <span className="font-normal text-white/70">Mudar o nome tira o símbolo e as modificações do catálogo.</span>
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="grid gap-1">
          Círculo
          <select name="circulo" defaultValue={circulo} className={campo}>
            {[1, 2, 3, 4].map((c) => (
              <option key={c} value={c}>
                {c}º círculo
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1">
          Elemento
          <select name="elemento" defaultValue={elementoAtual} className={campo}>
            <option value="">Sem elemento</option>
            {!ELEMENTOS.includes(elementoAtual) && elementoAtual && <option value={elementoAtual}>{elementoAtual}</option>}
            {ELEMENTOS.map((el) => (
              <option key={el} value={el}>
                {el}
              </option>
            ))}
          </select>
        </label>
        {campos.map((c) => (
          <label key={c.rotulo} className="grid gap-1">
            {c.rotulo}
            <input name={`dado:${c.rotulo}`} defaultValue={c.valor} className={campo} />
          </label>
        ))}
      </div>
      <label className="grid gap-1">
        Descrição
        <textarea name="descricao" defaultValue={lido.descricao} rows={6} className={campo} />
      </label>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancelar} className={botao}>
          Cancelar
        </button>
        <button type="submit" className="min-h-9 rounded-md bg-white px-3 text-xs font-semibold text-black hover:bg-white/90">
          Salvar
        </button>
      </div>
    </form>
  )
}
