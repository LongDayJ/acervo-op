'use client'

import { useFicha } from '../FichaContext'

function Field({
  label,
  field,
  type = 'text',
  className = '',
}: {
  label: string
  field: keyof ReturnType<typeof useFicha>['ficha']
  type?: string
  className?: string
}) {
  const { ficha, update } = useFicha()
  const value = ficha[field] as string | number | null

  return (
    <label className={`flex flex-col gap-1 ${className}`}>
      <span className="text-xs text-zinc-500">{label}</span>
      <input
        type={type}
        value={value ?? ''}
        onChange={(e) =>
          update({ [field]: type === 'number' ? (e.target.value ? Number(e.target.value) : null) : e.target.value || null } as Partial<ReturnType<typeof useFicha>['ficha']>)
        }
        className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-zinc-500"
      />
    </label>
  )
}

export default function HeaderSection() {
  return (
    <section className="grid grid-cols-2 gap-3 rounded border border-zinc-800 bg-zinc-900/50 p-4 md:grid-cols-4">
      <Field label="Nome" field="nome" className="md:col-span-2" />
      <Field label="Classe" field="classe" />
      <Field label="Trilha" field="trilha" />
      <Field label="NEX %" field="nex" type="number" />
      <Field label="Origem" field="origem" />
      <Field label="Elemento" field="elemento" />
      <Field label="Afinidade" field="afinidade" />
    </section>
  )
}
