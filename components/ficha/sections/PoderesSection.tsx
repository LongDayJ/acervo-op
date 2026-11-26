'use client'

import { useFicha } from '../FichaContext'
import type { PoderFichaItem, PoderParanormalItem } from '@/lib/types'

function PoderCard({
  nome,
  descricao,
  onRemove,
}: {
  nome: string
  descricao: string
  onRemove: () => void
}) {
  return (
    <div className="rounded border border-zinc-700 bg-zinc-900 p-3">
      <div className="flex items-start justify-between">
        <p className="font-medium">{nome}</p>
        <button onClick={onRemove} className="text-xs text-zinc-600 hover:text-red-400">
          ✕
        </button>
      </div>
      {descricao && <p className="mt-1 text-xs text-zinc-400">{descricao}</p>}
    </div>
  )
}

function AddPoderForm({ onAdd }: { onAdd: (nome: string, descricao: string) => void }) {
  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const nome = fd.get('nome')?.toString().trim()
    if (!nome) return
    onAdd(nome, fd.get('descricao')?.toString().trim() ?? '')
    e.currentTarget.reset()
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <input
        name="nome"
        placeholder="Nome do poder"
        required
        className="flex-1 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-zinc-500"
      />
      <input
        name="descricao"
        placeholder="Descrição (opcional)"
        className="flex-1 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-zinc-500"
      />
      <button
        type="submit"
        className="rounded bg-zinc-700 px-3 py-1 text-sm hover:bg-zinc-600"
      >
        +
      </button>
    </form>
  )
}

export default function PoderesSection() {
  const { ficha, update } = useFicha()

  function addClasse(nome: string, descricao: string) {
    update({ poderesClasse: [...ficha.poderesClasse, { nome, descricao }] })
  }

  function removeClasse(i: number) {
    update({ poderesClasse: ficha.poderesClasse.filter((_, idx) => idx !== i) })
  }

  function addParanormal(nome: string, descricao: string) {
    update({
      poderesParanormais: [
        ...ficha.poderesParanormais,
        { nome, elemento: '', descricao },
      ],
    })
  }

  function removeParanormal(i: number) {
    update({ poderesParanormais: ficha.poderesParanormais.filter((_, idx) => idx !== i) })
  }

  return (
    <div className="space-y-6">
      <section className="rounded border border-zinc-800 bg-zinc-900/50 p-4">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Poderes de Classe
        </h2>
        <div className="mb-3 space-y-2">
          {ficha.poderesClasse.map((p, i) => (
            <PoderCard key={i} {...p} onRemove={() => removeClasse(i)} />
          ))}
        </div>
        <AddPoderForm onAdd={addClasse} />
      </section>

      <section className="rounded border border-zinc-800 bg-zinc-900/50 p-4">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Poderes Paranormais
        </h2>
        <div className="mb-3 space-y-2">
          {ficha.poderesParanormais.map((p, i) => (
            <PoderCard
              key={i}
              nome={`${p.nome}${p.elemento ? ` (${p.elemento})` : ''}`}
              descricao={p.descricao}
              onRemove={() => removeParanormal(i)}
            />
          ))}
        </div>
        <AddPoderForm onAdd={addParanormal} />
      </section>
    </div>
  )
}
