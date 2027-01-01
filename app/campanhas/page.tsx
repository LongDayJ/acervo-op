import { redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import { getCampanhas } from '@/lib/data'
import CampanhasClient from '@/components/campanhas/CampanhasClient'
import { TabelaDeCampanhas } from '@/components/campanhas/TabelaDeCampanhas'
import { btnPrimary, cardCls } from '@/components/ui-classes'

export const metadata = { title: 'Campanhas' }

export const dynamic = 'force-dynamic'

const data = (iso: string): string => new Date(iso).toLocaleDateString('pt-BR')

export default async function CampanhasPage({ searchParams }: { searchParams: Promise<{ ordem?: string | string[]; nova?: string | string[] }> }) {
  const session = await getSession()
  if (!session) redirect('/login?redirect=/campanhas')

  const { ordem, nova } = await searchParams
  const campanhas = await getCampanhas()

  return (
    <main className="space-y-6 px-4 py-4">
      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-foreground">Campanhas</h1>
        {campanhas.length > 0 && (
          // "?nova=1" chega com o painel aberto (botão do perfil).
          <details open={nova !== undefined}>
            <summary className={`${btnPrimary} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>+ Criar ou entrar</summary>
            <div className="absolute right-0 top-full z-20 mt-2 w-full max-w-3xl rounded-lg border border-border bg-background p-3 shadow-lg">
              <CampanhasClient />
            </div>
          </details>
        )}
      </div>

      {campanhas.length === 0 ? (
        <>
          <div className={`${cardCls} border-dashed py-8 text-center`}>
            <p className="font-medium text-foreground">Você ainda não participa de nenhuma campanha</p>
            <p className="mt-1 text-sm text-muted-foreground">Crie a sua (e vire o mestre) ou entre com um convite.</p>
          </div>
          <section aria-label="Criar ou entrar em uma campanha">
            <CampanhasClient />
          </section>
        </>
      ) : (
        <TabelaDeCampanhas
          campanhas={campanhas.map((c) => ({ ...c, criada: data(c.createdAt), mudanca: data(c.updatedAt) }))}
          ordemInicial={typeof ordem === 'string' ? ordem : undefined}
        />
      )}
    </main>
  )
}
