import Link from 'next/link'
import { btnGhost, btnPrimary } from '@/components/ui-classes'

/** Ficha ou campanha que não abre. Não diz qual dos casos é: confirmaria a quem é de fora que o endereço existe. */
export function SemAcesso({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center gap-5 px-4 text-center">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-foreground">{titulo}</h1>
        <p className="mx-auto max-w-sm text-base text-muted-foreground">{children}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Link href="/fichas" className={btnPrimary}>Minhas fichas</Link>
        <Link href="/campanhas" className={btnGhost}>Minhas campanhas</Link>
      </div>
    </main>
  )
}
