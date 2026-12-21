'use client'

import { useMemo, useState } from 'react'
import { useFicha } from '../FichaContext'
import SeletorCatalogo from '../SeletorCatalogo'
import { catalogoPoderes, type ItemCatalogo } from '@/actions/catalogo'

const igual = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

type Origem = 'classe' | 'paranormal'

interface Habilidade {
  origem: Origem
  /** Posição na lista de origem (poderesClasse ou poderesParanormais), para remover o certo. */
  indice: number
  nome: string
  descricao: string
  elemento: string
}

function Chevron({ aberto }: { aberto: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 text-primary transition-transform ${aberto ? 'rotate-180' : ''}`}
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  )
}

/**
 * Habilidades da ficha numa lista só (poderes de classe e paranormais), em cartões que abrem e fecham.
 * "Adicionar" abre o acervo do site; "Nova habilidade" cadastra uma à mão.
 */
export default function PoderesSection() {
  const { ficha, update } = useFicha()
  const [filtro, setFiltro] = useState('')
  const [acervo, setAcervo] = useState(false)
  const [nova, setNova] = useState(false)
  const [aberto, setAberto] = useState<string | null>(null)

  const habilidades: Habilidade[] = useMemo(
    () => [
      ...ficha.poderesClasse.map((p, indice) => ({ origem: 'classe' as const, indice, nome: p.nome, descricao: p.descricao, elemento: '' })),
      ...ficha.poderesParanormais.map((p, indice) => ({ origem: 'paranormal' as const, indice, nome: p.nome, descricao: p.descricao, elemento: p.elemento })),
    ],
    [ficha.poderesClasse, ficha.poderesParanormais],
  )

  const termo = filtro.trim().toLowerCase()
  const visiveis = habilidades.filter((h) => !termo || `${h.nome} ${h.descricao}`.toLowerCase().includes(termo))

  function adicionar(origem: Origem, nome: string, descricao: string, elemento = '') {
    if (origem === 'classe') update({ poderesClasse: [...ficha.poderesClasse, { nome, descricao }] })
    else update({ poderesParanormais: [...ficha.poderesParanormais, { nome, elemento, descricao }] })
  }

  function remover(h: Habilidade) {
    if (h.origem === 'classe') update({ poderesClasse: ficha.poderesClasse.filter((_, i) => i !== h.indice) })
    else update({ poderesParanormais: ficha.poderesParanormais.filter((_, i) => i !== h.indice) })
    setAberto(null)
  }

  function enviarNova(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const nome = fd.get('nome')?.toString().trim()
    if (!nome) return
    const origem: Origem = fd.get('origem') === 'paranormal' ? 'paranormal' : 'classe'
    adicionar(origem, nome, fd.get('descricao')?.toString().trim() ?? '')
    e.currentTarget.reset()
    setNova(false)
  }

  const jaTem = (i: ItemCatalogo) =>
    ficha.poderesClasse.some((p) => igual(p.nome, i.nome)) || ficha.poderesParanormais.some((p) => igual(p.nome, i.nome))

  return (
    <section className="space-y-3" aria-label="Habilidades">
      <div className="flex items-end gap-3">
        <input
          type="search"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          placeholder="Filtrar habilidades"
          aria-label="Filtrar habilidades"
          className="min-h-9 min-w-0 flex-1 border-0 border-b border-muted-foreground/60 bg-transparent px-0 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setAcervo(true)}
          aria-haspopup="dialog"
          className="min-h-10 shrink-0 rounded bg-primary px-4 text-sm font-bold text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Adicionar
        </button>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setNova((v) => !v)}
          aria-expanded={nova}
          className="min-h-10 rounded border border-primary px-4 text-sm font-semibold text-foreground hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Nova habilidade
        </button>
      </div>

      {nova && (
        <form onSubmit={enviarNova} className="space-y-2 rounded border border-border bg-muted/40 p-3">
          <input
            name="nome"
            required
            autoFocus
            maxLength={100}
            placeholder="Nome da habilidade"
            aria-label="Nome da habilidade"
            className="min-h-10 w-full rounded border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <textarea
            name="descricao"
            rows={3}
            maxLength={5000}
            placeholder="Descrição (opcional)"
            aria-label="Descrição da habilidade"
            className="w-full resize-y rounded border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <fieldset className="flex items-center gap-4 text-sm">
              <legend className="sr-only">Tipo da habilidade</legend>
              <label className="flex items-center gap-1.5">
                <input type="radio" name="origem" value="classe" defaultChecked className="accent-primary" /> Classe
              </label>
              <label className="flex items-center gap-1.5">
                <input type="radio" name="origem" value="paranormal" className="accent-primary" /> Paranormal
              </label>
            </fieldset>
            <div className="flex gap-2">
              <button type="button" onClick={() => setNova(false)} className="min-h-9 rounded border border-border px-3 text-sm hover:bg-accent">
                Cancelar
              </button>
              <button type="submit" className="min-h-9 rounded bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90">
                Salvar
              </button>
            </div>
          </div>
        </form>
      )}

      {habilidades.length === 0 && !nova && (
        <p className="text-sm text-muted-foreground">Nenhuma habilidade ainda. Use "Adicionar" para escolher do acervo ou "Nova habilidade" para cadastrar uma.</p>
      )}
      {habilidades.length > 0 && visiveis.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma habilidade com esse filtro.</p>}

      <ul className="space-y-2">
        {visiveis.map((h) => {
          const chave = `${h.origem}-${h.indice}`
          const expandida = aberto === chave
          return (
            <li key={chave} className="rounded bg-muted/60">
              <button
                type="button"
                onClick={() => setAberto(expandida ? null : chave)}
                aria-expanded={expandida}
                className="flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Chevron aberto={expandida} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base font-bold text-foreground">{h.nome}</span>
                  {h.origem === 'paranormal' && (
                    <span className="block text-[11px] uppercase tracking-wider text-muted-foreground">Paranormal{h.elemento ? ` · ${h.elemento}` : ''}</span>
                  )}
                </span>
              </button>
              {expandida && (
                <div className="space-y-3 border-t border-border px-3 py-3">
                  <p className="whitespace-pre-line text-sm text-foreground">{h.descricao || <span className="text-muted-foreground">Sem descrição.</span>}</p>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => remover(h)}
                      className="min-h-9 rounded border border-red-900 px-3 text-xs text-red-400 hover:bg-red-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      Remover
                    </button>
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>

      {acervo && (
        <SeletorCatalogo
          titulo="Habilidades do acervo"
          carregar={catalogoPoderes}
          filtro={() => true}
          grupo={(i) => i.rotulo}
          jaTem={jaTem}
          onEscolher={(i) => (i.rotulo === 'Paranormal' ? adicionar('paranormal', i.nome, i.descricao, i.elemento ?? '') : adicionar('classe', i.nome, i.descricao))}
          onFechar={() => setAcervo(false)}
        />
      )}
    </section>
  )
}
