import { Suspense, type ReactNode } from 'react'
import Link from 'next/link'
import { getSession } from '@/lib/session'
import { getCampanhas, getFichas } from '@/lib/data'
import { getTotais, type Totais } from '@/lib/totais'
import type { CampanhaResumo, FichaListItem } from '@/lib/types'
import FichaAvatarImg from '@/components/ficha/FichaAvatarImg'
import IconeDaClasse from '@/components/icone-da-classe'
import { ICONE_DA_SECAO } from '@/components/icones-de-secao'
import { corDaClasse, secaoTitulo } from '@/components/ui-classes'
import { cn } from '@/lib/utils'

export const dynamic = 'force-dynamic'

const ELEMENTOS = ['Sangue', 'Morte', 'Conhecimento', 'Energia', 'Medo'] as const

const ACERVO: ReadonlyArray<{ href: keyof typeof ICONE_DA_SECAO; nome: string; total: Exclude<keyof Totais, 'rituaisPorElemento'> }> = [
  { href: '/rituais', nome: 'Rituais', total: 'rituais' },
  { href: '/poderes', nome: 'Poderes', total: 'poderes' },
  { href: '/trilhas', nome: 'Trilhas', total: 'trilhas' },
  { href: '/origens', nome: 'Origens', total: 'origens' },
  { href: '/armas', nome: 'Armas', total: 'armas' },
  { href: '/equipamentos', nome: 'Equipamentos', total: 'equipamentos' },
  { href: '/modificacoes', nome: 'Modificações e maldições', total: 'modificacoes' },
  { href: '/ameacas', nome: 'Ameaças', total: 'ameacas' },
]

/** As mais recentes; o resto fica em /fichas. */
const MAXIMO_DE_FICHAS = 8

const foco = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'
const linha = `flex min-h-11 items-center gap-3 border-b border-border/60 px-2 text-[15px] transition-colors hover:bg-accent ${foco}`

/** Número que chega depois da página: a contagem não pode atrasar as fichas. */
async function Total({ de, depois = '' }: { de: (t: Totais) => number | undefined; depois?: string }) {
  const totais = await getTotais()
  const valor = totais && de(totais)
  return valor == null ? null : <>{valor + depois}</>
}

function Faixa({ comTotais, className }: { comTotais: boolean; className?: string }) {
  return (
    <nav aria-label="Rituais por elemento" className={className}>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5 lg:gap-6">
        {ELEMENTOS.map((nome) => {
          const arquivo = nome.toLowerCase()
          const mascara = `url(/elementos/${arquivo}-384.webp) center / contain no-repeat`
          return (
            <li key={nome} className="max-sm:last:col-span-2">
              {/* A mesma textura dos cartões de ritual, aqui em imagem. O véu garante a leitura sobre a parte clara. */}
              <Link
                href={`/rituais?elementos=${nome}`}
                className="group relative isolate flex h-full items-center gap-2.5 overflow-hidden rounded-lg border border-white/20 bg-neutral-900 p-2.5 text-white transition-colors hover:border-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:flex-col sm:justify-center sm:gap-4 sm:px-2 sm:py-6 sm:text-center lg:py-8"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 -z-10 bg-cover bg-center transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none"
                  style={{ backgroundImage: `linear-gradient(rgb(0 0 0 / 0.1), rgb(0 0 0 / 0.55)), url(/elementos/${arquivo}-fundo.webp)` }}
                />
                <span aria-hidden="true" className="h-10 w-10 shrink-0 bg-current sm:h-20 sm:w-20 lg:h-32 lg:w-32" style={{ mask: mascara, WebkitMask: mascara }} />
                <span className="min-w-0">
                  <span className="block font-titulo text-lg font-bold sm:text-xl leading-tight lg:text-3xl">{nome}</span>
                  {/* Altura fixa: o quadro não cresce quando o número chega. */}
                  {comTotais && (
                    <span className="block h-5 text-sm tabular-nums">
                      <Suspense>
                        <Total de={(t) => t.rituaisPorElemento[nome]} depois=" rituais" />
                      </Suspense>
                    </span>
                  )}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function Secao({ titulo, acao, children }: { titulo: string; acao?: { href: string; texto: string }; children: ReactNode }) {
  return (
    <section>
      <div className="flex min-h-11 items-center justify-between gap-3 border-b border-border">
        <h2 className={secaoTitulo}>{titulo}</h2>
        {acao && (
          <Link href={acao.href} className={`flex min-h-11 items-center rounded px-2 text-[15px] font-medium text-primary hover:underline ${foco}`}>
            {acao.texto}
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}

const Aviso = ({ children }: { children: ReactNode }) => <p className="px-2 py-3 text-[15px] text-muted-foreground">{children}</p>

function Fichas({ fichas }: { fichas: FichaListItem[] | null }) {
  const recentes = fichas ? [...fichas].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)).slice(0, MAXIMO_DE_FICHAS) : []
  return (
    <Secao titulo="Fichas" acao={{ href: '/fichas/nova', texto: 'Criar agente' }}>
      {fichas === null && <Aviso>Não deu para carregar as fichas. Recarregue a página.</Aviso>}
      {fichas?.length === 0 && <Aviso>Você ainda não tem agentes.</Aviso>}
      <ul>
        {recentes.map((f) => (
          <li key={f.id}>
            <Link href={`/fichas/${f.codigo}`} className={linha}>
              <FichaAvatarImg fichaId={f.id} temAvatar={f.temAvatar} nome={f.nome} size={36} />
              <span className="min-w-0 flex-1 truncate font-semibold">{f.nome ?? 'Sem nome'}</span>
              <span className={cn('flex shrink-0 items-center gap-2 sm:w-36', corDaClasse(f.classe).texto)}>
                <IconeDaClasse classe={f.classe} className="size-[22px] shrink-0" />
                {/* No celular sobra pouco para o nome do agente: fica só o ícone. */}
                <span className={cn(f.classe && 'max-sm:sr-only')}>{f.classe ?? 'Sem classe'}</span>
              </span>
              <span className="w-16 shrink-0 text-right tabular-nums">{f.nex != null && `NEX ${f.nex}%`}</span>
              <span className="w-14 shrink-0 text-right tabular-nums text-muted-foreground max-sm:hidden">
                {new Date(f.updatedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {fichas && fichas.length > MAXIMO_DE_FICHAS && (
        <Link href="/fichas" className={`${linha} text-primary`}>
          Ver as {fichas.length} fichas
        </Link>
      )}
    </Secao>
  )
}

function Campanhas({ campanhas }: { campanhas: CampanhaResumo[] | null }) {
  return (
    <Secao titulo="Campanhas" acao={{ href: '/campanhas', texto: 'Criar ou entrar' }}>
      {campanhas === null && <Aviso>Não deu para carregar as campanhas. Recarregue a página.</Aviso>}
      {campanhas?.length === 0 && <Aviso>Você ainda não está em uma campanha.</Aviso>}
      <ul>
        {campanhas?.map((c) => (
          <li key={c.id}>
            <Link href={`/campanhas/${c.codigo}`} className={linha}>
              <span className="min-w-0 flex-1 truncate font-semibold">{c.nome}</span>
              <span className="shrink-0 text-muted-foreground">{c.papel === 'mestre' ? 'Você mestra' : 'Você joga'}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Secao>
  )
}

function Acervo({ comTotais }: { comTotais: boolean }) {
  return (
    <Secao titulo="Acervo">
      <ul className="grid gap-x-6 sm:grid-cols-2">
        {ACERVO.map(({ href, nome, total }) => (
          <li key={href}>
            <Link href={href} className={`group ${linha}`}>
              <span className="shrink-0 text-muted-foreground group-hover:text-primary [&_svg]:size-[26px]">{ICONE_DA_SECAO[href]}</span>
              <span className="min-w-0 flex-1 font-semibold">{nome}</span>
              <span className="shrink-0 tabular-nums text-muted-foreground">
                {comTotais && (
                  <Suspense>
                    <Total de={(t) => t[total]} />
                  </Suspense>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Secao>
  )
}

export default async function HomePage() {
  const session = await getSession()
  // A página abre mesmo se uma das listas falhar.
  const [fichas, campanhas] = session ? await Promise.all([getFichas().catch(() => null), getCampanhas().catch(() => null)]) : [null, null]

  return (
    <main className="space-y-8 px-4 py-4 sm:py-6">
      <h1 className="sr-only">Acervo Paranormal</h1>
      <Faixa comTotais={session !== null} className={session ? 'max-sm:hidden' : undefined} />

      {session ? (
        // Cinco colunas, as mesmas da faixa: as bordas das seções caem na borda dos quadros.
        <div className="grid grid-cols-1 items-start gap-y-8 lg:grid-cols-5 lg:gap-x-6">
          <div className="lg:col-span-3">
            <Fichas fichas={fichas} />
          </div>
          <div className="space-y-8 lg:col-span-2">
            <Campanhas campanhas={campanhas} />
            {/* No celular as fichas vêm antes. Duas cópias, e não `order`: a ordem do teclado acompanha a da tela. */}
            <Faixa comTotais className="sm:hidden" />
            <Acervo comTotais />
          </div>
        </div>
      ) : (
        <Acervo comTotais={false} />
      )}
    </main>
  )
}
