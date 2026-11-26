import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import { getFichas } from '@/lib/data'
import { createFicha } from '@/actions/fichas'

export const dynamic = 'force-dynamic'

export default async function FichasPage() {
  const session = await getSession()
  if (!session) redirect('/login')

  const fichas = await getFichas()

  async function handleCreate(formData: FormData) {
    'use server'
    const nome = formData.get('nome')?.toString() || 'Nova Ficha'
    const ficha = await createFicha(nome)
    redirect(`/fichas/${ficha.id}`)
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Fichas de Personagem</h1>
        <form action={handleCreate} className="flex gap-2">
          <input
            name="nome"
            placeholder="Nome do personagem"
            className="rounded border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-zinc-500"
          />
          <button
            type="submit"
            className="rounded bg-zinc-700 px-4 py-1.5 text-sm font-medium hover:bg-zinc-600"
          >
            + Nova Ficha
          </button>
        </form>
      </div>

      {fichas.length === 0 ? (
        <p className="text-zinc-500">Nenhuma ficha criada ainda.</p>
      ) : (
        <div className="grid gap-3">
          {fichas.map((f) => (
            <Link
              key={f.id}
              href={`/fichas/${f.id}`}
              className="flex items-center justify-between rounded border border-zinc-800 bg-zinc-900 px-4 py-3 hover:border-zinc-600"
            >
              <div>
                <p className="font-medium">{f.nome ?? '—'}</p>
                <p className="text-sm text-zinc-500">
                  {f.classe ?? 'Classe indefinida'}
                  {f.nex ? ` · NEX ${f.nex}%` : ''}
                </p>
              </div>
              <span className="text-xs text-zinc-600">
                {new Date(f.updatedAt).toLocaleDateString('pt-BR')}
              </span>
            </Link>
          ))}
        </div>
      )}
    </main>
  )
}
