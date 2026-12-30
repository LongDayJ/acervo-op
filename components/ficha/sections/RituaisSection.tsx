'use client'

import { useConfirmacao } from '@/components/ConfirmDialog'
import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { useFicha } from '../FichaContext'
import type { RituaisData, RitualFichaItem } from '@/lib/types'
import SeletorCatalogo from '../SeletorCatalogo'
import { catalogoRituais, type ItemCatalogo } from '@/actions/catalogo'
import CartaoRitual, { type RitualEditado } from '../CartaoRitual'
import { lerRitual } from '@/lib/ritual-da-ficha'

type Circulo = 'c1' | 'c2' | 'c3' | 'c4'
const CIRCULOS: { key: Circulo; label: string }[] = [
  { key: 'c1', label: '1º círculo' },
  { key: 'c2', label: '2º círculo' },
  { key: 'c3', label: '3º círculo' },
  { key: 'c4', label: '4º círculo' },
]

const campo =
  'min-h-9 rounded border border-border bg-background px-2 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring'

type Acervo = NonNullable<ItemCatalogo['acervo']>

/** Variante do elemento escolhido na ficha; sem ela, a padrão ou a primeira cadastrada. */
function varianteDaFicha(variantes: string[], elementos: string[]): string | null {
  if (variantes.length === 0) return null
  return elementos.find((e) => variantes.includes(e)) ?? (variantes.includes('') ? '' : variantes[0])
}

export default function RituaisSection() {
  const { pedir, dialogo } = useConfirmacao()
  const { ficha, update } = useFicha()
  const [catalogo, setCatalogo] = useState(false)
  const [manual, setManual] = useState(false)

  const total = CIRCULOS.reduce((n, c) => n + ficha.rituais[c.key].length, 0)

  // A ficha guarda só nome e texto: símbolo e modificações vêm do acervo, pelo nome do ritual.
  const [acervo, setAcervo] = useState<ReadonlyMap<string, Acervo>>(new Map())
  const temRitual = total > 0

  useEffect(() => {
    if (!temRitual) return
    let ativo = true
    void catalogoRituais().then((r) => {
      if (!ativo || !r.ok) return
      setAcervo(new Map(r.data.flatMap((i) => (i.acervo ? [[i.nome.toLowerCase(), i.acervo] as const] : []))))
    })
    return () => {
      ativo = false
    }
  }, [temRitual])

  function addRitual(circulo: Circulo, nome: string, descricao: string) {
    update({ rituais: { ...ficha.rituais, [circulo]: [...ficha.rituais[circulo], { nome, descricao }] } as RituaisData })
  }

  function removeRitual(circulo: Circulo, i: number) {
    update({ rituais: { ...ficha.rituais, [circulo]: ficha.rituais[circulo].filter((_, idx) => idx !== i) } as RituaisData })
  }

  /** Edição feita no cartão; se o círculo mudou, o ritual muda de lista. */
  function salvarRitual(origem: Circulo, i: number, { circulo, ...ritual }: RitualEditado) {
    const destino = `c${circulo}` as Circulo
    const lista = ficha.rituais[origem]
    const rituais =
      destino === origem
        ? { ...ficha.rituais, [origem]: lista.map((r, idx) => (idx === i ? ritual : r)) }
        : { ...ficha.rituais, [origem]: lista.filter((_, idx) => idx !== i), [destino]: [...ficha.rituais[destino], ritual] }
    update({ rituais: rituais as RituaisData })
  }

  function criarRitual(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const nome = fd.get('nome')?.toString().trim()
    if (!nome) return
    addRitual(fd.get('circulo') as Circulo, nome, fd.get('descricao')?.toString().trim() ?? '')
    setManual(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={() => setManual((v) => !v)}
          aria-expanded={manual}
          className="min-h-8 rounded-full px-3 text-xs font-semibold text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          Criar ritual
        </button>
        <button
          type="button"
          onClick={() => setCatalogo(true)}
          className="flex min-h-8 items-center gap-1 rounded-full bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Catálogo
        </button>
      </div>

      {manual && (
        <form onSubmit={criarRitual} className="grid gap-2 rounded border border-dashed border-border p-3">
          <input name="nome" placeholder="Nome do ritual" aria-label="Nome do ritual" required autoFocus className={campo} />
          <select name="circulo" aria-label="Círculo" className={campo}>
            {CIRCULOS.map((c) => (
              <option key={c.key} value={c.key}>{c.label}</option>
            ))}
          </select>
          <textarea name="descricao" placeholder="Descrição (opcional)" aria-label="Descrição" rows={3} className={campo} />
          <button type="submit" className="min-h-9 rounded bg-muted text-xs font-semibold text-foreground hover:bg-accent">
            Adicionar ritual
          </button>
        </form>
      )}

      {total === 0 && (
        <p className="rounded-lg border border-dashed border-border py-6 text-center text-sm text-muted-foreground">Nenhum ritual aprendido.</p>
      )}

      {CIRCULOS.filter((c) => ficha.rituais[c.key].length > 0).map(({ key, label }) => (
        <section key={key} aria-label={label}>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {label} <span className="tabular-nums">({ficha.rituais[key].length})</span>
          </h2>
          <ul className="space-y-2">
            {ficha.rituais[key].map((r, i) => {
              const doAcervo = acervo.get(r.nome.trim().toLowerCase())
              const variante = doAcervo ? varianteDaFicha(doAcervo.variantes, lerRitual(r.descricao ?? '').elementos) : null
              return (
                // O nome entra na chave para o "aberto" não passar ao vizinho quando um é removido.
                <CartaoRitual
                  key={`${i}-${r.nome}`}
                  ritual={r}
                  circulo={Number(key.slice(1))}
                  simbolo={doAcervo && variante !== null ? { slug: doAcervo.slug, variante } : null}
                  modificacoes={doAcervo?.modificacoes ?? []}
                  onSalvar={(editado) => salvarRitual(key, i, editado)}
                  onRemover={() => pedir({ titulo: `Remover o ritual ${r.nome}?`, confirmar: 'Remover', perigo: true, aoConfirmar: () => removeRitual(key, i) })}
                />
              )
            })}
          </ul>
        </section>
      ))}

      {catalogo && (
        <SeletorCatalogo
          titulo="Catálogo de rituais"
          carregar={catalogoRituais}
          filtro={() => true}
          grupo={(i) => i.rotulo}
          jaTem={(i) => ficha.rituais[`c${i.circulo}` as Circulo].some((r) => r.nome === i.nome)}
          // Só conta entrada de um elemento: as antigas, com todos juntos, não bloqueiam nenhum.
          elementosNaFicha={(i) =>
            ficha.rituais[`c${i.circulo}` as Circulo]
              .filter((r) => r.nome === i.nome)
              .map((r) => lerRitual(r.descricao ?? '').elementos)
              .flatMap((e) => (e.length === 1 ? e : []))
          }
          onEscolher={(i) => addRitual(`c${i.circulo}` as Circulo, i.nome, i.descricao)}
          onRemover={(i, elemento) => {
            const circulo = `c${i.circulo}` as Circulo
            const restantes = ficha.rituais[circulo].filter((r) => {
              if (r.nome !== i.nome) return true
              if (!elemento) return false
              const doRitual = lerRitual(r.descricao ?? '').elementos
              return !(doRitual.length === 1 && doRitual[0] === elemento)
            })
            pedir({ titulo: `Remover o ritual ${i.nome}?`, confirmar: 'Remover', perigo: true, aoConfirmar: () => update({ rituais: { ...ficha.rituais, [circulo]: restantes } as RituaisData }) })
          }}
          onFechar={() => setCatalogo(false)}
        />
      )}
      {dialogo}
    </div>
  )
}
