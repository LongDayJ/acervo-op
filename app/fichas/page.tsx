import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import { getCampanhas, getFichas } from '@/lib/data'
import type { FichaListItem } from '@/lib/types'
import { createFicha } from '@/actions/fichas'
import { btnGhost, btnPrimary, cardCls, corDaClasse, inputCls, secaoTitulo } from '@/components/ui-classes'

export const metadata = { title: 'Fichas' }

export const dynamic = 'force-dynamic'

export default async function FichasPage() {
  const session = await getSession()
  if (!session) redirect('/login')

  const [fichas, campanhas] = await Promise.all([getFichas(), getCampanhas().catch(() => [])])

  // Avulsas primeiro, depois uma secao por campanha.
  const nomeCampanha = new Map(campanhas.map((c) => [c.id, c.nome]))
  const grupos: { chave: string; titulo: string; href?: string; itens: FichaListItem[] }[] = []
  const avulsas = fichas.filter((f) => f.campanhaId === null)
  if (avulsas.length > 0) grupos.push({ chave: 'avulsas', titulo: 'Avulsas', itens: avulsas })
  for (const id of new Set(fichas.flatMap((f) => (f.campanhaId === null ? [] : [f.campanhaId])))) {
    grupos.push({
      chave: `c${id}`,
      titulo: nomeCampanha.get(id) ?? 'Campanha',
      href: `/campanhas/${id}`,
      itens: fichas.filter((f) => f.campanhaId === id),
    })
  }

  async function handleCreate(formData: FormData) {
    'use server'
    const nome = formData.get('nome')?.toString() || 'Nova Ficha'
    const ficha = await createFicha(nome)
    redirect(`/fichas/${ficha.id}`)
  }

  return (
    <main className="space-y-6 px-4 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-foreground">Fichas de personagem</h1>
        {/* Uma acao principal; a ficha em branco fica como alternativa recolhida (Lei de Hick). */}
        <Link href="/fichas/nova" className={btnPrimary}>
          + Criar agente
        </Link>
      </div>

      {fichas.length === 0 ? (
        <div className={`${cardCls} border-dashed py-10 text-center`}>
          <p className="font-medium text-foreground">Nenhuma ficha criada ainda</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            O passo a passo escolhe classe, origem, atributos e perícias com as regras do livro.
          </p>
          <Link href="/fichas/nova" className={`${btnPrimary} mt-4`}>
            Criar meu primeiro agente
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {grupos.map((g) => (
            <section key={g.chave} className="space-y-3">
              <h2 className={`${secaoTitulo} flex items-baseline gap-2`}>
                {g.href ? (
                  <Link href={g.href} className="hover:text-primary">
                    {g.titulo}
                  </Link>
                ) : (
                  g.titulo
                )}
                <span className="text-sm font-normal text-muted-foreground">({g.itens.length})</span>
              </h2>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(20rem,100%),1fr))] gap-3">
                {g.itens.map((f) => {
                  const cor = corDaClasse(f.classe)
                  return (
                    <li key={f.id}>
                      <Link
                        href={`/fichas/${f.id}`}
                        className={`flex h-full flex-col gap-3 rounded-lg border border-l-4 border-border bg-card p-4 transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${cor.barra}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p className="min-w-0 truncate text-base font-bold text-foreground">{f.nome ?? '—'}</p>
                          {f.nex != null && (
                            <span className="shrink-0 rounded bg-black/70 px-2 py-1 text-xs font-bold text-white">NEX {f.nex}%</span>
                          )}
                        </div>
                        <div className="mt-auto flex items-center justify-between gap-3">
                          <span className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${cor.selo}`}>{f.classe ?? 'Classe indefinida'}</span>
                          <span className="shrink-0 text-xs text-muted-foreground">{new Date(f.updatedAt).toLocaleDateString('pt-BR')}</span>
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
      )}

      <details className={`${cardCls} group max-w-xl`}>
        <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between text-sm font-medium text-foreground">
          Preferir começar com uma ficha em branco?
          <span aria-hidden className="text-muted-foreground transition-transform group-open:rotate-180">
            ▾
          </span>
        </summary>
        <form action={handleCreate} className="mt-3 flex flex-wrap gap-2">
          <label className="min-w-0 flex-1">
            <span className="sr-only">Nome do personagem</span>
            <input name="nome" placeholder="Nome do personagem" className={`${inputCls} w-full`} />
          </label>
          <button type="submit" className={btnGhost}>
            Criar em branco
          </button>
        </form>
      </details>
    </main>
  )
}
