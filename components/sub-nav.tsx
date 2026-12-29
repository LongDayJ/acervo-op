'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { GlobalSearch } from '@/components/global-search'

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
    href: '/rituais',
    label: 'Rituais',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
      </svg>
    ),
  },
  {
    href: '/poderes',
    label: 'Poderes',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
      </svg>
    ),
  },
  {
    href: '/trilhas',
    label: 'Trilhas',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 3h7v7H3z" /><path d="M14 3h7v7h-7z" /><path d="M14 14h7v7h-7z" /><path d="M3 14h7v7H3z" />
      </svg>
    ),
  },
  {
    href: '/origens',
    label: 'Origens',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    href: '/armas',
    label: 'Armas',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14.5 17.5 3 6V3h3l11.5 11.5" />
        <path d="M13 19l6-6" />
        <path d="M16 16l4 4" />
        <path d="M19 21l2-2" />
      </svg>
    ),
  },
  {
    href: '/equipamentos',
    label: 'Equipamentos',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 8a6 6 0 0 1 12 0v12H6z" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" />
        <path d="M9 14h6" />
      </svg>
    ),
  },
  {
    href: '/modificacoes',
    label: 'Modificações',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-3-3z" />
      </svg>
    ),
  },
  {
    href: '/ameacas',
    label: 'Ameaças',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2l9 4v6c0 5-3.8 8.7-9 10-5.2-1.3-9-5-9-10V6z" />
        <path d="M9 10l6 6M15 10l-6 6" />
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

  // No celular a barra rola de lado: leva o item da página atual para a vista e mostra se há mais itens nas pontas.
  useEffect(() => {
    const el = rolagem.current
    const ativo = el?.querySelector<HTMLElement>('[aria-current="page"]')
    if (el && ativo) el.scrollLeft = Math.max(0, ativo.offsetLeft - 16)
    atualizarBordas()
    window.addEventListener('resize', atualizarBordas)
    return () => window.removeEventListener('resize', atualizarBordas)
  }, [pathname, visibleItems.length])

  return (
    <>
      <nav className="relative flex h-10 items-center gap-0.5 overflow-visible border-b border-border bg-card px-2 sm:px-4" aria-label="Navegação de seções">
        <div ref={rolagem} onScroll={atualizarBordas} className="flex h-full min-w-0 flex-1 items-stretch gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {visibleItems.map(({ href, label, icon, exact }) => {
          const active = isActive(href, exact)
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex items-center gap-1.5 px-3 text-xs no-underline whitespace-nowrap border-b-2 transition-colors duration-150',
                '[&_svg]:w-[13px] [&_svg]:h-[13px] [&_svg]:shrink-0 [&_svg]:transition-opacity [&_svg]:duration-150',
                active
                  ? 'font-bold text-foreground border-primary [&_svg]:opacity-100'
                  : 'font-medium text-muted-foreground border-transparent [&_svg]:opacity-40',
                'hover:text-foreground hover:border-border [&:hover_svg]:opacity-70',
              )}
            >
              {icon}
              {label}
            </Link>
          )
        })}
        </div>
        {maisAEsquerda && <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-2 w-8 bg-gradient-to-r from-card to-transparent sm:hidden" />}
        {maisADireita && <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-2 w-10 bg-gradient-to-l from-card to-transparent sm:hidden" />}
        <div className="hidden sm:block">
          <GlobalSearch />
        </div>
      </nav>
      {/* No celular a busca ganha uma linha própria, em largura total. */}
      <div className="border-b border-border bg-card px-3 py-2 sm:hidden">
        <GlobalSearch fullWidth />
      </div>
    </>
  )
}
