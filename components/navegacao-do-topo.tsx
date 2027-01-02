'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronDown, Compass, FileText, LibraryBig } from 'lucide-react'
import { dentroDe, ICONE_DA_SECAO, SECOES_DO_ACERVO } from '@/components/icones-de-secao'
import { cn } from '@/lib/utils'

const DA_MESA = [
  { href: '/fichas', nome: 'Fichas', icone: <FileText aria-hidden="true" /> },
  { href: '/campanhas', nome: 'Campanhas', icone: <Compass aria-hidden="true" /> },
]

const foco = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'

const classeDoItem = (ativo: boolean) =>
  cn(
    'flex h-full items-center gap-1.5 whitespace-nowrap border-b-2 px-2.5 text-[13px] no-underline transition-colors duration-150 [&_svg]:size-4 [&_svg]:shrink-0',
    ativo
      ? 'border-primary bg-primary/10 font-bold text-foreground [&_svg]:text-primary'
      : 'border-transparent font-medium text-muted-foreground hover:bg-accent/60 hover:text-foreground',
    foco,
  )

/** Seções na linha do cabeçalho: o acervo primeiro, depois fichas e campanhas. No celular quem navega é a barra de baixo. */
export function NavegacaoDoTopo({ logado }: { logado: boolean }) {
  const pathname = usePathname()
  const [aberto, setAberto] = useState(false)
  const caixa = useRef<HTMLDivElement>(null)
  const botao = useRef<HTMLButtonElement>(null)
  const secaoAberta = SECOES_DO_ACERVO.find((s) => dentroDe(pathname, s.href))

  useEffect(() => setAberto(false), [pathname])

  useEffect(() => {
    if (!aberto) return
    const fora = (e: PointerEvent) => {
      if (!caixa.current?.contains(e.target as Node)) setAberto(false)
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setAberto(false)
      botao.current?.focus()
    }
    document.addEventListener('pointerdown', fora)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('pointerdown', fora)
      document.removeEventListener('keydown', tecla)
    }
  }, [aberto])

  return (
    <nav aria-label="Navegação de seções" className="mr-auto flex h-full items-stretch max-sm:hidden">
      {/* Onde as oito seções não cabem, elas vão para um painel. */}
      <div
        ref={caixa}
        onBlur={(e) => {
          if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setAberto(false)
        }}
        className="barra-larga:hidden"
      >
        <button
          ref={botao}
          type="button"
          aria-expanded={aberto}
          aria-controls={aberto ? 'painel-do-acervo' : undefined}
          onClick={() => setAberto((v) => !v)}
          className={cn(classeDoItem(secaoAberta !== undefined), 'cursor-pointer')}
        >
          {secaoAberta ? ICONE_DA_SECAO[secaoAberta.href] : <LibraryBig aria-hidden="true" />}
          <span>
            Acervo{secaoAberta && <span className="max-md:hidden">: {secaoAberta.nome}</span>}
          </span>
          <ChevronDown aria-hidden="true" className={cn('transition-transform', aberto && 'rotate-180')} />
        </button>
        {aberto && (
          <ul id="painel-do-acervo" className="absolute inset-x-0 top-full grid max-h-[calc(100dvh-52px)] grid-cols-2 gap-2 overflow-y-auto border-b border-border bg-card px-5 py-4 shadow-lg md:grid-cols-4">
            {SECOES_DO_ACERVO.map(({ href, nome }) => {
              const aqui = secaoAberta?.href === href
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={aqui ? 'page' : undefined}
                    onClick={() => setAberto(false)}
                    className={cn(
                      'flex min-h-13 items-center gap-3 rounded-lg border px-3 text-sm font-semibold text-foreground no-underline transition-colors hover:border-primary hover:bg-accent [&_svg]:size-6 [&_svg]:shrink-0',
                      aqui ? 'border-primary bg-primary/10 [&_svg]:text-primary' : 'border-border [&_svg]:text-muted-foreground',
                      foco,
                    )}
                  >
                    {ICONE_DA_SECAO[href]}
                    {nome}
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="hidden items-stretch barra-larga:flex">
        <span id="nome-do-acervo" className="flex items-center border-b-2 border-transparent pr-2 font-titulo text-sm font-bold text-foreground">
          Acervo
        </span>
        <ul aria-labelledby="nome-do-acervo" className="flex items-stretch">
          {SECOES_DO_ACERVO.map(({ href, nome }) => {
            const aqui = secaoAberta?.href === href
            return (
              <li key={href}>
                <Link href={href} aria-current={aqui ? 'page' : undefined} className={classeDoItem(aqui)}>
                  {ICONE_DA_SECAO[href]}
                  {nome}
                </Link>
              </li>
            )
          })}
        </ul>
      </div>

      {logado && (
        <ul className="flex items-stretch before:mx-2 before:h-6 before:w-px before:self-center before:bg-border">
          {DA_MESA.map(({ href, nome, icone }) => {
            const aqui = dentroDe(pathname, href)
            return (
              <li key={href}>
                <Link href={href} aria-current={aqui ? 'page' : undefined} className={classeDoItem(aqui)}>
                  {icone}
                  {nome}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </nav>
  )
}
