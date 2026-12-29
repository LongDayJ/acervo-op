import Link from 'next/link'
import { BookOpen, Users, Zap, Route, Sword, Backpack, Wrench, Skull, ScrollText, Compass, ArrowRight } from 'lucide-react'
import { getSession } from '@/lib/session'

const sections = [
  {
    href: '/rituais',
    icon: BookOpen,
    label: 'Rituais',
    description: 'Consulte e filtre todos os rituais por círculo e elemento.',
    accent: 'text-primary',
    bg: 'bg-primary/5 hover:bg-primary/10',
    border: 'border-primary/20 hover:border-primary/40',
  },
  {
    href: '/poderes',
    icon: Zap,
    label: 'Poderes',
    description: 'Poderes de Combatente, Especialista, Ocultista e gerais do sistema.',
    accent: 'text-primary',
    bg: 'bg-primary/5 hover:bg-primary/10',
    border: 'border-primary/20 hover:border-primary/40',
  },
  {
    href: '/trilhas',
    icon: Route,
    label: 'Trilhas',
    description: 'Especializações de classe com habilidades por NEX ou nível.',
    accent: 'text-primary',
    bg: 'bg-primary/5 hover:bg-primary/10',
    border: 'border-primary/20 hover:border-primary/40',
  },
  {
    href: '/origens',
    icon: Users,
    label: 'Origens',
    description: 'Todas as origens disponíveis com habilidades e perícias.',
    accent: 'text-primary',
    bg: 'bg-primary/5 hover:bg-primary/10',
    border: 'border-primary/20 hover:border-primary/40',
  },
  {
    href: '/armas',
    icon: Sword,
    label: 'Armas',
    description: 'Dano, crítico, alcance, categoria e habilidades de cada arma.',
    accent: 'text-red-600 dark:text-red-400',
    bg: 'bg-red-50 hover:bg-red-100 dark:bg-red-950/35 dark:hover:bg-red-950/55',
    border: 'border-red-200 hover:border-red-300 dark:border-red-900/35 dark:hover:border-red-700/45',
  },
  {
    href: '/equipamentos',
    icon: Backpack,
    label: 'Equipamentos',
    description: 'Itens e proteções, com categoria, espaços e descrição.',
    accent: 'text-amber-600 dark:text-amber-400',
    bg: 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/35 dark:hover:bg-amber-950/55',
    border: 'border-amber-200 hover:border-amber-300 dark:border-amber-900/35 dark:hover:border-amber-700/45',
  },
  {
    href: '/modificacoes',
    icon: Wrench,
    label: 'Modificações e Maldições',
    description: 'Melhorias de armas, proteções e acessórios, e as maldições por elemento.',
    accent: 'text-red-600 dark:text-red-400',
    bg: 'bg-red-50 hover:bg-red-100 dark:bg-red-950/35 dark:hover:bg-red-950/55',
    border: 'border-red-200 hover:border-red-300 dark:border-red-900/35 dark:hover:border-red-700/45',
  },
  {
    href: '/ameacas',
    icon: Skull,
    label: 'Ameaças',
    description: 'Criaturas paranormais e ameaças da Realidade, com ficha completa, arte e filtro por VD.',
    accent: 'text-rose-600 dark:text-rose-400',
    bg: 'bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/35 dark:hover:bg-rose-950/55',
    border: 'border-rose-200 hover:border-rose-300 dark:border-rose-900/35 dark:hover:border-rose-700/45',
  },
]

/** Atalhos só para quem está logado. */
const secoesPessoais = [
  {
    href: '/fichas',
    icon: ScrollText,
    label: 'Minhas fichas',
    description: 'Suas fichas de personagem, com dados e histórico de rolagens.',
    accent: 'text-sky-600 dark:text-sky-300',
    bg: 'bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/35 dark:hover:bg-sky-950/55',
    border: 'border-sky-200 hover:border-sky-300 dark:border-sky-900/35 dark:hover:border-sky-700/45',
  },
  {
    href: '/campanhas',
    icon: Compass,
    label: 'Campanhas',
    description: 'Mesas que você mestra ou joga: agentes, combates e Escudo do Mestre.',
    accent: 'text-emerald-600 dark:text-emerald-300',
    bg: 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/35 dark:hover:bg-emerald-950/55',
    border: 'border-emerald-200 hover:border-emerald-300 dark:border-emerald-900/35 dark:hover:border-emerald-700/45',
  },
]

type Secao = (typeof sections)[number]

function CartaoSecao({ href, icon: Icon, label, description, accent, bg, border }: Secao) {
  return (
    <Link href={href} className={`group flex flex-col gap-3 p-4 rounded border transition-colors ${bg} ${border}`}>
      <div className="flex items-center justify-between">
        <Icon className={`h-5 w-5 ${accent}`} />
        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors" />
      </div>
      <div>
        <div className={`text-sm font-semibold ${accent}`}>{label}</div>
        <div className="text-xs text-muted-foreground mt-0.5 leading-snug">{description}</div>
      </div>
    </Link>
  )
}

export default async function HomePage() {
  const session = await getSession()
  return (
    <main className="min-h-[calc(100vh-52px)] flex items-center justify-center px-4">
      <div className="w-full max-w-2xl space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Compêndio
          </h1>
          <p className="text-sm text-muted-foreground">
            Referência rápida para Ordem Paranormal RPG
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {sections.map((sec) => (
            <CartaoSecao key={sec.href} {...sec} />
          ))}
        </div>

        {session && (
          <section aria-labelledby="pessoal" className="space-y-3">
            <h2 id="pessoal" className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/70">
              Sua mesa
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {secoesPessoais.map((sec) => (
                <CartaoSecao key={sec.href} {...sec} />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  )
}
