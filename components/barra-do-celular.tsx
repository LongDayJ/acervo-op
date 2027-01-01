'use client'

import { useEffect, useRef, useState, type MouseEvent } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Compass, FileText, House, LibraryBig, Search, X } from 'lucide-react'
import { BarraDePe, type ItemDaBarra } from '@/components/barra-de-pe'
import { ABRIR_BUSCA } from '@/components/global-search'
import { ICONE_DA_SECAO } from '@/components/icones-de-secao'
import { cn } from '@/lib/utils'

const SECOES: ReadonlyArray<{ href: keyof typeof ICONE_DA_SECAO; nome: string }> = [
  { href: '/rituais', nome: 'Rituais' },
  { href: '/poderes', nome: 'Poderes' },
  { href: '/trilhas', nome: 'Trilhas' },
  { href: '/origens', nome: 'Origens' },
  { href: '/armas', nome: 'Armas' },
  { href: '/equipamentos', nome: 'Equipamentos' },
  { href: '/modificacoes', nome: 'Modificações' },
  { href: '/ameacas', nome: 'Ameaças' },
]

type Id = 'inicio' | 'fichas' | 'campanhas' | 'acervo' | 'buscar'

const ITENS: ReadonlyArray<ItemDaBarra<Id> & { href?: string; soLogado?: boolean }> = [
  { id: 'inicio', nome: 'Início', Icone: House, href: '/' },
  { id: 'fichas', nome: 'Fichas', Icone: FileText, href: '/fichas', soLogado: true },
  { id: 'campanhas', nome: 'Campanhas', Icone: Compass, href: '/campanhas', soLogado: true },
  { id: 'acervo', nome: 'Acervo', Icone: LibraryBig },
  { id: 'buscar', nome: 'Buscar', Icone: Search },
]

const dentroDe = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`)

function itemDaRota(pathname: string): Id | null {
  if (pathname === '/') return 'inicio'
  if (dentroDe(pathname, '/fichas')) return 'fichas'
  if (dentroDe(pathname, '/campanhas')) return 'campanhas'
  return SECOES.some((s) => dentroDe(pathname, s.href)) ? 'acervo' : null
}

const foco = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'

/** Navegação do celular, no alcance do polegar. Na tela larga quem navega é a barra de seções. */
export function BarraDoCelular({ logado }: { logado: boolean }) {
  const pathname = usePathname()
  const [acervoAberto, setAcervoAberto] = useState(false)
  /** Item tocado, até a página nova abrir: a resposta ao toque não espera a rede. */
  const [indoPara, setIndoPara] = useState<Id | null>(null)
  const caixa = useRef<HTMLElement>(null)
  const botaoAcervo = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    setIndoPara(null)
    setAcervoAberto(false)
  }, [pathname])

  useEffect(() => {
    if (!acervoAberto) return
    const voltou = () => setAcervoAberto(false)
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      fechar()
      botaoAcervo.current?.focus()
    }
    window.addEventListener('popstate', voltou)
    document.addEventListener('keydown', tecla)
    return () => {
      window.removeEventListener('popstate', voltou)
      document.removeEventListener('keydown', tecla)
    }
  }, [acervoAberto])

  /** O painel ocupa um lugar no histórico: o voltar do celular fecha o painel, não a página. */
  function abrir() {
    window.history.pushState({ ...window.history.state }, '')
    setAcervoAberto(true)
  }

  function fechar() {
    setAcervoAberto(false)
    window.history.back()
  }

  /** Com o painel aberto os links usam `replace`: a página nova fica no lugar dele no histórico. */
  function aoNavegar(e: MouseEvent, href: string, id: Id) {
    const jaEstaAqui = pathname === href && window.location.search === ''
    if (acervoAberto && jaEstaAqui) {
      e.preventDefault()
      fechar()
      return
    }
    setAcervoAberto(false)
    if (pathname !== href) setIndoPara(id)
  }

  const itens = ITENS.filter((i) => logado || !i.soLogado)
  const daRota = itemDaRota(pathname)
  const ativo = acervoAberto ? 'acervo' : (indoPara ?? daRota)

  return (
    <nav ref={caixa} aria-label="Navegação principal" className="barra-do-celular barra-do-site sm:hidden print:hidden">
      {acervoAberto && (
        <>
          <div aria-hidden="true" onClick={fechar} className="fixed inset-0 z-[55] bg-black/60" />
          <div id="painel-acervo" className="fixed inset-x-0 bottom-0 z-[56] max-h-[85dvh] overflow-y-auto rounded-t-2xl border-t border-border bg-card px-4 pb-32 pt-2">
            <div className="mb-1 flex items-center justify-between">
              <p className="font-titulo text-xl font-bold text-foreground">Acervo</p>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => {
                  fechar()
                  botaoAcervo.current?.focus()
                }}
                className={cn('-mr-3 flex size-11 items-center justify-center rounded-lg text-muted-foreground active:bg-accent', foco)}
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>
            <ul className="grid grid-cols-2 gap-2">
              {SECOES.map(({ href, nome }) => {
                const aqui = dentroDe(pathname, href)
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      replace
                      aria-current={aqui ? 'page' : undefined}
                      onClick={(e) => aoNavegar(e, href, 'acervo')}
                      className={cn('flex min-h-13 items-center gap-2.5 rounded-lg border border-border px-2.5 text-sm font-semibold text-foreground active:bg-accent [&_svg]:size-7 [&_svg]:shrink-0', aqui ? 'border-primary bg-primary/15 [&_svg]:text-primary' : '[&_svg]:text-muted-foreground', foco)}
                    >
                      {ICONE_DA_SECAO[href]}
                      <span className="min-w-0 truncate">{nome}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        </>
      )}

      <BarraDePe itens={itens} ativo={ativo}>
        {({ id, href }, conteudo, classe) =>
          href ? (
            <Link href={href} replace={acervoAberto} aria-current={id === daRota ? 'page' : undefined} onClick={(e) => aoNavegar(e, href, id)} className={classe}>
              {conteudo}
            </Link>
          ) : id === 'acervo' ? (
            <button
              ref={botaoAcervo}
              type="button"
              aria-expanded={acervoAberto}
              aria-controls={acervoAberto ? 'painel-acervo' : undefined}
              onClick={acervoAberto ? fechar : abrir}
              className={classe}
            >
              {conteudo}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (acervoAberto) fechar()
                window.dispatchEvent(new Event(ABRIR_BUSCA))
              }}
              className={classe}
            >
              {conteudo}
            </button>
          )
        }
      </BarraDePe>
    </nav>
  )
}
