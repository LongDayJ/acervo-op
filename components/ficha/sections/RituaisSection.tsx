'use client'

import { useFicha } from '../FichaContext'
import type { RituaisData, RitualFichaItem } from '@/lib/types'
import BuscaCatalogo from '../BuscaCatalogo'
import { catalogoRituais } from '@/actions/catalogo'

type Circulo = 'c1' | 'c2' | 'c3' | 'c4'
const CIRCULOS: { key: Circulo; label: string }[] = [
  { key: 'c1', label: '1° Círculo' },
  { key: 'c2', label: '2° Círculo' },
  { key: 'c3', label: '3° Círculo' },
  { key: 'c4', label: '4° Círculo' },
]

function RitualCard({ ritual, onRemove }: { ritual: RitualFichaItem; onRemove: () => void }) {
  return (
    <div className="rounded border border-border bg-background p-2">
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium">{ritual.nome}</p>
        <button onClick={onRemove} className="text-xs text-muted-foreground hover:text-red-400">✕</button>
      </div>
      {ritual.descricao && <p className="mt-0.5 text-xs text-muted-foreground">{ritual.descricao}</p>}
    </div>
  )
}

function AddRitualForm({ onAdd }: { onAdd: (nome: string, descricao: string) => void }) {
  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const nome = fd.get('nome')?.toString().trim()
    if (!nome) return
    onAdd(nome, fd.get('descricao')?.toString().trim() ?? '')
    e.currentTarget.reset()
  }

  return (
    <form onSubmit={handleSubmit} className="mt-2 flex gap-2">
      <input
        name="nome"
        placeholder="Nome do ritual"
        required
        className="flex-1 rounded border border-border bg-background px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
      />
      <input
        name="descricao"
        placeholder="Descrição"
        className="flex-1 rounded border border-border bg-background px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
      />
      <button type="submit" className="rounded bg-muted px-2 py-1 text-xs hover:bg-accent">
        +
      </button>
    </form>
  )
}

export default function RituaisSection() {
  const { ficha, update } = useFicha()

  function addRitual(circulo: Circulo, nome: string, descricao: string) {
    update({
      rituais: {
        ...ficha.rituais,
        [circulo]: [...ficha.rituais[circulo], { nome, descricao }],
      } as RituaisData,
    })
  }

  function removeRitual(circulo: Circulo, i: number) {
    update({
      rituais: {
        ...ficha.rituais,
        [circulo]: ficha.rituais[circulo].filter((_, idx) => idx !== i),
      } as RituaisData,
    })
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {CIRCULOS.map(({ key, label }) => (
        <section key={key} className="rounded border border-border bg-background/50 p-4">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</h2>
          <div className="space-y-2">
            {ficha.rituais[key].map((r, i) => (
              <RitualCard key={i} ritual={r} onRemove={() => removeRitual(key, i)} />
            ))}
          </div>
          <div className="mt-2">
            <BuscaCatalogo
              carregar={catalogoRituais}
              filtro={(i) => `c${i.circulo}` === key}
              onEscolher={(i) => addRitual(key, i.nome, i.descricao)}
              placeholder={`Buscar ritual de ${label.toLowerCase()}`}
            />
          </div>
          <AddRitualForm onAdd={(nome, desc) => addRitual(key, nome, desc)} />
        </section>
      ))}
    </div>
  )
}
