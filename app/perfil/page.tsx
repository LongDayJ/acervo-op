import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import { apiRequest } from '@/lib/api'
import { getCampanhas, getFichas } from '@/lib/data'
import { getTema } from '@/lib/tema-atual'
import FichaAvatarImg from '@/components/ficha/FichaAvatarImg'
import { NomeEditor } from '@/components/nome-editor'
import { TrocaSenhaForm } from '@/components/troca-senha-form'
import { TemaSeletor } from '@/components/tema-seletor'
import { badgeCls, btnPrimary, cardCls, secaoTitulo } from '@/components/ui-classes'

export const metadata = { title: 'Perfil' }

export const dynamic = 'force-dynamic'

const FICHAS_RECENTES = 6
const cartaoLink = `${cardCls} transition-colors hover:border-primary/60 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`

export default async function PerfilPage() {
  const session = await getSession()
  if (!session) redirect('/login?redirect=/perfil')

  const [fichas, campanhas, conta, tema] = await Promise.all([
    getFichas().catch(() => []),
    getCampanhas().catch(() => []),
    apiRequest<{ createdAt: string }>('/auth/account'),
    getTema(session.id),
  ])
  const recentes = [...fichas].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, FICHAS_RECENTES)
  const nomeCampanha = new Map(campanhas.map((c) => [c.id, c.nome]))
  const resumo = [
    { rotulo: 'fichas', valor: fichas.length, href: '/fichas' },
    { rotulo: 'campanhas', valor: campanhas.length, href: '/campanhas' },
    { rotulo: 'como mestre', valor: campanhas.filter((c) => c.papel === 'mestre').length, href: '/campanhas' },
  ]

  return (
    <main className="mx-auto max-w-[112rem] space-y-6 px-4 py-8">
      <h1 className="sr-only">Perfil</h1>

      <section className={`${cardCls} flex flex-wrap items-center gap-4`} aria-label="Dados da conta">
        <span aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xl font-bold text-primary-forte">
          {session.name.trim().slice(0, 2).toUpperCase()}
        </span>
        <div className="min-w-0 flex-[1_1_16rem]">
          <NomeEditor nome={session.name} />
          <p className="break-all text-sm text-muted-foreground">{session.email}</p>
          <p className="text-xs text-muted-foreground">
            {session.isAdmin ? 'Administrador' : 'Usuário'}
            {conta.ok && ` · Membro desde ${new Date(conta.data.createdAt).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}`}
          </p>
        </div>
        <ul className="flex gap-2">
          {resumo.map((r) => (
            <li key={r.rotulo}>
              <Link href={r.href} className={`${cartaoLink} block min-w-24 text-center`}>
                <span className="block text-2xl font-bold text-foreground">{r.valor}</span>
                <span className="block text-xs text-muted-foreground">{r.rotulo}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-8">
          <section className="flex flex-1 flex-col gap-3">
            <div className="flex min-h-10 flex-wrap items-center justify-between gap-2">
              <h2 className={secaoTitulo}>Continuar jogando</h2>
              <Link href="/fichas/nova" className={btnPrimary}>+ Criar agente</Link>
            </div>
            <div className={`${cardCls} flex-1 space-y-4`}>
              {recentes.length === 0 ? (
                <p className={`${cardCls} border-dashed text-sm text-muted-foreground`}>Nenhuma ficha ainda.</p>
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2">
                  {recentes.map((f) => (
                    <li key={f.id}>
                      <Link href={`/fichas/${f.codigo}`} className={`${cartaoLink} flex items-center gap-3`}>
                        <FichaAvatarImg fichaId={f.id} temAvatar={f.temAvatar} nome={f.nome} size={56} />
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-foreground">{f.nome ?? '—'}</span>
                          <span className="block truncate text-sm text-muted-foreground">
                            {f.classe ?? 'Classe indefinida'}
                            {f.nex != null ? ` · NEX ${f.nex}%` : ''}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {f.campanhaId === null ? 'Avulsa' : nomeCampanha.get(f.campanhaId) ?? 'Campanha'}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex min-h-10 flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">Minhas campanhas</h2>
                <Link href="/campanhas?nova=1" className={btnPrimary}>+ Criar ou entrar</Link>
              </div>
              {campanhas.length === 0 ? (
                <p className={`${cardCls} border-dashed text-sm text-muted-foreground`}>Você ainda não participa de nenhuma campanha.</p>
              ) : (
                <ul className="grid gap-3">
                  {campanhas.map((c) => (
                    <li key={c.id}>
                      <Link href={`/campanhas/${c.codigo}`} className={`${cartaoLink} flex items-center justify-between gap-4`}>
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-foreground">{c.nome}</span>
                          {c.descricao && <span className="block truncate text-sm text-muted-foreground">{c.descricao}</span>}
                        </span>
                        <span className="flex shrink-0 flex-col items-end gap-1 text-xs text-muted-foreground">
                          <span className={badgeCls}>{c.papel === 'mestre' ? 'Mestre' : 'Jogador'}</span>
                          <span>{c.totalJogadores} {c.totalJogadores === 1 ? 'jogador' : 'jogadores'}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-8">
          <section id="seguranca" className="flex flex-1 scroll-mt-20 flex-col gap-3">
            <h2 className={`${secaoTitulo} flex min-h-10 items-center`}>Segurança</h2>
            <div className={`${cardCls} flex-1 space-y-4`}>
              <h3 className="text-sm font-semibold text-foreground">Trocar senha</h3>
              <TrocaSenhaForm pedirAtual={!session.mustChangePassword} />
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-8">
          <section className="flex flex-1 flex-col gap-3">
            <h2 className={`${secaoTitulo} flex min-h-10 items-center`}>Aparência</h2>
            <div className={`${cardCls} flex-1 space-y-3`}>
              <TemaSeletor atual={tema} />
              <p className="text-xs text-muted-foreground">Claro ou escuro continua no botão do topo.</p>
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}
