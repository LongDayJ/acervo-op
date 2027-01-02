'use client'

import { combina } from '@/lib/busca'
import { useConfirmacao } from '@/components/ConfirmDialog'
import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { GiSecretBook } from '@/components/desenhos-comuns'
import FiltroDeRituais from '@/components/FiltroDeRituais'
import { useDesfazer } from '../DesfazerContext'
import { useFicha } from '../FichaContext'
import type { RituaisData, RitualFichaItem } from '@/lib/types'
import SeletorCatalogo from '../SeletorCatalogo'
import { limitePePorRodada } from '@/lib/ficha-rules'
import CampoDeAfinidade from '../CampoDeAfinidade'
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

const CIRCULO = 'url(/elementos/circulo.png) center / contain no-repeat'

export default function RituaisSection() {
  const { pedir, dialogo } = useConfirmacao()
  const { ficha, update, podeEditar } = useFicha()
  const { mudar } = useDesfazer()
  const [catalogo, setCatalogo] = useState(false)
  const [manual, setManual] = useState(false)

  const total = CIRCULOS.reduce((n, c) => n + ficha.rituais[c.key].length, 0)

  const [busca, setBusca] = useState('')
  // Livro: 10 + limite de PE + Presença. Poderes que aumentam a DT não entram.
  const dt = 10 + limitePePorRodada(ficha) + ficha.pre

  const [elementos, setElementos] = useState<string[]>([])
  const [circulos, setCirculos] = useState<number[]>([])
  const alternarNa = <T,>(lista: T[], v: T): T[] => (lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v])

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
    mudar(`Removeu ${ficha.rituais[circulo][i].nome}`, { rituais: { ...ficha.rituais, [circulo]: ficha.rituais[circulo].filter((_, idx) => idx !== i) } as RituaisData })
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

  // O índice é o da lista gravada: editar e remover continuam certos com o filtro ligado.
  const todos = CIRCULOS.flatMap(({ key }) =>
    ficha.rituais[key].map((r, i) => ({ key, i, r, elementos: lerRitual(r.descricao ?? '').elementos })),
  )
  const termo = busca.trim()
  const visiveis = todos.filter(
    (v) =>
      (!termo || combina([v.r.nome], termo)) &&
      (elementos.length === 0 || v.elementos.some((e) => elementos.includes(e))) &&
      (circulos.length === 0 || circulos.includes(Number(v.key.slice(1)))),
  )
  type Entrada = (typeof todos)[number]
  function cartao({ key, i, r, elementos: doRitual }: Entrada) {
    const doAcervo = acervo.get(r.nome.trim().toLowerCase())
    const variante = doAcervo ? varianteDaFicha(doAcervo.variantes, doRitual) : null
    return (
      // O nome entra na chave para o "aberto" não passar ao vizinho quando um é removido.
      <CartaoRitual
        key={`${key}-${i}-${r.nome}`}
        ritual={r}
        circulo={Number(key.slice(1))}
        simbolo={doAcervo && variante !== null ? { slug: doAcervo.slug, variante } : null}
        modificacoes={doAcervo?.modificacoes ?? []}
        onSalvar={(editado) => salvarRitual(key, i, editado)}
        onRemover={() => pedir({ titulo: `Remover o ritual ${r.nome}?`, confirmar: 'Remover', perigo: true, aoConfirmar: () => removeRitual(key, i) })}
      />
    )
  }

  // Os botões ficam na linha do primeiro círculo à vista; sem nenhum, numa linha própria.
  const primeiro = CIRCULOS.find((c) => visiveis.some((v) => v.key === c.key))?.key

  const acoes = podeEditar && (
    <div className="flex shrink-0 items-center gap-1.5">
      <button
        type="button"
        onClick={() => setManual((v) => !v)}
        aria-expanded={manual}
        className="min-h-10 rounded px-3 text-sm font-semibold text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Criar ritual
      </button>
      <button
        type="button"
        onClick={() => setCatalogo(true)}
        className="flex min-h-10 items-center gap-2 rounded border border-primary px-3 text-sm font-semibold text-foreground hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <GiSecretBook className="h-6 w-6 text-primary" aria-hidden="true" />
        Catálogo
      </button>
    </div>
  )

  const formulario = manual && (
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
  )

  return (
    <div className="-mt-2 space-y-4">
      {total === 0 && <CampoDeAfinidade />}
      {total === 0 && (
        <p className="rounded-lg border border-dashed border-border py-6 text-center text-sm text-muted-foreground">Nenhum ritual aprendido.</p>
      )}

      {total > 0 && (
        <div className="space-y-2">
          <p title="10 + limite de PE + Presença" className="relative flex h-28 items-center gap-4 overflow-hidden rounded-lg border border-border px-4 text-foreground">
            {/* O desenho vira máscara: a cor acompanha o tema. */}
            <span aria-hidden="true" className="absolute -right-8 -top-12 h-52 w-52 bg-current opacity-25" style={{ mask: CIRCULO, WebkitMask: CIRCULO }} />
            <span className="relative text-6xl font-black leading-none tabular-nums">{dt}</span>
            <span className="relative text-sm font-extrabold uppercase tracking-[0.18em]">DT de ritual</span>
          </p>
          <CampoDeAfinidade />
          <label className="flex min-h-12 items-center gap-2 rounded border border-border bg-background px-2 focus-within:ring-1 focus-within:ring-ring">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar ritual" aria-label="Buscar ritual" className="min-w-0 flex-1 bg-transparent text-xs text-foreground focus:outline-none" />
          </label>
          <FiltroDeRituais
            cheio
            elementos={elementos}
            onElemento={(v) => setElementos((l) => alternarNa(l, v))}
            circulos={circulos}
            onCirculo={(v) => setCirculos((l) => alternarNa(l, v))}
          />
        </div>
      )}

      {!primeiro && (
        <>
          <div className="flex justify-end">{acoes}</div>
          {formulario}
        </>
      )}

      {total > 0 && visiveis.length === 0 && (
        <p className="rounded-lg border border-dashed border-border py-6 text-center text-sm text-muted-foreground">Nenhum ritual com esse filtro.</p>
      )}

      {CIRCULOS.map(({ key, label }) => {
          const doCirculo = visiveis.filter((v) => v.key === key)
          if (doCirculo.length === 0) return null
          return (
            <section key={key} aria-label={label}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {label} <span className="tabular-nums">({doCirculo.length})</span>
                </h2>
                {key === primeiro && acoes}
              </div>
              {key === primeiro && manual && <div className="mb-2">{formulario}</div>}
              <ul className="space-y-2">{doCirculo.map(cartao)}</ul>
            </section>
          )
        })}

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
