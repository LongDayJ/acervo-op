'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { GlobalSearch } from '@/components/global-search'
import { ICONE_DA_SECAO } from '@/components/icones-de-secao'

interface NavItem {
  href: string
  label: string
  exact?: boolean
  adminOnly?: boolean
  /** Só aparece para quem está logado. */
  authOnly?: boolean
  icon: React.ReactElement
}

const NAV_ITEMS: NavItem[] = [
  {
    href: '/',
    label: 'Início',
    exact: true,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </svg>
    ),
  },
  {
    href: '/fichas',
    label: 'Fichas',
    authOnly: true,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
      </svg>
    ),
  },
  {
    href: '/campanhas',
    label: 'Campanhas',
    authOnly: true,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
      </svg>
    ),
  },
  {
    href: '/rituais',
    label: 'Rituais',
    icon: ICONE_DA_SECAO['/rituais'],
  },
  {
    href: '/poderes',
    label: 'Poderes',
    icon: ICONE_DA_SECAO['/poderes'],
  },
  {
    href: '/trilhas',
    label: 'Trilhas',
    icon: ICONE_DA_SECAO['/trilhas'],
  },
  {
    href: '/origens',
    label: 'Origens',
    icon: ICONE_DA_SECAO['/origens'],
  },
  {
    href: '/armas',
    label: 'Armas',
    icon: ICONE_DA_SECAO['/armas'],
  },
  {
    href: '/equipamentos',
    label: 'Equipamentos',
    icon: ICONE_DA_SECAO['/equipamentos'],
  },
  {
    href: '/modificacoes',
    label: 'Modificações',
    icon: ICONE_DA_SECAO['/modificacoes'],
  },
  {
    href: '/ameacas',
    label: 'Ameaças',
    icon: ICONE_DA_SECAO['/ameacas'],
  },
  {
    href: '/mestre',
    label: 'Admin',
    adminOnly: true,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2L2 7l10 5 10-5-10-5z" />
        <path d="M2 17l10 5 10-5" />
        <path d="M2 12l10 5 10-5" />
      </svg>
    ),
  },
]

interface SubNavProps {
  user?: { isAdmin: boolean } | null
}

export function SubNav({ user }: SubNavProps) {
  const pathname = usePathname()

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(href + '/')

  const visibleItems = NAV_ITEMS.filter(
    (item) => (!item.adminOnly || user?.isAdmin) && (!item.authOnly || user),
  )

  const rolagem = useRef<HTMLDivElement>(null)
  const [maisAEsquerda, setMaisAEsquerda] = useState(false)
  const [maisADireita, setMaisADireita] = useState(false)

  const atualizarBordas = () => {
    const el = rolagem.current
    if (!el) return
    setMaisAEsquerda(el.scrollLeft > 4)
    setMaisADireita(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
  }

  // Em tela média a barra rola de lado: leva o item da página atual para a vista e mostra se há mais itens nas pontas.
  useEffect(() => {
    const el = rolagem.current
    const ativo = el?.querySelector<HTMLElement>('[aria-current="page"]')
    if (el && ativo) el.scrollLeft = Math.max(0, ativo.offsetLeft - 48)
    atualizarBordas()
    window.addEventListener('resize', atualizarBordas)
    return () => window.removeEventListener('resize', atualizarBordas)
  }, [pathname, visibleItems.length])

  return (
    <>
      <nav className="relative flex h-10 items-center gap-0.5 overflow-visible max-sm:hidden border-b border-border bg-card px-2 sm:px-4" aria-label="Navegação de seções">
        <div className="relative h-full min-w-0 flex-1">
        <div ref={rolagem} onScroll={atualizarBordas} className="flex h-full items-stretch gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {visibleItems.map(({ href, label, icon, exact }) => {
          const active = isActive(href, exact)
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex items-center gap-1.5 px-3 sm:max-2xl:gap-1 sm:max-2xl:px-2 text-xs no-underline whitespace-nowrap border-b-2 transition-colors duration-150',
                '[&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:transition-opacity [&_svg]:duration-150',
                active
                  ? 'font-bold text-foreground border-primary [&_svg]:opacity-100'
                  : 'font-medium text-muted-foreground border-transparent [&_svg]:opacity-60',
                'hover:text-foreground hover:border-border [&:hover_svg]:opacity-90',
              )}
            >
              {icon}
              {label}
            </Link>
          )
        })}
        </div>
        {maisAEsquerda && <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-card to-transparent" />}
        {maisADireita && <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-card to-transparent" />}
        </div>
        <GlobalSearch />
      </nav>
      {/* No celular a busca só aparece quando alguém a chama pela barra de baixo. */}
      <div className="sm:hidden print:hidden">
        <GlobalSearch fullWidth />
      </div>
    </>
  )
}
