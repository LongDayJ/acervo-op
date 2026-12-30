'use client'

import { Check, Search } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

export interface OpcaoFiltro {
  valor: string
  rotulo?: string
  contagem?: number
  /** Classe de cor própria (ex.: a do elemento) para o estado inativo e ativo. */
  classeInativa?: string
  classeAtiva?: string
}

export interface GrupoBusca {
  rotulo: string
  /** Título do painel, quando precisa explicar mais que o rótulo. */
  titulo?: string
  opcoes: OpcaoFiltro[]
  selecionados: string[]
  onAlternar: (v: string) => void
  /** Só sugestão na busca: o botão é outro, passado como filtro extra. */
  semBotao?: boolean
}

interface Sugestao {
  id: string
  texto: string
  detalhe?: string
  classe?: string
  marcada?: boolean
  escolher: () => void
}

const normalizar = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** Separa "faca tipo:ger" em texto livre ("faca"), grupo (Tipo) e valor procurado ("ger"). */
function interpretar(texto: string, grupos: GrupoBusca[]): { livre: string; grupo: GrupoBusca | null; procurado: string } {
  const i = texto.lastIndexOf(':')
  const antes = texto.slice(0, Math.max(i, 0))
  const grupo = grupos.find((g) => {
    const r = normalizar(g.rotulo)
    const a = normalizar(antes)
    return a === r || a.endsWith(` ${r}`)
  })
  if (i < 0 || !grupo) return { livre: texto, grupo: null, procurado: '' }
  return { livre: antes.slice(0, -grupo.rotulo.length).trimEnd(), grupo, procurado: texto.slice(i + 1).trimStart() }
}

interface Props {
  valor: string
  onChange: (v: string) => void
  placeholder: string
  rotulo: string
  grupos: GrupoBusca[]
}

/**
 * Busca no estilo do Discord: digitar texto filtra a lista; as sugestões levam aos filtros
 * ("tipo:geral") sem sair do campo.
 */
export function BuscaInteligente({ valor, onChange, placeholder, rotulo, grupos }: Props) {
  const [texto, setTexto] = useState(valor)
  const [aberto, setAberto] = useState(false)
  const [destaque, setDestaque] = useState(0)
  const campo = useRef<HTMLInputElement>(null)
  const idLista = useId()
  const { livre, grupo, procurado } = interpretar(texto, grupos)

  // "Limpar" e o × das buscas mudam o valor por fora.
  useEffect(() => {
    setTexto((atual) => (interpretar(atual, grupos).livre === valor ? atual : valor))
    // `grupos` é recriado a cada render; só o valor importa aqui.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valor])

  function escrever(novo: string) {
    setTexto(novo)
    setDestaque(0)
    setAberto(true)
    onChange(interpretar(novo, grupos).livre)
  }

  const opcao = (g: GrupoBusca, o: OpcaoFiltro, restante: string): Sugestao => ({
    id: `${g.rotulo}-${o.valor}`,
    texto: o.rotulo ?? o.valor,
    detalhe: [grupo ? null : g.rotulo, o.contagem].filter((x) => x !== null && x !== undefined).join(' · '),
    classe: o.classeInativa,
    marcada: g.selecionados.includes(o.valor),
    escolher: () => {
      g.onAlternar(o.valor)
      escrever(restante)
    },
  })

  const combina = (o: OpcaoFiltro, q: string) => normalizar(o.rotulo ?? o.valor).includes(normalizar(q))
  const comecarFiltro = (g: GrupoBusca): Sugestao => ({
    id: `grupo-${g.rotulo}`,
    texto: `${normalizar(g.rotulo)}:`,
    detalhe: `filtrar por ${g.rotulo.toLowerCase()}`,
    escolher: () => escrever(`${normalizar(g.rotulo)}:`),
  })

  const q = livre.trim()
  const sugestoes: Sugestao[] = grupo
    ? grupo.opcoes.filter((o) => combina(o, procurado.trim())).map((o) => opcao(grupo, o, livre))
    : !q
      ? grupos.map(comecarFiltro)
      : [
          { id: 'texto', texto: `Buscar “${q}”`, detalhe: 'no nome e na descrição', escolher: () => setAberto(false) },
          ...grupos.filter((g) => normalizar(g.rotulo).startsWith(normalizar(q))).map(comecarFiltro),
          ...grupos.flatMap((g) => g.opcoes.filter((o) => combina(o, q)).map((o) => opcao(g, o, ''))).slice(0, 8),
        ]
  const ativa = Math.min(destaque, sugestoes.length - 1)
  const idOpcao = (i: number) => `${idLista}-${i}`

  function tecla(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setAberto(true)
      if (sugestoes.length) setDestaque((ativa + (e.key === 'ArrowDown' ? 1 : -1) + sugestoes.length) % sugestoes.length)
    } else if (e.key === 'Enter' && aberto && sugestoes[ativa]) {
      e.preventDefault()
      sugestoes[ativa].escolher()
    } else if (e.key === 'Escape' && aberto) {
      e.preventDefault()
      setAberto(false)
    }
  }

  return (
    <div className="w-full sm:relative sm:w-80" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setAberto(false) }}>
      <div className="relative">
        <Search aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          ref={campo}
          type="search"
          role="combobox"
          aria-label={rotulo}
          aria-expanded={aberto}
          aria-controls={idLista}
          aria-activedescendant={aberto && sugestoes.length ? idOpcao(ativa) : undefined}
          autoComplete="off"
          value={texto}
          onChange={(e) => escrever(e.target.value)}
          onFocus={() => setAberto(true)}
          onClick={() => setAberto(true)}
          onKeyDown={tecla}
          placeholder={placeholder}
          className="h-10 w-full rounded border border-border bg-card pl-8 pr-3 text-sm xl:h-9"
        />
      </div>
      {aberto && (
        <ul id={idLista} role="listbox" aria-label="Sugestões" className="absolute left-0 right-0 z-30 mt-1 max-h-80 overflow-y-auto rounded-lg border border-border bg-card p-1 shadow-lg">
          <li role="presentation" className="px-2 py-1.5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">
            {grupo ? (grupo.titulo ?? grupo.rotulo) : q ? 'Sugestões' : 'Opções de busca'}
          </li>
          {sugestoes.length === 0 && <li role="presentation" className="px-2 py-2 text-xs text-muted-foreground">Nenhuma opção com “{procurado.trim()}”.</li>}
          {sugestoes.map((s, i) => (
            <li
              key={s.id}
              id={idOpcao(i)}
              role="option"
              aria-selected={i === ativa}
              // Sem isto o campo perde o foco antes do clique.
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setDestaque(i)}
              onClick={() => { s.escolher(); campo.current?.focus() }}
              className={cn('flex min-h-9 cursor-pointer items-center justify-between gap-3 rounded px-2 text-[13px]', i === ativa && 'bg-accent')}
            >
              <span className={cn('truncate font-medium text-foreground', s.classe && cn('rounded border px-1.5 py-0.5 text-xs', s.classe))}>{s.texto}</span>
              <span className="flex shrink-0 items-center gap-1.5 text-[11px] text-muted-foreground">
                {s.detalhe}
                {s.marcada && <Check aria-label="marcado" className="h-3.5 w-3.5 text-primary" />}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
