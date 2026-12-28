import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import { getCampanhas } from '@/lib/data'
import CampanhasClient from '@/components/campanhas/CampanhasClient'
import { badgeCls, btnPrimary, cardCls } from '@/components/ui-classes'

export const metadata = { title: 'Campanhas' }

export const dynamic = 'force-dynamic'

export default async function CampanhasPage() {
  const session = await getSession()
  if (!session) redirect('/login?redirect=/campanhas')

  const campanhas = await getCampanhas()

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-foreground">Campanhas</h1>
        <a href="#nova-campanha" className={btnPrimary}>
          + Criar ou entrar
        </a>
      </div>

      {/* Conteudo principal primeiro (suas campanhas); criar/entrar e secundario quando ja ha campanhas. */}
      {campanhas.length === 0 ? (
        <div className={`${cardCls} border-dashed py-8 text-center`}>
          <p className="font-medium text-foreground">Você ainda não participa de nenhuma campanha</p>
          <p className="mt-1 text-sm text-muted-foreground">Crie a sua (e vire o mestre) ou entre com um convite.</p>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3">
          {campanhas.map((c) => (
            <li key={c.id}>
              <Link
                href={`/campanhas/${c.id}`}
                className={`${cardCls} flex min-h-16 min-w-0 items-center justify-between gap-4 transition-colors hover:border-primary/60 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{c.nome}</p>
                  {c.descricao && <p className="truncate text-sm text-muted-foreground">{c.descricao}</p>}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1 text-xs text-muted-foreground">
                  <span className={badgeCls}>{c.papel === 'mestre' ? 'Mestre' : 'Jogador'}</span>
                  <span>
                    {c.totalJogadores} {c.totalJogadores === 1 ? 'jogador' : 'jogadores'}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <section id="nova-campanha" className="scroll-mt-20">
        <details open={campanhas.length === 0} className="group">
          <summary className="mb-3 flex min-h-10 cursor-pointer list-none items-center gap-2 text-sm font-medium text-foreground">
            Criar ou entrar em uma campanha
            <span aria-hidden className="text-muted-foreground transition-transform group-open:rotate-180">
              ▾
            </span>
          </summary>
          <CampanhasClient />
        </details>
      </section>
    </main>
  )
}
