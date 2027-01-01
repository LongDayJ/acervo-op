'use client'

/** Edição de um ataque no cartão. Nada muda na ficha até salvar. */

import { useId, useState, type FormEvent } from 'react'
import { ataqueADistancia, periciaDoAtaque } from '@/lib/ataque'
import { TIPO_DANO } from '@/lib/arma-rotulos'
import { AJUDA_DA_FORMULA, formulaValida } from '@/lib/dice'
import { ATRIBUTO_NOME, PERICIAS, type Atributo } from '@/lib/ficha-rules'
import type { ArmaFichaItem } from '@/lib/types'

const ATRIBUTOS: Atributo[] = ['for', 'agi', 'int', 'vig', 'pre']
const campo = 'min-h-9 w-full min-w-0 rounded border border-border bg-background px-2 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring'

export type DadosDoAtaque = Pick<ArmaFichaItem, 'nome' | 'apelido' | 'dano' | 'critico' | 'alcance' | 'tipo' | 'pericia' | 'bonusAtaque' | 'atributoDano'>

interface Props {
  ataque: ArmaFichaItem
  /** Nome mostrado quando o ataque não tem apelido próprio. */
  nomePadrao: string
  /** Arma do livro mantém o nome original; o que o jogador escreve vira apelido. */
  doLivro: boolean
  /** Armas do inventário que dá para usar, pelo índice do item. */
  armas: ReadonlyArray<{ indice: number; rotulo: string }>
  /** −1 = nenhuma. */
  armaAtual: number
  /** Munição máxima; nula com a regra de munição desligada. */
  capacidade: number | null
  onSalvar: (dados: DadosDoAtaque, arma: number, capacidade: number | null) => void
  onCancelar: () => void
}

const limitar = (valor: string, min: number, max: number) => Math.max(min, Math.min(max, Math.trunc(Number(valor)) || 0))

export default function EditorDeAtaque({ ataque, nomePadrao, doLivro, armas, armaAtual, capacidade, onSalvar, onCancelar }: Props) {
  const idDoErro = useId()
  const [r, setR] = useState({
    nome: doLivro ? (ataque.apelido ?? nomePadrao) : ataque.nome,
    dano: ataque.dano,
    critico: ataque.critico,
    alcance: ataque.alcance,
    tipo: ataque.tipo,
    pericia: ataque.pericia ?? '',
    bonus: String(ataque.bonusAtaque ?? 0),
    atributoDano: ataque.atributoDano ?? '',
    arma: String(armaAtual),
    capacidade: String(capacidade ?? 0),
  })
  const mudar = (chave: keyof typeof r) => (e: { target: { value: string } }) => setR({ ...r, [chave]: e.target.value })

  // O alcance e a perícia do rascunho decidem se o ataque usa munição.
  const rascunho: ArmaFichaItem = { ...ataque, alcance: r.alcance, pericia: r.pericia || undefined }
  const comMunicao = capacidade !== null && ataqueADistancia(rascunho)

  const danoInvalido = r.dano.trim() !== '' && !formulaValida(r.dano)

  function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const nome = r.nome.trim()
    if (!doLivro && !nome) return
    // Dano antigo fora do padrão não impede mudar o resto do ataque.
    if (danoInvalido && r.dano !== ataque.dano) return
    onSalvar(
      {
        nome: doLivro ? ataque.nome : nome,
        apelido: doLivro && nome && nome !== nomePadrao ? nome : undefined,
        dano: r.dano.trim(),
        critico: r.critico.trim(),
        alcance: r.alcance.trim(),
        tipo: r.tipo,
        pericia: r.pericia || undefined,
        bonusAtaque: limitar(r.bonus, -99, 99) || undefined,
        atributoDano: (r.atributoDano || undefined) as Atributo | undefined,
      },
      Number(r.arma),
      comMunicao ? limitar(r.capacidade, 0, 999) : null,
    )
  }

  return (
    <form onSubmit={salvar} className="grid grid-cols-2 gap-2 border-t border-border p-3 text-xs font-semibold text-foreground">
      <label className="col-span-2 grid gap-1">
        Nome
        <input value={r.nome} onChange={mudar('nome')} placeholder={nomePadrao} required={!doLivro} maxLength={100} autoFocus aria-describedby={doLivro ? 'ajuda-do-ataque' : undefined} className={campo} />
        {doLivro && (
          <span id="ajuda-do-ataque" className="font-normal text-muted-foreground">
            Ícone, munição e rajada continuam os de {ataque.nome}. Vazio volta a {nomePadrao}.
          </span>
        )}
      </label>
      <label className="col-span-2 grid gap-1">
        Arma do inventário
        <select value={r.arma} onChange={mudar('arma')} className={campo}>
          <option value="-1">Nenhuma</option>
          {armas.map((a) => (
            <option key={a.indice} value={a.indice}>
              {a.rotulo}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1">
        Dano
        <input value={r.dano} onChange={mudar('dano')} placeholder="1d6" required aria-invalid={danoInvalido} aria-describedby={danoInvalido ? idDoErro : undefined} className={campo} />
        {danoInvalido && (
          <span id={idDoErro} role="alert" className="font-medium text-amber-700 dark:text-amber-400">
            Fórmula inválida. {AJUDA_DA_FORMULA}
          </span>
        )}
      </label>
      <label className="grid gap-1">
        Atributo somado ao dano
        <select value={r.atributoDano} onChange={mudar('atributoDano')} className={campo}>
          <option value="">Nenhum</option>
          {ATRIBUTOS.map((k) => (
            <option key={k} value={k}>
              {ATRIBUTO_NOME[k]}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1">
        Crítico
        <input value={r.critico} onChange={mudar('critico')} placeholder="19/x2" className={campo} />
      </label>
      <label className="grid gap-1">
        Tipo de dano
        <select value={r.tipo} onChange={mudar('tipo')} className={campo}>
          <option value="">Nenhum</option>
          {ataque.tipo && !(ataque.tipo in TIPO_DANO) && <option value={ataque.tipo}>{ataque.tipo}</option>}
          {Object.entries(TIPO_DANO).map(([valor, rotulo]) => (
            <option key={valor} value={valor}>
              {rotulo}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1">
        Perícia
        <select value={r.pericia} onChange={mudar('pericia')} className={campo}>
          <option value="">Automática ({periciaDoAtaque({ ...rascunho, pericia: undefined })})</option>
          {PERICIAS.map((p) => (
            <option key={p.nome} value={p.nome}>
              {p.nome}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1">
        Bônus de ataque
        <input type="number" min={-99} max={99} step={1} value={r.bonus} onChange={mudar('bonus')} className={campo} />
      </label>
      <label className={`grid gap-1 ${comMunicao ? '' : 'col-span-2'}`}>
        Alcance
        <input value={r.alcance} onChange={mudar('alcance')} placeholder="Vazio = corpo a corpo" className={campo} />
      </label>
      {comMunicao && (
        <label className="grid gap-1">
          Munição máxima
          <input type="number" min={0} max={999} step={1} value={r.capacidade} onChange={mudar('capacidade')} className={campo} />
        </label>
      )}
      <div className="col-span-2 flex justify-end gap-2">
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
