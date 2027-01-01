'use client'

import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { cn } from '@/lib/utils'

export type Direcao = 'asc' | 'desc'

export interface ColunaOrdenavel<T> {
  campo: string
  rotulo: string
  /** Sentido do primeiro clique. */
  inicial: Direcao
  className?: string
  /** Some em tela estreita (cabeçalho e células). */
  soLarga?: boolean
  /** Nulo vai sempre para o fim. */
  valor: (linha: T) => string | number | null
  celula: (linha: T) => React.ReactNode
}

interface Ordem {
  campo: string
  direcao: Direcao
}

interface Props<T extends { id: number; nome: string | null }> {
  /** A 1ª coluna é o nome: fica fixa quando a tabela rola para o lado. */
  colunas: ColunaOrdenavel<T>[]
  linhas: T[]
  padrao: Ordem
  /** Parâmetro "ordem" do endereço: "pv" ou "pv-desc", como nas outras listas do site. */
  ordemInicial?: string
  /** Começo do endereço de cada linha, sem o id. */
  destino: string
}

function comparar(a: string | number | null, b: string | number | null, direcao: Direcao): number {
  const semA = a === null || a === ''
  const semB = b === null || b === ''
  if (semA || semB) return Number(semA) - Number(semB)
  const r = typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'pt-BR', { numeric: true })
  return direcao === 'asc' ? r : -r
}

export function TabelaOrdenavel<T extends { id: number; nome: string | null }>({ colunas, linhas, padrao, ordemInicial, destino }: Props<T>) {
  const router = useRouter()
  const [ordem, setOrdem] = useState<Ordem>(() => {
    const desc = ordemInicial?.endsWith('-desc') ?? false
    const campo = desc ? ordemInicial?.slice(0, -5) : ordemInicial
    return campo !== undefined && colunas.some((c) => c.campo === campo) ? { campo, direcao: desc ? 'desc' : 'asc' } : padrao
  })

  const ordenadas = useMemo(() => {
    const coluna = colunas.find((c) => c.campo === ordem.campo)
    if (!coluna) return linhas
    return [...linhas].sort((a, b) => comparar(coluna.valor(a), coluna.valor(b), ordem.direcao) || comparar(a.nome, b.nome, 'asc'))
  }, [colunas, linhas, ordem])

  function ordenar({ campo, inicial }: ColunaOrdenavel<T>) {
    const direcao: Direcao = ordem.campo === campo ? (ordem.direcao === 'asc' ? 'desc' : 'asc') : inicial
    setOrdem({ campo, direcao })
    const texto = `${campo}${direcao === 'desc' ? '-desc' : ''}`
    // Fica no endereço: voltar de uma linha aberta mantém a ordem.
    const query = campo === padrao.campo && direcao === padrao.direcao ? '' : `?ordem=${texto}`
    window.history.replaceState(null, '', `${window.location.pathname}${query}`)
  }

  function abrir(ev: React.MouseEvent, id: number) {
    // Links dentro da linha cuidam do próprio clique.
    if (ev.target instanceof Element && ev.target.closest('a')) return
    router.push(`${destino}/${id}`)
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-card">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-border">
            {colunas.map((c, i) => {
              const ativa = ordem.campo === c.campo
              return (
                <th
                  key={c.campo}
                  scope="col"
                  aria-sort={ativa ? (ordem.direcao === 'asc' ? 'ascending' : 'descending') : undefined}
                  className={cn('whitespace-nowrap px-3 text-left', i === 0 && 'sticky left-0 z-10 bg-card', c.soLarga && 'max-md:hidden')}
                >
                  <button
                    type="button"
                    onClick={() => ordenar(c)}
                    className={cn(
                      'inline-flex min-h-10 items-center gap-1 rounded text-[11px] font-bold uppercase tracking-wide hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      ativa ? 'text-primary' : 'text-muted-foreground',
                    )}
                  >
                    {c.rotulo}
                    {/* O lugar da seta fica reservado: a coluna não muda de largura ao ordenar. */}
                    <span aria-hidden="true" className="w-3">{ativa && (ordem.direcao === 'asc' ? '↑' : '↓')}</span>
                  </button>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {ordenadas.map((linha) => (
            <tr
              key={linha.id}
              onClick={(ev) => abrir(ev, linha.id)}
              className="cursor-pointer border-b border-border/60 bg-card transition-colors last:border-b-0 hover:bg-[color-mix(in_oklab,var(--accent)_40%,var(--card))]"
            >
              {colunas.map((c, i) => (
                <td key={c.campo} className={cn('h-12 whitespace-nowrap px-3 text-foreground/85', i === 0 && 'sticky left-0 z-10 max-w-[11.5rem] bg-inherit sm:max-w-[20rem]', c.soLarga && 'max-md:hidden', c.className)}>
                  {c.celula(linha)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
