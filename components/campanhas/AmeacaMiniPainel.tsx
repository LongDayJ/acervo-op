'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { carregarAmeaca } from '@/actions/ameacas'
import { useRoll } from '@/components/ficha/RollContext'
import { badgeCls, cardCls } from '@/components/ui-classes'
import { calcularEfeitos } from '@/lib/condicoes-efeitos'
import { comQueda } from '@/lib/sem-conexao'
import type { Ameaca, AtaqueAmeaca } from '@/lib/types'

/** Não muda durante a sessão: cada ameaça é buscada uma vez. */
const guardadas = new Map<string, Ameaca>()

const TESTE = /^([–−-]?)(\d{1,2})d20([+-]\d{1,4})?/i
const DANO = /(\d{1,2}d\d{1,3}(?:\s*[+-]\s*\d{1,4})?)\s*([^\d]*)/gi

/** "3d20+10" = três d20, fica o maior, soma 10. "–2d20" = dois d20, fica o pior (como atributo 0). */
function lerTeste(texto: string | null): { dados: number; bonus: number } | null {
  const m = texto?.replace(/\s+/g, '').match(TESTE)
  return m ? { dados: m[1] ? 2 - Number(m[2]) : Number(m[2]), bonus: Number(m[3] ?? 0) } : null
}

/** "2d8+8 impacto mais 2d12 Morte" = duas rolagens, cada uma com o seu tipo. */
function lerDano(texto: string): { formula: string; tipo: string }[] {
  return [...texto.matchAll(DANO)].map((m) => ({ formula: m[1].replace(/\s+/g, ''), tipo: m[2].replace(/\b(mais|e)\s*$/i, '').trim() }))
}

const botaoCls =
  'inline-flex min-h-8 items-center gap-1 rounded border border-border px-2 text-xs tabular-nums text-foreground hover:border-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

const tituloCls = 'mb-1 text-[11px] uppercase tracking-wider text-muted-foreground'

/** Números e ações do inimigo da vez, com as rolagens a um toque. Só o mestre vê. */
export default function AmeacaMiniPainel({ slug, nome, condicoes }: { slug: string; nome: string; condicoes: string[] }) {
  const { rolarPericia, rolarFormula } = useRoll()
  const [carregado, setCarregado] = useState<{ slug: string; ameaca: Ameaca | null; erro: string | null } | null>(null)
  const [tentativa, setTentativa] = useState(0)

  useEffect(() => {
    const pronta = guardadas.get(slug)
    if (pronta) return setCarregado({ slug, ameaca: pronta, erro: null })
    let vivo = true
    void comQueda(carregarAmeaca(slug)).then((r) => {
      if (r.ok) guardadas.set(slug, r.data)
      if (vivo) setCarregado(r.ok ? { slug, ameaca: r.data, erro: null } : { slug, ameaca: null, erro: r.error })
    })
    return () => {
      vivo = false
    }
  }, [slug, tentativa])

  if (!carregado || carregado.slug !== slug) return <aside className={`${cardCls} text-sm text-muted-foreground`}>Carregando ameaça…</aside>
  const a = carregado.ameaca
  if (!a) {
    return (
      <aside className={`${cardCls} space-y-2 text-sm`}>
        <p role="alert" className="text-destructive">{carregado.erro}</p>
        <button type="button" className={botaoCls} onClick={() => setTentativa((n) => n + 1)}>Tentar de novo</button>
      </aside>
    )
  }

  const efeitos = calcularEfeitos(condicoes)

  // Função, não componente: criada a cada render, um componente aqui perderia o foco do botão.
  function teste({ rotulo, valor, atributo, pericia, ataque }: { rotulo: string; valor: string | null; atributo: 'agi' | 'for' | 'int' | 'pre' | 'vig'; pericia?: string; ataque?: 'corpo-a-corpo' | 'distancia' }) {
    const lido = lerTeste(valor)
    if (!lido) return <span className="text-xs text-muted-foreground">{rotulo} {valor ?? '—'}</span>
    const pena = efeitos.dados({ atributo, pericia, ataque })
    return (
      <button
        type="button"
        className={botaoCls}
        onClick={() => rolarPericia(`${nome}: ${rotulo}`, lido.dados, lido.bonus, pena.valor)}
        title={pena.valor ? `−${pena.valor}d20 por ${pena.causa}` : `Rolar ${rotulo}`}
      >
        {rotulo} <b>{valor}</b>
        {pena.valor > 0 && <span className="text-amber-700 dark:text-amber-400">−{pena.valor}d20</span>}
      </button>
    )
  }

  const testeDoAtaque = (t: AtaqueAmeaca) => {
    const longe = /dist/i.test(t.tipo)
    return teste({ rotulo: 'Ataque', valor: t.teste, atributo: longe ? 'agi' : 'for', pericia: longe ? 'Pontaria' : 'Luta', ataque: longe ? 'distancia' : 'corpo-a-corpo' })
  }

  return (
    <aside className={`${cardCls} space-y-3`} aria-label={`Resumo de ${nome}`}>
      <div className="flex items-start gap-2">
        <div className="min-w-0">
          <p className="break-words font-semibold text-foreground">{nome}</p>
          <p className="text-xs text-muted-foreground">{[a.nome === nome ? null : a.nome, a.elemento, a.vd !== null ? `VD ${a.vd}` : null, a.deslocamento].filter(Boolean).join(' · ')}</p>
        </div>
        {a.defesa !== null && (
          <span className={`${badgeCls} ml-auto shrink-0`} title={efeitos.defesa.valor ? `−${efeitos.defesa.valor} por ${efeitos.defesa.causa}` : 'Defesa'}>
            DEF {a.defesa - efeitos.defesa.valor}
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {teste({ rotulo: 'Fort', valor: a.salvaguardas.fortitude, atributo: 'vig', pericia: 'Fortitude' })}
        {teste({ rotulo: 'Refl', valor: a.salvaguardas.reflexos, atributo: 'agi', pericia: 'Reflexos' })}
        {teste({ rotulo: 'Von', valor: a.salvaguardas.vontade, atributo: 'pre', pericia: 'Vontade' })}
      </div>

      {(a.imunidades || a.resistencias || a.vulnerabilidades) && (
        <dl className="space-y-0.5 text-xs text-foreground">
          {a.imunidades && <div><dt className="inline text-muted-foreground">Imune: </dt><dd className="inline">{a.imunidades}</dd></div>}
          {a.resistencias && <div><dt className="inline text-muted-foreground">Resiste: </dt><dd className="inline">{a.resistencias}</dd></div>}
          {a.vulnerabilidades && <div><dt className="inline text-muted-foreground">Vulnerável: </dt><dd className="inline">{a.vulnerabilidades}</dd></div>}
        </dl>
      )}

      {a.acoes.length > 0 && (
        <div>
          <p className={tituloCls}>Ações</p>
          <ul className="space-y-2.5">
            {a.acoes.map((ac, i) => (
              <li key={`${ac.nome}-${i}`} className="text-sm">
                <p className="font-medium text-foreground">
                  {ac.nome} <span className="text-xs font-normal text-muted-foreground">{ac.custo}</span>
                </p>
                {ac.ataques.map((t, j) => (
                  <div key={`${t.nome}-${j}`} className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-muted-foreground">
                      {t.nome} {t.detalhe}{t.critico && ` · crítico ${t.critico}`}
                    </span>
                    {testeDoAtaque(t)}
                    {lerDano(t.dano).map((d, k) => (
                      <button key={k} type="button" className={botaoCls} onClick={() => rolarFormula(d.formula, `Dano: ${t.nome}${d.tipo ? ` (${d.tipo})` : ''}`)}>
                        <b>{d.formula}</b> {d.tipo}
                      </button>
                    ))}
                  </div>
                ))}
                {ac.texto && <p className="mt-1 whitespace-pre-line text-xs text-muted-foreground">{ac.texto}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {a.habilidades.length > 0 && (
        <div className="space-y-1">
          <p className={tituloCls}>Habilidades</p>
          {a.habilidades.map((h, i) => (
            <details key={`${h.nome}-${i}`} className="rounded border border-border px-2">
              <summary className="min-h-8 cursor-pointer py-1.5 text-sm font-medium text-foreground">{h.nome}</summary>
              <p className="pb-2 whitespace-pre-line text-xs text-muted-foreground">{h.texto}</p>
            </details>
          ))}
        </div>
      )}

      {a.pericias.length > 0 && <p className="text-xs text-muted-foreground">{a.pericias.map((p) => `${p.nome} ${p.valor}`).join(' · ')}</p>}

      <Link href={`/ameacas?ameaca=${encodeURIComponent(slug)}`} target="_blank" className="inline-flex min-h-8 items-center text-xs text-primary hover:underline">
        Abrir ficha completa ↗
      </Link>
    </aside>
  )
}
