'use client'

import { useState } from 'react'
import { atributoDaPericia, calcularCarga, capacidadeSugerida, bonusDaPericia, valorAtributo } from '@/lib/ficha-rules'
import { formulaValida } from '@/lib/dice'
import type { ArmaFichaItem, EquipItem } from '@/lib/types'
import IconeD20 from '../IconeD20'
import { useFicha } from '../FichaContext'
import { useRoll } from '../RollContext'
import { useModoJogo } from '../JogoContext'
import type { ArmaCatalogo } from '@/lib/types'

const painel = 'rounded border border-border bg-background/50 p-4'
const campo =
  'rounded border border-border bg-background px-2 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring'
const adicionar = 'rounded border border-dashed border-border p-3'

/** Corpo a corpo usa Luta; alcance em metros/curto/médio/longo/extremo usa Pontaria. */
function pericaDeAtaque(alcance: string): 'Luta' | 'Pontaria' {
  return /curto|m[eé]dio|longo|extremo|\d+\s*m\b/i.test(alcance) ? 'Pontaria' : 'Luta'
}

// ——— Ataques (aba Combate) ———

export function ArmasSection({ catalogo = [] }: { catalogo?: ArmaCatalogo[] }) {
  const { ficha, update } = useFicha()
  const { jogo } = useModoJogo()
  const [rascunho, setRascunho] = useState({ nome: '', dano: '', critico: '', alcance: '', tipo: '', espacos: '1' })
  const { rolarPericia, rolarFormula: rolarLivre } = useRoll()
  const [filtro, setFiltro] = useState('')
  const [aberta, setAberta] = useState<number | null>(null)
  const [novo, setNovo] = useState(false)

  function addArma(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const arma: ArmaFichaItem = {
      nome: rascunho.nome.trim(),
      dano: rascunho.dano.trim(),
      critico: rascunho.critico.trim(),
      alcance: rascunho.alcance.trim(),
      tipo: rascunho.tipo.trim(),
      espacos: Number(rascunho.espacos) || 0,
    }
    if (!arma.nome) return
    const capacidade = capacidadeSugerida(arma.nome)
    if (capacidade !== null) arma.capacidade = capacidade
    update({ armas: [...ficha.armas, arma] })
    setRascunho({ nome: '', dano: '', critico: '', alcance: '', tipo: '', espacos: '1' })
    setNovo(false)
  }

  /** Ao escolher uma arma do catálogo (datalist), preenche os demais campos. */
  function mudarNome(valor: string) {
    const achada = catalogo.find((c) => c.nome.toLowerCase() === valor.trim().toLowerCase())
    setRascunho(achada ? { nome: achada.nome, dano: achada.dano, critico: achada.critico, alcance: achada.alcance, tipo: achada.tipo, espacos: String(achada.espacos) } : { ...rascunho, nome: valor })
  }

  function removeArma(i: number) {
    update({ armas: ficha.armas.filter((_, idx) => idx !== i) })
    setAberta(null)
  }

  /** Contagem de munição só vale com a regra ligada e uma capacidade definida na arma. */
  const usaMunicao = (a: ArmaFichaItem) => ficha.regraMunicao && (a.capacidade ?? 0) > 0
  const municaoAtual = (a: ArmaFichaItem) => Math.max(0, a.municao ?? a.capacidade ?? 0)

  function editarArma(i: number, patch: Partial<ArmaFichaItem>) {
    update({ armas: ficha.armas.map((x, idx) => (idx === i ? { ...x, ...patch } : x)) })
  }

  function atacar(a: ArmaFichaItem, i: number) {
    if (usaMunicao(a)) {
      if (municaoAtual(a) <= 0) return
      editarArma(i, { municao: municaoAtual(a) - 1 })
    }
    const nome = pericaDeAtaque(a.alcance)
    // Usa o atributo da perícia nesta ficha, que o jogador pode ter trocado no lápis de edição.
    rolarPericia(`Ataque: ${a.nome} (${nome})`, valorAtributo(ficha, atributoDaPericia(ficha, nome)), bonusDaPericia(ficha.pericias[nome]))
  }

  const termo = filtro.trim().toLowerCase()
  // Mantém o índice original para editar e remover a arma certa mesmo com o filtro ligado.
  const visiveis = ficha.armas
    .map((a, i) => ({ a, i }))
    .filter(({ a }) => !termo || `${a.nome} ${a.tipo} ${a.alcance}`.toLowerCase().includes(termo))

  return (
    <section className="space-y-3" aria-label="Ataques">
      <input
        value={filtro}
        onChange={(e) => setFiltro(e.target.value)}
        placeholder="Filtrar ataques"
        aria-label="Filtrar ataques"
        className="w-full border-0 border-b border-muted-foreground/60 bg-transparent px-0 py-1.5 text-base text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
      />

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setNovo((v) => !v)}
          aria-expanded={novo}
          hidden={jogo}
          className="border border-muted-foreground/60 px-4 py-2 text-sm font-semibold text-foreground hover:bg-accent"
        >
          Novo Ataque
        </button>
      </div>

      {novo && (
        <form onSubmit={addArma} className={`${adicionar} grid grid-cols-3 gap-2 sm:grid-cols-7`}>
          <input
            name="nome"
            list="catalogo-armas"
            value={rascunho.nome}
            onChange={(e) => mudarNome(e.target.value)}
            placeholder="Nome (busque no catálogo)"
            autoComplete="off"
            className={`${campo} col-span-3 sm:col-span-2`}
          />
          <datalist id="catalogo-armas">
            {catalogo.map((c) => (
              <option key={c.nome} value={c.nome} />
            ))}
          </datalist>
          {(['dano', 'critico', 'alcance', 'tipo'] as const).map((k) => (
            <input
              key={k}
              name={k}
              value={rascunho[k]}
              onChange={(e) => setRascunho({ ...rascunho, [k]: e.target.value })}
              placeholder={{ dano: 'Dano (1d6)', critico: 'Crítico', alcance: 'Alcance', tipo: 'Tipo' }[k]}
              className={campo}
            />
          ))}
          <input
            name="espacos"
            type="number"
            value={rascunho.espacos}
            onChange={(e) => setRascunho({ ...rascunho, espacos: e.target.value })}
            placeholder="Esp"
            className={campo}
          />
          <button type="submit" className="col-span-3 bg-muted px-3 py-2 text-xs hover:bg-accent sm:col-span-7">
            Adicionar
          </button>
        </form>
      )}

      {ficha.armas.length === 0 && !novo && <p className="text-sm text-muted-foreground">Nenhum ataque cadastrado.</p>}
      {ficha.armas.length > 0 && visiveis.length === 0 && <p className="text-sm text-muted-foreground">Nenhum ataque corresponde ao filtro.</p>}

      <ul className="space-y-2">
        {visiveis.map(({ a, i }) => {
          const expandida = aberta === i
          return (
            <li key={i} className="rounded border border-border bg-muted/60">
              <div className="flex items-center gap-2 px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => setAberta(expandida ? null : i)}
                  aria-expanded={expandida}
                  aria-label={`${expandida ? 'Recolher' : 'Expandir'} ${a.nome}`}
                  className="shrink-0 text-primary hover:text-primary"
                >
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`transition-transform ${expandida ? 'rotate-180' : ''}`} aria-hidden="true">
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-bold text-foreground">{a.nome}</p>
                  <p className="text-sm">
                    <span className="text-primary">Dano:</span> <span className="text-foreground">{a.dano || '—'}</span>
                    <span className="ml-3 text-primary">Crítico:</span> <span className="text-foreground">{a.critico || '—'}</span>
                    {usaMunicao(a) && (
                      <span className={`ml-3 ${municaoAtual(a) <= 0 ? 'font-semibold' : ''}`}>
                        <span className="text-primary">Munição:</span> <span className={municaoAtual(a) <= 0 ? 'text-red-400' : 'text-foreground'}>{municaoAtual(a)}/{a.capacidade}</span>
                      </span>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => atacar(a, i)}
                  disabled={usaMunicao(a) && municaoAtual(a) <= 0}
                  title={usaMunicao(a) && municaoAtual(a) <= 0 ? 'Sem munição: recarregue (ação de movimento)' : `Rolar ataque (${pericaDeAtaque(a.alcance)})`}
                  aria-label={`Atacar com ${a.nome}`}
                  className="shrink-0 rounded p-2 text-foreground hover:bg-accent disabled:opacity-40"
                >
                  <IconeD20 size={22} />
                </button>
                <button
                  type="button"
                  disabled={!formulaValida(a.dano)}
                  onClick={() => rolarLivre(a.dano)}
                  title={a.dano ? `Rolar o dano (${a.dano})` : 'Informe o dano no formato 1d6'}
                  aria-label={`Rolar dano de ${a.nome}`}
                  className="shrink-0 rounded border border-border px-2 py-1.5 text-xs font-semibold text-foreground hover:bg-accent disabled:opacity-40"
                >
                  Dano
                </button>
              </div>

              {expandida && (
                <div className="space-y-2 border-t border-border px-3 py-3 text-sm">
                  <p className="text-muted-foreground">
                    {[a.alcance, a.tipo].filter(Boolean).join(' · ') || 'Sem alcance ou tipo'}
                    {a.espacos ? ` · ${a.espacos} esp.` : ''}
                  </p>
                  {ficha.regraMunicao && (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <label className="flex items-center gap-1.5 text-muted-foreground">
                        Capacidade
                        <input
                          type="number"
                          min={0}
                          max={999}
                          value={a.capacidade ?? 0}
                          readOnly={jogo}
                          onChange={(e) => {
                            const cap = Math.max(0, Math.min(999, Math.trunc(Number(e.target.value)) || 0))
                            editarArma(i, cap > 0 ? { capacidade: cap, municao: Math.min(a.municao ?? cap, cap) } : { capacidade: undefined, municao: undefined })
                          }}
                          aria-label={`Capacidade de munição de ${a.nome}`}
                          className={`${campo} w-16`}
                        />
                      </label>
                      {usaMunicao(a) && (
                        <button
                          type="button"
                          onClick={() => editarArma(i, { municao: a.capacidade })}
                          disabled={municaoAtual(a) >= (a.capacidade ?? 0)}
                          className="border border-muted-foreground/60 px-3 py-1 hover:bg-accent disabled:opacity-40"
                          title="Recarregar é uma ação de movimento"
                        >
                          Recarregar
                        </button>
                      )}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => atacar(a, i)}
                      disabled={usaMunicao(a) && municaoAtual(a) <= 0}
                      className="border border-muted-foreground/60 px-3 py-1 text-xs hover:bg-accent disabled:opacity-40"
                    >
                      Atacar ({pericaDeAtaque(a.alcance)})
                    </button>
                    <button
                      type="button"
                      disabled={!formulaValida(a.dano)}
                      onClick={() => rolarLivre(a.dano)}
                      title={a.dano ? 'Rolar o dano' : 'Informe o dano no formato 1d6'}
                      className="border border-muted-foreground/60 px-3 py-1 text-xs hover:bg-accent disabled:opacity-40"
                    >
                      Dano
                    </button>
                    {!jogo && <button type="button" onClick={() => removeArma(i)} className="ml-auto border border-red-900 px-3 py-1 text-xs text-red-400 hover:bg-red-950">
                      Remover
                    </button>}
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

// ——— Inventário e carga ———

const COR_CARGA = {
  normal: 'bg-emerald-700',
  sobrecarregado: 'bg-amber-600',
  excedido: 'bg-red-700',
} as const

export function ItensSection() {
  const { ficha, update } = useFicha()
  const carga = calcularCarga(ficha)
  const pct = Math.min(100, (carga.usados / carga.maximo) * 100)

  function addItem(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const item: EquipItem = {
      nome: fd.get('nome')?.toString() ?? '',
      descricao: fd.get('descricao')?.toString() ?? '',
      espacos: Number(fd.get('espacos') ?? 1) || 0,
    }
    if (!item.nome) return
    update({ itens: [...ficha.itens, item] })
    e.currentTarget.reset()
  }

  function removeItem(i: number) {
    update({ itens: ficha.itens.filter((_, idx) => idx !== i) })
  }

  return (
    <div className="space-y-4">
      <section className={painel} aria-label="Carga">
        <div className="mb-1 flex items-baseline justify-between text-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Carga</span>
          <span className="font-semibold">
            {carga.usados} / {carga.limite} espaços
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded bg-muted">
          <div className={`h-full transition-[width] ${COR_CARGA[carga.situacao]}`} style={{ width: `${pct}%` }} />
        </div>
        {carga.situacao === 'sobrecarregado' && (
          <p role="status" className="mt-2 text-xs text-amber-400">
            Sobrecarregado: −5 em Defesa e nas perícias com penalidade de carga, e −3 m de deslocamento.
          </p>
        )}
        {carga.situacao === 'excedido' && (
          <p role="status" className="mt-2 text-xs text-red-400">
            Acima do máximo ({carga.maximo} espaços): o personagem não consegue carregar tudo isso.
          </p>
        )}
        <p className="mt-1 text-[11px] text-muted-foreground">Conta armas e itens. Limite: 5 espaços por ponto de Força (2 com Força 0).</p>
      </section>

      <section className={painel} aria-label="Itens">
        {ficha.itens.length === 0 && <p className="text-sm text-muted-foreground">Nenhum item.</p>}
        <ul className="space-y-1">
          {ficha.itens.map((item, i) => (
            <li key={i} className="flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0 truncate">
                {item.nome}
                {item.descricao && <span className="ml-2 text-xs text-muted-foreground">{item.descricao}</span>}
              </span>
              <span className="flex shrink-0 items-center gap-3">
                <span className="text-xs text-muted-foreground">{item.espacos} esp</span>
                <button type="button" onClick={() => removeItem(i)} className="text-xs text-muted-foreground hover:text-red-400" aria-label={`Remover ${item.nome}`}>
                  ✕
                </button>
              </span>
            </li>
          ))}
        </ul>

        <form onSubmit={addItem} className={`${adicionar} mt-3 flex flex-wrap gap-2`}>
          <input name="nome" placeholder="Item" required className={`${campo} min-w-0 flex-[2_1_8rem]`} />
          <input name="descricao" placeholder="Descrição" className={`${campo} min-w-0 flex-[3_1_8rem]`} />
          <input name="espacos" type="number" placeholder="Esp" defaultValue={1} aria-label="Espaços" className={`${campo} w-14`} />
          <button type="submit" aria-label="Adicionar item" className="min-h-8 rounded bg-muted px-3 py-1 text-xs hover:bg-accent">+</button>
        </form>
      </section>
    </div>
  )
}
