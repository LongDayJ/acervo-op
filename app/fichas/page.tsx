import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import { getCampanhas, getFichas } from '@/lib/data'
import { createFicha } from '@/actions/fichas'
import { TabelaDeFichas, type LinhaDeFicha } from '@/components/tabela-de-fichas'
import { btnGhost, btnPrimary, cardCls, inputCls } from '@/components/ui-classes'

export const metadata = { title: 'Fichas' }

export const dynamic = 'force-dynamic'

export default async function FichasPage({ searchParams }: { searchParams: Promise<{ ordem?: string | string[] }> }) {
  const session = await getSession()
  if (!session) redirect('/login')

  const { ordem } = await searchParams
  const [fichas, campanhas] = await Promise.all([getFichas(), getCampanhas().catch(() => [])])

  const campanhaPorId = new Map(campanhas.map((c) => [c.id, c]))
  const linhas: LinhaDeFicha[] = fichas.map((f) => ({
    ...f,
    campanha: f.campanhaId === null ? null : (campanhaPorId.get(f.campanhaId)?.nome ?? 'Campanha'),
    campanhaCodigo: f.campanhaId === null ? null : (campanhaPorId.get(f.campanhaId)?.codigo ?? null),
    mudanca: new Date(f.updatedAt).toLocaleDateString('pt-BR'),
  }))

  async function handleCreate(formData: FormData) {
    'use server'
    const nome = formData.get('nome')?.toString() || 'Nova Ficha'
    const ficha = await createFicha(nome)
    redirect(`/fichas/${ficha.codigo}`)
  }

  return (
    <main className="space-y-6 px-4 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-foreground">Fichas de personagem</h1>
        <div className="flex flex-wrap items-center gap-2">
          <details className="relative">
            <summary className={`${btnGhost} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>Ficha em branco</summary>
            <form action={handleCreate} className="absolute left-0 top-full z-20 mt-2 flex w-[min(20rem,calc(100vw-2rem))] flex-col gap-3 rounded-lg border border-border bg-card p-4 shadow-lg sm:left-auto sm:right-0">
              <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
                Nome do personagem
                <input name="nome" className={inputCls} />
              </label>
              <button type="submit" className={btnPrimary}>
                Criar em branco
              </button>
            </form>
          </details>
          <Link href="/fichas/nova" className={btnPrimary}>
            + Criar agente
          </Link>
        </div>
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
        <TabelaDeFichas fichas={linhas} ordemInicial={typeof ordem === 'string' ? ordem : undefined} />
      )}
    </main>
  )
}
