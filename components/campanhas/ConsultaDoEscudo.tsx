'use client'

import { useCallback, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import Link from 'next/link'
import { flushSync } from 'react-dom'
import { GiBrokenWall, GiCrossedSwords, GiDiceTwentyFacesTwenty, GiHeartBeats, GiScreaming, GiTargeting } from './desenhos-do-escudo'
import type { IconType } from 'react-icons'
import { SelosDaCondicao } from '@/components/ficha/GradeDeCondicoes'
import IconeDeTipo from '@/components/ficha/IconeDeTipo'
import { inputCls, secaoTitulo } from '@/components/ui-classes'
import { combinaFala, normalizar } from '@/lib/busca'
import { condicoesJuntas, selosDaCondicao } from '@/lib/condicoes-efeitos'
import { ACOES, ARMAS, GRUPOS_DE_ACAO, OBJETOS, SITUACOES_NO_ATAQUE, TABELAS } from '@/lib/regras-rapidas'
import type { CondicaoCatalogo } from '@/lib/types'
import { cn } from '@/lib/utils'
import EscadasDeCondicao from './EscadasDeCondicao'
import { Acoes, IconeDaAcao, Objetos, Situacoes, Tabela } from './RegrasDoEscudo'
import TextoComLigacoes, { LigacoesDoEscudo, ligacaoCls } from './TextoComLigacoes'

const ITENS = [
  { id: 'dificuldade', titulo: 'Dificuldade e testes estendidos', dica: 'DT 5 a 35; 3, 5 ou 7 sucessos', Icone: GiDiceTwentyFacesTwenty },
  { id: 'acoes', titulo: 'Ações do turno', dica: 'Manobras, reações, investida', Icone: GiCrossedSwords },
  { id: 'ataque', titulo: 'Situações no ataque', dica: 'Flanco, cobertura, camuflagem', Icone: GiTargeting },
  { id: 'ferimentos', titulo: 'Ferimentos e sanidade', dica: '0 PV, 0 SAN, dano massivo', Icone: GiHeartBeats },
  { id: 'objetos', titulo: 'Quebrar objetos', dica: 'Defesa, RD e PV', Icone: GiBrokenWall },
  { id: 'medo', titulo: 'Efeitos de medo', dica: 'Tabela de 2d10', Icone: GiScreaming },
] as const satisfies readonly { id: string; titulo: string; dica: string; Icone: IconType }[]

type IdDaRegra = (typeof ITENS)[number]['id']

const TABELAS_DO_ITEM: Partial<Record<IdDaRegra, readonly string[]>> = {
  dificuldade: ['dificuldades', 'estendidos'],
  ferimentos: ['ferimentos'],
  medo: ['medo'],
}

/** Só as que não se confundem com palavra comum no meio de um texto. */
const ACOES_LIGADAS = ['Golpe de misericórdia', 'Investida', 'Contra-ataque'].map((nome) => ({ nome, icone: <IconeDaAcao nome={nome} /> }))

const cartao = 'flex min-w-0 flex-col overflow-clip rounded-lg border border-border bg-card'

/** Busca em tudo: o que sobra de cada regra com o termo digitado. Termo vazio devolve tudo. */
function filtrar(termo: string) {
  const serve = (...campos: string[]) => combinaFala(campos, termo)
  return {
    tabelas: TABELAS.map((t) => {
      const linhas = t.linhas.filter((l) => serve(t.titulo, ...l))
      // Achou linha: as notas ficam, porque mudam a resposta.
      return { ...t, linhas, notas: linhas.length > 0 ? t.notas : t.notas?.filter((n) => serve(t.titulo, n)) }
    }).filter((t) => t.linhas.length + (t.notas?.length ?? 0) > 0),
    acoes: ACOES.filter((a) => serve('Ações do turno', a.nome, GRUPOS_DE_ACAO[a.grupo].titulo, a.texto)),
    ataque: SITUACOES_NO_ATAQUE.map((b) => ({
      ...b,
      situacoes: b.situacoes.filter((s) => serve('Situações no ataque', b.titulo, b.sobre, s.nome, s.tambem ?? '', ...s.efeitos.map((e) => `${e.numero ?? ''} ${e.texto ?? ''}`))),
    })).filter((b) => b.situacoes.length > 0),
    objetos: OBJETOS.filter((o) => serve('Quebrar objetos', o.nome)),
    armas: ARMAS.filter((a) => serve('Quebrar objetos', 'arma madeira metal', a.nome)),
  }
}

function Leitura({ refPainel, children }: { refPainel: RefObject<HTMLDivElement | null>; children: ReactNode }) {
  return (
    // Presa ao pé da tela e com altura fixa: a regra aparece com a coluna comprida, e trocar de texto não mexe na página.
    <div
      ref={refPainel}
      aria-live="polite"
      tabIndex={0}
      className="sticky bottom-(--pe) mt-auto max-h-[40vh] min-h-33 overflow-y-auto border-t border-border bg-background px-3.5 py-2.5 max-sm:pb-6 max-sm:shadow-[0_3.25rem_0_var(--background)] text-[15px] text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring @lg:h-44"
    >
      {children}
    </div>
  )
}

/** Regras e condições para consultar no meio da sessão, com uma busca só. */
export default function ConsultaDoEscudo({ condicoes, ehAdmin }: { condicoes: CondicaoCatalogo[]; ehAdmin: boolean }) {
  const [termo, setTermo] = useState('')
  const [regra, setRegra] = useState<IdDaRegra>('acoes')
  const [acao, setAcao] = useState<string | null>(null)
  const [condicao, setCondicao] = useState<string | null>(null)
  const painelDaAcao = useRef<HTMLDivElement>(null)
  const painelDaCondicao = useRef<HTMLDivElement>(null)

  const buscando = termo.trim() !== ''
  const achado = useMemo(() => filtrar(termo), [termo])
  const condicoesVisiveis = useMemo(() => condicoes.filter((c) => combinaFala([c.nome, c.tipo ?? '', c.descricao ?? ''], termo)), [condicoes, termo])
  const termos = useMemo(() => condicoes.map((c) => ({ nome: c.nome, icone: <IconeDeTipo nome={c.nome} tipo={c.tipo} /> })), [condicoes])

  // A ligação pode estar longe da leitura (celular): mostra o painel depois de trocar o texto.
  const abrirCondicao = useCallback((nome: string) => {
    flushSync(() => setCondicao(nome))
    painelDaCondicao.current?.scrollIntoView({ block: 'nearest' })
  }, [])
  const abrirAcao = useCallback((nome: string) => {
    flushSync(() => {
      setTermo('')
      setRegra('acoes')
      setAcao(nome)
    })
    painelDaAcao.current?.scrollIntoView({ block: 'nearest' })
  }, [])

  const quantos = (id: IdDaRegra): number => {
    if (id === 'acoes') return achado.acoes.length
    if (id === 'ataque') return achado.ataque.reduce((n, b) => n + b.situacoes.length, 0)
    if (id === 'objetos') return achado.objetos.length + achado.armas.length
    return achado.tabelas.filter((t) => TABELAS_DO_ITEM[id]?.includes(t.id)).reduce((n, t) => n + (t.linhas.length || (t.notas?.length ?? 0)), 0)
  }

  const mostradas = ITENS.filter((i) => (buscando ? quantos(i.id) > 0 : i.id === regra))
  // Buscando, a leitura acompanha o resultado: sem isso ficaria presa na última tocada.
  const acaoLida = achado.acoes.find((a) => a.nome === acao) ?? (buscando ? achado.acoes[0] : undefined)
  const condicaoLida = condicoesVisiveis.find((c) => c.nome === condicao) ?? (buscando ? condicoesVisiveis[0] : undefined)
  const juntas = condicaoLida ? condicoesJuntas(condicaoLida.nome).flatMap((id) => condicoes.find((c) => normalizar(c.nome) === id) ?? []) : []

  function conteudo(id: IdDaRegra): ReactNode {
    if (id === 'acoes') return <Acoes acoes={achado.acoes} aberta={acaoLida?.nome ?? null} resumida={buscando} onAbrir={setAcao} />
    if (id === 'ataque') return <Situacoes blocos={achado.ataque} />
    if (id === 'objetos') return <Objetos objetos={achado.objetos} armas={achado.armas} onQuebrar={() => abrirAcao('Quebrar')} />
    return null
  }

  return (
    <LigacoesDoEscudo condicoes={termos} acoes={ACOES_LIGADAS} onCondicao={abrirCondicao} onAcao={abrirAcao}>
      <section aria-label="Regras e condições" className="@container space-y-3">
        <input
          type="search"
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
          placeholder="Buscar regra ou condição"
          aria-label="Buscar regra ou condição"
          className={`${inputCls} w-full sm:w-96`}
        />
        <div className="grid gap-4 @min-[1040px]:grid-cols-[16rem_minmax(0,1fr)] @min-[1420px]:grid-cols-[16rem_minmax(0,1fr)_minmax(0,1.05fr)]">
          <nav aria-label="Regras" className={cartao}>
            <h3 className={`${secaoTitulo} px-3.5 pb-2 pt-3`}>Regras</h3>
            <ul className="grid grow grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] @min-[1040px]:flex @min-[1040px]:flex-col">
              {ITENS.map(({ id, titulo, dica, Icone }) => {
                const n = quantos(id)
                const ativa = !buscando && regra === id
                return (
                  <li key={id} className="grow">
                    <button
                      type="button"
                      aria-pressed={ativa}
                      disabled={buscando && n === 0}
                      onClick={() => {
                        setTermo('')
                        setRegra(id)
                      }}
                      className={cn(
                        'grid h-full min-h-14 w-full grid-cols-[2rem_minmax(0,1fr)] items-center gap-3 border-t border-border px-3.5 py-2.5 text-left hover:bg-accent disabled:opacity-45 disabled:hover:bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                        ativa && 'bg-primary/15 inset-ring inset-ring-primary',
                      )}
                    >
                      <Icone aria-hidden="true" className={cn('h-8 w-8', ativa ? 'text-primary' : 'text-muted-foreground')} />
                      <span>
                        <span className="block text-[15px] font-semibold leading-snug text-foreground">{titulo}</span>
                        <span className="block text-[13px] text-foreground/90">{!buscando ? dica : n === 0 ? 'nada' : n === 1 ? '1 achado' : `${n} achados`}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </nav>

          <div className={`${cartao} @container @min-[1040px]:min-h-[744px]`}>
            {mostradas.length === 0 && <p className="p-3.5 text-[15px] text-muted-foreground">Nenhuma regra encontrada.</p>}
            {mostradas.map((item) => {
              const tabelas = achado.tabelas.filter((t) => TABELAS_DO_ITEM[item.id]?.includes(t.id))
              if (tabelas.length > 0) {
                return tabelas.map((t) => (
                  <section key={t.id} className="px-3.5 pb-3.5 pt-3">
                    <h3 className={`${secaoTitulo} mb-2 flex flex-wrap items-baseline justify-between gap-x-2`}>
                      {t.titulo}
                      {t.fonte && <span className="font-sans text-sm font-normal text-muted-foreground">{t.fonte}</span>}
                    </h3>
                    <Tabela tabela={t} />
                  </section>
                ))
              }
              return (
                <section key={item.id} className={cn('px-3.5 pb-3.5 pt-3', item.id === 'acoes' && 'flex flex-col', item.id === 'acoes' && !buscando && 'grow')}>
                  <h3 className={`${secaoTitulo} mb-2`}>{item.titulo}</h3>
                  {conteudo(item.id)}
                </section>
              )
            })}
            {mostradas.some((i) => i.id === 'acoes') && (
              <Leitura refPainel={painelDaAcao}>
                {acaoLida ? (
                  <>
                    <p><b className="text-[17px] text-foreground">{acaoLida.nome}</b> {GRUPOS_DE_ACAO[acaoLida.grupo].titulo}</p>
                    <p className="mt-0.5 text-foreground"><TextoComLigacoes texto={acaoLida.texto} fora={acaoLida.nome} /></p>
                    {GRUPOS_DE_ACAO[acaoLida.grupo].nota && <p className="mt-0.5">{GRUPOS_DE_ACAO[acaoLida.grupo].nota}</p>}
                    {acaoLida.nome === 'Quebrar' && (
                      <button
                        type="button"
                        className={`${ligacaoCls} mt-0.5`}
                        onClick={() => {
                          setTermo('')
                          setRegra('objetos')
                        }}
                      >
                        Ver Defesa, RD e PV dos objetos
                      </button>
                    )}
                  </>
                ) : (
                  <p>Toque em uma ação para ler.</p>
                )}
              </Leitura>
            )}
          </div>

          <div className={`${cartao} @container @min-[1040px]:col-span-full @min-[1420px]:col-auto`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-2 px-3.5 pb-2 pt-3">
              <h3 className={secaoTitulo}>Condições</h3>
              {condicoes.length > 0 && <span className="text-[13px] text-muted-foreground">borda laranja: muda números</span>}
            </div>
            {condicoes.length === 0 ? (
              <p className="px-3.5 pb-3.5 text-[15px] text-muted-foreground">
                O catálogo de condições está vazio.{' '}
                {ehAdmin ? (
                  <>Cadastre pelo <Link href="/mestre" className="text-primary underline">Painel Admin</Link> (aba Condições).</>
                ) : (
                  'Peça a um administrador para cadastrar.'
                )}
              </p>
            ) : (
              <>
                <div className="px-3.5 pb-3.5">
                  <EscadasDeCondicao condicoes={condicoesVisiveis} aberta={condicaoLida?.nome ?? null} onAbrir={setCondicao} />
                  {condicoesVisiveis.length === 0 && <p className="text-[15px] text-muted-foreground">Nenhuma condição encontrada.</p>}
                </div>
                <Leitura refPainel={painelDaCondicao}>
                  {condicaoLida ? (
                    <>
                      <p className="flex flex-wrap items-center gap-1.5">
                        <b className="text-[17px] text-foreground">{condicaoLida.nome}</b>
                        {condicaoLida.tipo && <span>{condicaoLida.tipo}</span>}
                        <SelosDaCondicao selos={selosDaCondicao(condicaoLida.nome)} />
                      </p>
                      <p className="mt-0.5 whitespace-pre-wrap text-foreground">
                        {condicaoLida.descricao ? <TextoComLigacoes texto={condicaoLida.descricao} fora={condicaoLida.nome} /> : 'Sem texto cadastrado.'}
                      </p>
                      {juntas.length > 0 && (
                        <dl className="mt-1.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 gap-y-0.5 text-sm">
                          {juntas.map((c) => (
                            <div key={c.nome} className="contents">
                              <dt className="flex items-center gap-1 self-start font-semibold text-foreground [&_svg]:size-4">
                                + <IconeDeTipo nome={c.nome} tipo={c.tipo} /> {c.nome}
                              </dt>
                              <dd>{c.descricao}</dd>
                            </div>
                          ))}
                        </dl>
                      )}
                    </>
                  ) : (
                    <p>Toque em uma condição para ler.</p>
                  )}
                </Leitura>
              </>
            )}
          </div>
        </div>
      </section>
    </LigacoesDoEscudo>
  )
}
