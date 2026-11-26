'use client'

import { useFicha } from '../FichaContext'

const PERICIAS = [
  'Acrobacia', 'Adestramento', 'Atletismo', 'Atualidades', 'Ciências',
  'Crime', 'Diplomacia', 'Enganação', 'Fortitude', 'Furtividade',
  'Iniciativa', 'Intimidação', 'Intuição', 'Investigação', 'Luta',
  'Medicina', 'Ocultismo', 'Percepção', 'Pontaria', 'Profissão',
  'Reflexos', 'Religião', 'Sobrevivência', 'Tecnologia', 'Vontade',
]

export default function PericiaSection() {
  const { ficha, update } = useFicha()

  function setTreinada(nome: string, value: boolean) {
    update({
      pericias: {
        ...ficha.pericias,
        [nome]: { treinada: value, bonus: ficha.pericias[nome]?.bonus ?? 0 },
      },
    })
  }

  function setBonus(nome: string, value: number) {
    update({
      pericias: {
        ...ficha.pericias,
        [nome]: { treinada: ficha.pericias[nome]?.treinada ?? false, bonus: value },
      },
    })
  }

  return (
    <section className="rounded border border-zinc-800 bg-zinc-900/50 p-4">
      <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 md:grid-cols-3">
        {PERICIAS.map((p) => {
          const entry = ficha.pericias[p]
          const treinada = entry?.treinada ?? false
          const bonus = entry?.bonus ?? 0

          return (
            <div
              key={p}
              className="flex items-center gap-2 rounded px-2 py-1.5 hover:bg-zinc-800/50"
            >
              <button
                type="button"
                onClick={() => setTreinada(p, !treinada)}
                title={treinada ? 'Treinada' : 'Não treinada'}
                className={`h-4 w-4 rounded-full border transition-colors ${
                  treinada
                    ? 'border-zinc-300 bg-zinc-300'
                    : 'border-zinc-600 bg-transparent'
                }`}
              />
              <span className="flex-1 text-sm">{p}</span>
              <input
                type="number"
                value={bonus}
                onChange={(e) => setBonus(p, Number(e.target.value))}
                className="w-14 rounded border border-zinc-700 bg-zinc-900 px-1 py-0.5 text-center text-xs focus:outline-none focus:ring-1 focus:ring-zinc-500"
              />
            </div>
          )
        })}
      </div>
    </section>
  )
}
