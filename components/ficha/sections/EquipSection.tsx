'use client'

import { useFicha } from '../FichaContext'
import type { ArmaFichaItem, EquipItem } from '@/lib/types'

export default function EquipSection() {
  const { ficha, update } = useFicha()

  function addArma(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const arma: ArmaFichaItem = {
      nome: fd.get('nome')?.toString() ?? '',
      dano: fd.get('dano')?.toString() ?? '',
      critico: fd.get('critico')?.toString() ?? '',
      alcance: fd.get('alcance')?.toString() ?? '',
      tipo: fd.get('tipo')?.toString() ?? '',
      espacos: Number(fd.get('espacos') ?? 1),
    }
    if (!arma.nome) return
    update({ armas: [...ficha.armas, arma] })
    e.currentTarget.reset()
  }

  function removeArma(i: number) {
    update({ armas: ficha.armas.filter((_, idx) => idx !== i) })
  }

  function addItem(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const item: EquipItem = {
      nome: fd.get('nome')?.toString() ?? '',
      descricao: fd.get('descricao')?.toString() ?? '',
      espacos: Number(fd.get('espacos') ?? 1),
    }
    if (!item.nome) return
    update({ itens: [...ficha.itens, item] })
    e.currentTarget.reset()
  }

  function removeItem(i: number) {
    update({ itens: ficha.itens.filter((_, idx) => idx !== i) })
  }

  return (
    <div className="space-y-6">
      {/* Armas */}
      <section className="rounded border border-zinc-800 bg-zinc-900/50 p-4">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">Armas</h2>
        {ficha.armas.length > 0 && (
          <table className="mb-3 w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-zinc-500">
                <th className="pb-1 pr-3 font-normal">Nome</th>
                <th className="pb-1 pr-3 font-normal">Dano</th>
                <th className="pb-1 pr-3 font-normal">Crítico</th>
                <th className="pb-1 pr-3 font-normal">Alcance</th>
                <th className="pb-1 pr-3 font-normal">Tipo</th>
                <th className="pb-1 pr-3 font-normal">Esp</th>
                <th className="pb-1" />
              </tr>
            </thead>
            <tbody>
              {ficha.armas.map((a, i) => (
                <tr key={i} className="border-t border-zinc-800">
                  <td className="py-1 pr-3">{a.nome}</td>
                  <td className="py-1 pr-3 text-zinc-400">{a.dano}</td>
                  <td className="py-1 pr-3 text-zinc-400">{a.critico}</td>
                  <td className="py-1 pr-3 text-zinc-400">{a.alcance}</td>
                  <td className="py-1 pr-3 text-zinc-400">{a.tipo}</td>
                  <td className="py-1 pr-3 text-zinc-400">{a.espacos}</td>
                  <td className="py-1">
                    <button onClick={() => removeArma(i)} className="text-xs text-zinc-600 hover:text-red-400">✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <form onSubmit={addArma} className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {[
            { name: 'nome', placeholder: 'Nome' },
            { name: 'dano', placeholder: 'Dano' },
            { name: 'critico', placeholder: 'Crítico' },
            { name: 'alcance', placeholder: 'Alcance' },
            { name: 'tipo', placeholder: 'Tipo' },
            { name: 'espacos', placeholder: 'Esp', type: 'number' },
          ].map((f) => (
            <input
              key={f.name}
              name={f.name}
              placeholder={f.placeholder}
              type={f.type ?? 'text'}
              className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-zinc-500"
            />
          ))}
          <button
            type="submit"
            className="col-span-3 rounded bg-zinc-700 px-3 py-1 text-xs hover:bg-zinc-600 sm:col-span-1"
          >
            + Arma
          </button>
        </form>
      </section>

      {/* Itens */}
      <section className="rounded border border-zinc-800 bg-zinc-900/50 p-4">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">Itens</h2>
        {ficha.itens.length > 0 && (
          <div className="mb-3 space-y-1">
            {ficha.itens.map((item, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <span>{item.nome}</span>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-zinc-500">{item.espacos} esp</span>
                  <button onClick={() => removeItem(i)} className="text-xs text-zinc-600 hover:text-red-400">✕</button>
                </div>
              </div>
            ))}
          </div>
        )}
        <form onSubmit={addItem} className="flex gap-2">
          <input name="nome" placeholder="Item" required className="flex-1 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-zinc-500" />
          <input name="descricao" placeholder="Descrição" className="flex-1 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-zinc-500" />
          <input name="espacos" type="number" placeholder="Esp" defaultValue={1} className="w-14 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-zinc-500" />
          <button type="submit" className="rounded bg-zinc-700 px-2 py-1 text-xs hover:bg-zinc-600">+</button>
        </form>
      </section>
    </div>
  )
}
