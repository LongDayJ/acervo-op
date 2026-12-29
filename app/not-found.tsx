import Link from 'next/link'

export const metadata = { title: 'Página não encontrada' }

const ATALHOS = [
  { href: '/rituais', rotulo: 'Rituais' },
  { href: '/poderes', rotulo: 'Poderes' },
  { href: '/armas', rotulo: 'Armas' },
  { href: '/equipamentos', rotulo: 'Equipamentos' },
  { href: '/modificacoes', rotulo: 'Modificações' },
  { href: '/ameacas', rotulo: 'Ameaças' },
]

export default function NotFound() {
  return (
    <main className="flex h-[60vh] flex-col items-center justify-center gap-5 px-4 text-center">
      <div className="space-y-1">
        <p className="text-5xl font-extrabold tracking-tight text-foreground/90">404</p>
        <p className="text-sm font-medium text-foreground">Página não encontrada</p>
        <p className="max-w-xs text-xs text-muted-foreground">O endereço não existe ou o registro foi removido. Tente a busca no topo ou vá direto a uma seção.</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Link href="/" className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground">
          Início
        </Link>
        {ATALHOS.map((a) => (
          <Link key={a.href} href={a.href} className="rounded-md border border-border px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground">
            {a.rotulo}
          </Link>
        ))}
      </div>
    </main>
  )
}
