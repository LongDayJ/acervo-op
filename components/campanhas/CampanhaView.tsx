'use client'

import { useEffect, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  atualizarCampanha,
  desligarCodigoConvite,
  excluirCampanha,
  gerarCodigoConvite,
  removerMembro,
  sairDaCampanha,
  transferirMestria,
} from '@/actions/campanhas'
import { clonarFicha, criarFichaNaCampanha } from '@/actions/fichas'
import FichaAvatarImg from '@/components/ficha/FichaAvatarImg'
import { useConfirmacao } from '@/components/ConfirmDialog'
import { badgeCls, btnDanger, btnGhost, btnPrimary, cardCls, inputCls, secaoTitulo } from '@/components/ui-classes'
import type { ActionResult } from '@/lib/api'
import type { CampanhaDetalhe, FichaCampanhaItem, FichaListItem } from '@/lib/types'

interface Props {
  campanha: CampanhaDetalhe
  fichas: FichaCampanhaItem[]
  /** Fichas do usuario logado (todas), para trazer uma para a campanha. */
  minhasFichas: FichaListItem[]
  userId: number
}

export default function CampanhaView({ campanha, fichas, minhasFichas, userId }: Props) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [erro, setErro] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  const ehMestre = campanha.papel === 'mestre'
  const codigo = campanha.codigoConvite ?? null
  const { pedir, dialogo } = useConfirmacao()

  // Feedback de sucesso some sozinho (nao exige acao do usuario).
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), 4000)
    return () => clearTimeout(t)
  }, [aviso])

  /** Executa uma action, mostra o erro se houver e atualiza a pagina no sucesso. */
  function rodar<T>(acao: () => Promise<ActionResult<T>>, aposSucesso?: (data: T) => void) {
    setErro(null)
    setAviso(null)
    startTransition(async () => {
      const res = await acao()
      if (!res.ok) return setErro(res.error)
      if (aposSucesso) aposSucesso(res.data)
      else router.refresh()
    })
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <div>
        <Link href="/campanhas" className="inline-flex min-h-8 items-center text-sm text-muted-foreground hover:text-foreground">
          ← Campanhas
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="min-w-0 break-words text-2xl font-bold text-foreground">{campanha.nome}</h1>
          <span className={badgeCls}>{ehMestre ? 'Você é o mestre' : 'Jogador'}</span>
        </div>
        {campanha.descricao && (
          <p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted-foreground">{campanha.descricao}</p>
        )}
      </div>

      {ehMestre && (
        <ConviteRapido campanha={campanha} codigo={codigo} pending={pending} rodar={rodar} onAviso={setAviso} onErro={setErro} />
      )}

      {erro && (
        <p role="alert" className="rounded border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {erro}
        </p>
      )}
      {/* Toast fixo: nao desloca o layout (Doherty: resposta imediata e discreta). */}
      {aviso && (
        <p
          role="status"
          className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-border bg-card px-4 py-2 text-sm text-foreground shadow-lg"
        >
          ✓ {aviso}
        </p>
      )}

      <FichasSecao
        campanha={campanha}
        fichas={fichas}
        minhasFichas={minhasFichas}
        ehMestre={ehMestre}
        pending={pending}
        rodar={rodar}
      />

      <MembrosSecao
        campanha={campanha}
        userId={userId}
        ehMestre={ehMestre}
        pending={pending}
        rodar={rodar}
        pedir={pedir}
      />

      {ehMestre ? (
        <ConfigMestre campanha={campanha} codigo={codigo} pending={pending} rodar={rodar} pedir={pedir} />
      ) : (
        <SairSecao campanhaId={campanha.id} pending={pending} rodar={rodar} pedir={pedir} />
      )}
      {dialogo}
    </main>
  )
}

type Rodar = <T>(acao: () => Promise<ActionResult<T>>, aposSucesso?: (data: T) => void) => void
type Pedir = ReturnType<typeof useConfirmacao>['pedir']

// ——— Convite rapido (tarefa mais frequente do mestre, fica no topo) ———

function ConviteRapido({
  campanha,
  codigo,
  pending,
  rodar,
  onAviso,
  onErro,
}: {
  campanha: CampanhaDetalhe
  codigo: string | null
  pending: boolean
  rodar: Rodar
  onAviso: (msg: string | null) => void
  onErro: (msg: string | null) => void
}) {
  async function copiar(texto: string, rotulo: string) {
    try {
      await navigator.clipboard.writeText(texto)
      onErro(null)
      onAviso(`${rotulo} copiado`)
    } catch {
      onAviso(null)
      onErro('Não foi possível copiar. Selecione e copie manualmente.')
    }
  }

  if (!codigo) {
    return (
      <div className={`${cardCls} flex flex-wrap items-center justify-between gap-3`}>
        <p className="text-sm text-muted-foreground">Os convites estão desligados. Ninguém novo consegue entrar.</p>
        <button type="button" disabled={pending} className={btnPrimary} onClick={() => rodar(() => gerarCodigoConvite(campanha.id))}>
          Ativar convites
        </button>
      </div>
    )
  }

  return (
    <div className={`${cardCls} flex flex-wrap items-center justify-between gap-3`}>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Convidar jogadores</p>
        <code className="mt-1 block break-all text-sm text-foreground">{codigo}</code>
      </div>
      <div className="flex flex-wrap gap-2">
        {/* O link usa window.location, so existe no cliente: monta no clique (evita hydration mismatch). */}
        <button type="button" className={btnPrimary} onClick={() => copiar(`${window.location.origin}/convite/${codigo}`, 'Link')}>
          Copiar link
        </button>
        <button type="button" className={btnGhost} onClick={() => copiar(codigo, 'Código')}>
          Copiar código
        </button>
      </div>
    </div>
  )
}

// ——— Fichas ———

function FichasSecao({
  campanha,
  fichas,
  minhasFichas,
  ehMestre,
  pending,
  rodar,
}: {
  campanha: CampanhaDetalhe
  fichas: FichaCampanhaItem[]
  minhasFichas: FichaListItem[]
  ehMestre: boolean
  pending: boolean
  rodar: Rodar
}) {
  const router = useRouter()
  const [novoNome, setNovoNome] = useState('')
  const [fichaTrazer, setFichaTrazer] = useState('')

  // Fichas que ainda nao estao nesta campanha.
  const trazíveis = minhasFichas.filter((f) => f.campanhaId !== campanha.id)

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={secaoTitulo}>
          Fichas <span className="text-sm font-normal text-muted-foreground">({fichas.length})</span>
        </h2>
        {/* Uma acao principal em destaque; as alternativas ficam recolhidas (Lei de Hick). */}
        <Link href={`/fichas/nova?campanha=${campanha.id}`} className={btnPrimary}>
          + Criar agente
        </Link>
      </div>

      {fichas.length === 0 ? (
        <div className={`${cardCls} border-dashed py-8 text-center`}>
          <p className="font-medium text-foreground">Nenhuma ficha nesta campanha ainda</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Crie um agente pelo passo a passo ou traga uma ficha que você já tem.
          </p>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {fichas.map((f) => (
            <li key={f.id} className="min-w-0">
              <Link
                href={`/fichas/${f.id}`}
                className={`${cardCls} flex min-h-20 min-w-0 items-center gap-3 transition-colors hover:border-primary/60 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
              >
                <FichaAvatarImg fichaId={f.id} temAvatar={f.temAvatar} nome={f.nome} size={56} />
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{f.nome ?? 'Sem nome'}</p>
                  <p className="truncate text-xs text-muted-foreground">{f.donoNome}</p>
                  {ehMestre && (
                    <p className="truncate text-xs text-muted-foreground">
                      {f.classe ?? 'Classe indefinida'}
                      {f.nex ? ` · NEX ${f.nex}%` : ''}
                      {f.mestrePodeEditar ? ' · edição liberada' : ''}
                    </p>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <details className={`${cardCls} group`}>
        <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between text-sm font-medium text-foreground">
          Outras formas de adicionar uma ficha
          <span aria-hidden className="text-muted-foreground transition-transform group-open:rotate-180">
            ▾
          </span>
        </summary>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault()
              rodar(
                () => criarFichaNaCampanha(campanha.id, novoNome.trim()),
                (ficha) => router.push(`/fichas/${ficha.id}`),
              )
            }}
          >
            <h3 className="text-sm font-semibold text-foreground">Ficha em branco</h3>
            <label className="block">
              <span className="sr-only">Nome do personagem</span>
              <input
                maxLength={255}
                value={novoNome}
                onChange={(e) => setNovoNome(e.target.value)}
                placeholder="Nome do personagem"
                className={`${inputCls} w-full`}
              />
            </label>
            <button type="submit" disabled={pending} className={btnGhost}>
              Criar em branco
            </button>
          </form>

          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (!fichaTrazer) return
              rodar(
                () => clonarFicha(Number(fichaTrazer), campanha.id),
                (ficha) => router.push(`/fichas/${ficha.id}`),
              )
            }}
          >
            <h3 className="text-sm font-semibold text-foreground">Trazer uma ficha existente</h3>
            <p className="text-xs text-muted-foreground">Cria uma cópia na campanha. A original não muda.</p>
            <select
              aria-label="Ficha para copiar"
              value={fichaTrazer}
              onChange={(e) => setFichaTrazer(e.target.value)}
              className={`${inputCls} w-full`}
              disabled={trazíveis.length === 0}
            >
              <option value="">{trazíveis.length === 0 ? 'Nenhuma ficha disponível' : 'Escolha a ficha'}</option>
              {trazíveis.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nome ?? 'Sem nome'}
                  {f.classe ? ` — ${f.classe}` : ''}
                </option>
              ))}
            </select>
            <button type="submit" disabled={pending || !fichaTrazer} className={btnGhost}>
              Copiar para a campanha
            </button>
          </form>
        </div>
      </details>
    </section>
  )
}

// ——— Membros ———

function Inicial({ nome }: { nome: string }) {
  return (
    <span
      aria-hidden
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary"
    >
      {nome.trim().charAt(0).toUpperCase() || '?'}
    </span>
  )
}

function MembrosSecao({
  campanha,
  userId,
  ehMestre,
  pending,
  rodar,
  pedir,
}: {
  campanha: CampanhaDetalhe
  userId: number
  ehMestre: boolean
  pending: boolean
  rodar: Rodar
  pedir: Pedir
}) {
  return (
    <section className="space-y-3">
      <h2 className={secaoTitulo}>
        Participantes <span className="text-sm font-normal text-muted-foreground">({campanha.membros.length + 1})</span>
      </h2>
      <ul className={`${cardCls} divide-y divide-border p-0`}>
        <li className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
          <span className="flex min-w-0 items-center gap-3 text-foreground">
            <Inicial nome={campanha.mestre.nome} />
            <span className="truncate">
              {campanha.mestre.nome}
              {campanha.mestre.id === userId ? ' (você)' : ''}
            </span>
          </span>
          <span className={badgeCls}>Mestre</span>
        </li>

        {campanha.membros.map((m) => (
          <li key={m.userId} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
            <span className="flex min-w-0 items-center gap-3 text-foreground">
              <Inicial nome={m.nome} />
              <span className="truncate">
                {m.nome}
                {m.userId === userId ? ' (você)' : ''}
              </span>
            </span>
            {ehMestre && (
              <span className="flex gap-2">
                <button
                  type="button"
                  disabled={pending}
                  className={btnGhost}
                  onClick={() =>
                    pedir({
                      titulo: `Transferir a mestria para ${m.nome}?`,
                      texto: 'Você passa a ser jogador desta campanha.',
                      confirmar: 'Transferir',
                      aoConfirmar: () => rodar(() => transferirMestria(campanha.id, m.userId)),
                    })
                  }
                >
                  Transferir mestria
                </button>
                <button
                  type="button"
                  disabled={pending}
                  className={btnDanger}
                  onClick={() =>
                    pedir({
                      titulo: `Remover ${m.nome}?`,
                      texto: 'As fichas dele ficam com ele, fora da campanha.',
                      confirmar: 'Remover',
                      perigo: true,
                      aoConfirmar: () => rodar(() => removerMembro(campanha.id, m.userId)),
                    })
                  }
                >
                  Remover
                </button>
              </span>
            )}
          </li>
        ))}

        {campanha.membros.length === 0 && (
          <li className="px-4 py-3 text-sm text-muted-foreground">
            Nenhum jogador ainda.{ehMestre ? (campanha.codigoConvite ? ' Envie o link de convite acima.' : ' Ative os convites acima para chamar jogadores.') : ''}
          </li>
        )}
      </ul>
    </section>
  )
}

// ——— Configuracoes do mestre (recolhidas: uso raro, fora do caminho principal) ———

function Recolhivel({ titulo, perigo, children }: { titulo: string; perigo?: boolean; children: React.ReactNode }) {
  return (
    <details className={`${cardCls} group ${perigo ? 'border-destructive/40' : ''}`}>
      <summary
        className={`flex min-h-8 cursor-pointer list-none items-center justify-between text-sm font-semibold ${
          perigo ? 'text-destructive' : 'text-foreground'
        }`}
      >
        {titulo}
        <span aria-hidden className="text-muted-foreground transition-transform group-open:rotate-180">
          ▾
        </span>
      </summary>
      <div className="mt-3 space-y-2">{children}</div>
    </details>
  )
}

function ConfigMestre({
  campanha,
  codigo,
  pending,
  rodar,
  pedir,
}: {
  campanha: CampanhaDetalhe
  codigo: string | null
  pending: boolean
  rodar: Rodar
  pedir: Pedir
}) {
  const router = useRouter()
  const [nome, setNome] = useState(campanha.nome)
  const [descricao, setDescricao] = useState(campanha.descricao ?? '')
  const [confirmacao, setConfirmacao] = useState('')

  return (
    <section className="space-y-3">
      <h2 className={secaoTitulo}>Configurações</h2>

      <Recolhivel titulo="Dados da campanha">
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault()
            rodar(() => atualizarCampanha(campanha.id, { nome: nome.trim(), descricao: descricao.trim() }))
          }}
        >
          <label className="block text-xs text-muted-foreground">
            Nome
            <input
              required
              maxLength={255}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className={`${inputCls} mt-1 w-full`}
            />
          </label>
          <label className="block text-xs text-muted-foreground">
            Descrição
            <textarea
              maxLength={5000}
              rows={3}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              className={`${inputCls} mt-1 w-full resize-y`}
            />
          </label>
          <button type="submit" disabled={pending || !nome.trim()} className={btnPrimary}>
            Salvar
          </button>
        </form>
      </Recolhivel>

      <Recolhivel titulo="Gerenciar convite">
        {codigo ? (
          <>
            <p className="text-xs text-muted-foreground">
              Quem tiver o código ou o link entra na campanha. Se vazar, gere um novo: o antigo deixa de funcionar.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={pending}
                className={btnGhost}
                onClick={() =>
                  pedir({
                    titulo: 'Gerar um novo código?',
                    texto: 'O código e o link atuais deixam de funcionar.',
                    confirmar: 'Gerar novo código',
                    aoConfirmar: () => rodar(() => gerarCodigoConvite(campanha.id)),
                  })
                }
              >
                Gerar novo código
              </button>
              <button
                type="button"
                disabled={pending}
                className={btnDanger}
                onClick={() =>
                  pedir({
                    titulo: 'Desligar os convites?',
                    texto: 'Ninguém novo consegue entrar até você ativar de novo.',
                    confirmar: 'Desligar',
                    perigo: true,
                    aoConfirmar: () => rodar(() => desligarCodigoConvite(campanha.id)),
                  })
                }
              >
                Desligar convites
              </button>
            </div>
          </>
        ) : (
          <button type="button" disabled={pending} className={btnPrimary} onClick={() => rodar(() => gerarCodigoConvite(campanha.id))}>
            Ativar convites
          </button>
        )}
      </Recolhivel>

      <Recolhivel titulo="Apagar campanha" perigo>
        <p className="text-xs text-muted-foreground">
          As fichas dos jogadores não são apagadas: ficam com cada dono, fora da campanha. Para sair sem apagar,
          transfira a mestria antes.
        </p>
        <input
          value={confirmacao}
          onChange={(e) => setConfirmacao(e.target.value)}
          placeholder={`Digite "${campanha.nome}" para confirmar`}
          className={`${inputCls} w-full`}
          aria-label="Confirmação do nome da campanha"
        />
        <button
          type="button"
          disabled={pending || confirmacao !== campanha.nome}
          className={btnDanger}
          onClick={() => rodar(() => excluirCampanha(campanha.id), () => router.push('/campanhas'))}
        >
          Apagar campanha
        </button>
      </Recolhivel>
    </section>
  )
}

// ——— Sair (jogador) ———

function SairSecao({
  campanhaId,
  pending,
  rodar,
  pedir,
}: {
  campanhaId: number
  pending: boolean
  rodar: Rodar
  pedir: Pedir
}) {
  const router = useRouter()
  const [aberto, setAberto] = useState(false)
  const [fichas, setFichas] = useState<'manter' | 'excluir'>('manter')

  function sair() {
    rodar(() => sairDaCampanha(campanhaId, fichas), () => router.push('/campanhas'))
  }

  return (
    <section className={`${cardCls} space-y-2`}>
      <h2 className="text-sm font-semibold text-foreground">Sair da campanha</h2>
      {!aberto ? (
        <button type="button" className={btnDanger} onClick={() => setAberto(true)}>
          Sair da campanha
        </button>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (fichas === 'excluir') {
              pedir({
                titulo: 'Excluir as suas fichas desta campanha?',
                texto: 'Isso não pode ser desfeito.',
                confirmar: 'Excluir e sair',
                perigo: true,
                aoConfirmar: sair,
              })
              return
            }
            sair()
          }}
        >
          <fieldset className="space-y-1 border-0 p-0">
            <legend className="mb-1 text-xs text-muted-foreground">O que fazer com as suas fichas nesta campanha?</legend>
            <label className="flex min-h-10 items-center gap-2 text-sm text-foreground">
              <input type="radio" name="fichas" checked={fichas === 'manter'} onChange={() => setFichas('manter')} />
              Manter as cópias (ficam como fichas avulsas)
            </label>
            <label className="flex min-h-10 items-center gap-2 text-sm text-foreground">
              <input type="radio" name="fichas" checked={fichas === 'excluir'} onChange={() => setFichas('excluir')} />
              Excluir as cópias
            </label>
          </fieldset>
          <div className="flex gap-2">
            <button type="submit" disabled={pending} className={btnDanger}>
              Confirmar saída
            </button>
            <button type="button" className={btnGhost} onClick={() => setAberto(false)}>
              Cancelar
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
