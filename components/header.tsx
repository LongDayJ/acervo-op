'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { logoutAction } from '@/actions/auth'
import { GlobalSearch } from '@/components/global-search'
import { LoginModal } from '@/components/login-modal'
import { NavegacaoDoTopo } from '@/components/navegacao-do-topo'
import { ThemeToggle } from '@/components/theme-toggle'
import { cn } from '@/lib/utils'
import type { Session } from '@/lib/session'

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

interface HeaderProps {
  user: Session | null
}

export function Header({ user }: HeaderProps) {
  const [open, setOpen] = useState(false)
  const [showLogin, setShowLogin] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (!open) return
    function handleKey(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      setOpen(false)
      menuRef.current?.focus()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open])

  return (
    <header className="cabecalho-do-site flex justify-between items-center gap-4 px-5 h-[52px] bg-card border-b border-border sticky top-0 z-50 backdrop-blur-sm">
      {/* Brand */}
      <Link
        href="/"
        aria-label="Compêndio de Ordem Paranormal - início"
        className="toque flex items-center gap-2.5 no-underline shrink-0"
      >
        <div className="w-7 h-7 rounded-[6px] bg-primary/15 border border-primary/30 flex items-center justify-center shrink-0 [&_svg]:w-3.5 [&_svg]:h-3.5 [&_svg]:text-primary">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
            <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
          </svg>
        </div>
        <div className="flex flex-col gap-px sm:max-lg:hidden">
          <span className="text-xs font-bold text-foreground leading-[1.1] tracking-[-0.01em]">
            Ordem Paranormal
          </span>
          <span className="text-xs font-medium text-muted-foreground tracking-[0.04em] uppercase">
            Compêndio
          </span>
        </div>
      </Link>

      <NavegacaoDoTopo logado={user !== null} />

      {/* Right area */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="mr-1 max-sm:hidden">
          <GlobalSearch />
        </div>
        <ThemeToggle />
        {user ? (
          <div ref={wrapperRef} className="relative">
            <button
              ref={menuRef}
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label="Menu do usuário"
              aria-haspopup="true"
              aria-expanded={open}
              className="toque w-[30px] h-[30px] max-sm:h-9 max-sm:w-9 rounded-full bg-primary/15 border border-border/30 text-primary-forte text-[11px] font-bold tracking-[0.02em] cursor-pointer flex items-center justify-center transition-colors hover:bg-primary/20 hover:border-primary/60"
            >
              {getInitials(user.name)}
            </button>

            {open && (
              <div className="absolute top-[calc(100%+8px)] right-0 min-w-[200px] bg-card border border-border/30 rounded-lg shadow-2xl overflow-hidden z-[100]">
                {/* Header */}
                <div className="px-3.5 pt-3 pb-2.5 border-b border-border">
                  <div className="text-[13px] font-semibold text-foreground leading-[1.2]">
                    {user.name}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {user.email}
                  </div>
                  <div className="inline-block mt-1.5 text-xs font-semibold uppercase tracking-[0.06em] px-1.5 py-0.5 rounded bg-primary/15 text-primary-forte">
                    {user.isAdmin ? 'Admin' : 'Usuário'}
                  </div>
                </div>

                {/* Items */}
                <div className="p-1">
                  <Link
                    href="/perfil"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 w-full px-2.5 py-[7px] rounded-md text-xs max-sm:min-h-10 text-muted-foreground no-underline transition-colors hover:bg-primary/10 hover:text-foreground [&_svg]:w-[13px] [&_svg]:h-[13px] [&_svg]:opacity-60 [&_svg]:shrink-0"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    Perfil
                  </Link>

                  <Link
                    href="/fichas"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 w-full px-2.5 py-[7px] rounded-md text-xs max-sm:min-h-10 text-muted-foreground no-underline transition-colors hover:bg-primary/10 hover:text-foreground [&_svg]:w-[13px] [&_svg]:h-[13px] [&_svg]:opacity-60 [&_svg]:shrink-0"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                      <line x1="16" y1="13" x2="8" y2="13" />
                      <line x1="16" y1="17" x2="8" y2="17" />
                      <polyline points="10 9 9 9 8 9" />
                    </svg>
                    Fichas
                  </Link>

                  <Link
                    href="/campanhas"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 w-full px-2.5 py-[7px] rounded-md text-xs max-sm:min-h-10 text-muted-foreground no-underline transition-colors hover:bg-primary/10 hover:text-foreground [&_svg]:w-[13px] [&_svg]:h-[13px] [&_svg]:opacity-60 [&_svg]:shrink-0"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                    Campanhas
                  </Link>

                  {user.isAdmin && (
                    <>
                      <Link
                        href="/mestre"
                        onClick={() => setOpen(false)}
                        className="flex items-center gap-2 w-full px-2.5 py-[7px] rounded-md text-xs max-sm:min-h-10 text-muted-foreground no-underline transition-colors hover:bg-primary/10 hover:text-foreground [&_svg]:w-[13px] [&_svg]:h-[13px] [&_svg]:opacity-60 [&_svg]:shrink-0"
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 2L2 7l10 5 10-5-10-5z" />
                          <path d="M2 17l10 5 10-5" />
                          <path d="M2 12l10 5 10-5" />
                        </svg>
                        Painel Admin
                      </Link>
                      <div className="h-px bg-border my-1" />
                    </>
                  )}

                  <form action={logoutAction}>
                    <button
                      type="submit"
                      className="flex items-center gap-2 w-full px-2.5 py-[7px] rounded-md text-xs max-sm:min-h-10 text-muted-foreground bg-transparent border-none cursor-pointer text-left transition-colors hover:bg-rose-500/10 hover:text-rose-400 [&_svg]:w-[13px] [&_svg]:h-[13px] [&_svg]:opacity-60 [&_svg]:shrink-0"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                        <polyline points="16 17 21 12 16 7" />
                        <line x1="21" y1="12" x2="9" y2="12" />
                      </svg>
                      Sair
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={() => setShowLogin(true)}
            className="flex items-center h-[30px] max-sm:h-9 px-3 rounded-md text-xs font-medium text-muted-foreground bg-transparent border border-border cursor-pointer transition-colors hover:text-foreground hover:border-border/60"
          >
            Entrar
          </button>
        )}
      </div>

      <LoginModal open={showLogin} onClose={() => setShowLogin(false)} />
    </header>
  )
}
