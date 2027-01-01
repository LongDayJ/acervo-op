import { notFound } from 'next/navigation'
import { API_URL, getJwt } from '@/lib/api'
import type { FichaPersonagem } from '@/lib/types'
import BotaoImprimir from './BotaoImprimir'

async function getPublicFicha(shareToken: string): Promise<FichaPersonagem | null> {
  const jwt = await getJwt()
  const res = await fetch(`${API_URL}/fichas/public/${encodeURIComponent(shareToken)}`, {
    cache: 'no-store',
    headers: jwt ? { Authorization: `Bearer ${jwt}` } : undefined,
  })
  if (res.status === 404) return null
  // Outra falha não quer dizer que o link é inválido: cai na tela de erro, com "tentar de novo".
  if (!res.ok) throw new Error(`Falha ao abrir a ficha compartilhada (${res.status})`)
  return res.json()
}

interface Props {
  params: Promise<{ shareToken: string }>
}

export default async function PublicFichaPage({ params }: Props) {
  const { shareToken } = await params
  const ficha = await getPublicFicha(shareToken)
  if (!ficha) notFound()

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 print:px-0">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">{ficha.nome ?? '—'}</h1>
          <p className="text-muted-foreground">
            {ficha.classe ?? '—'}
            {ficha.trilha ? ` · ${ficha.trilha}` : ''}
            {ficha.nex != null ? ` · NEX ${ficha.nex}%` : ''}
          </p>
        </div>
        <BotaoImprimir />
      </div>

      {/* Atributos */}
      <section className="mb-6 grid grid-cols-5 gap-3 rounded border border-border bg-background p-4">
        {[
          ['AGI', ficha.agi],
          ['FOR', ficha.forAttr],
          ['INT', ficha.intAttr],
          ['PRE', ficha.pre],
          ['VIG', ficha.vig],
        ].map(([label, val]) => (
          <div key={label as string} className="text-center">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-2xl font-bold">{val}</p>
          </div>
        ))}
      </section>

      {/* PV / PE / SAN */}
      <section className="mb-6 grid grid-cols-3 gap-3">
        {[
          ['PV', ficha.pvAtual ?? ficha.pvMax, ficha.pvMax],
          ['PE', ficha.peAtual ?? ficha.peMax, ficha.peMax],
          ['SAN', (ficha.sanMax - ficha.sanPerdida), ficha.sanMax],
        ].map(([label, cur, max]) => (
          <div key={label as string} className="rounded border border-border bg-background p-3 text-center">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-xl font-bold">{cur} / {max}</p>
          </div>
        ))}
      </section>

      {/* Notas */}
      {ficha.notas && (
        <section className="rounded border border-border bg-background p-4">
          <h2 className="mb-2 text-sm font-semibold text-muted-foreground">Notas</h2>
          <p className="whitespace-pre-wrap text-sm">{ficha.notas}</p>
        </section>
      )}
    </main>
  )
}
