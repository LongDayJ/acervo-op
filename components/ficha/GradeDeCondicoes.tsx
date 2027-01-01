import { selosDaCondicao } from '@/lib/condicoes-efeitos'
import { cn } from '@/lib/utils'
import IconeDeTipo from './IconeDeTipo'

export interface OpcaoDeCondicao {
  nome: string
  descricao: string
  tipo: string | null
}

type ComSelos = OpcaoDeCondicao & { selos: string[] }

/** As que mudam números vêm antes, como na tabela do livro. */
export function agruparCondicoes(opcoes: OpcaoDeCondicao[]): { titulo: string; itens: ComSelos[] }[] {
  const itens = opcoes.map((o) => ({ ...o, selos: selosDaCondicao(o.nome) }))
  return [
    { titulo: 'Mexem nos números', itens: itens.filter((o) => o.selos.length > 0) },
    { titulo: 'Só texto', itens: itens.filter((o) => o.selos.length === 0) },
  ].filter((g) => g.itens.length > 0)
}

export function SelosDaCondicao({ selos }: { selos: string[] }) {
  return selos.map((selo) => (
    <span key={selo} className="rounded bg-amber-500/20 px-1 text-[10px] font-bold text-amber-700 dark:text-amber-400">
      {selo}
    </span>
  ))
}

interface Props {
  grupos: ReturnType<typeof agruparCondicoes>
  onEscolher: (nome: string) => void
  /** Mouse ou teclado em cima de uma condição. */
  onApontar: (nome: string) => void
}

/** Um quadro por condição, com o ícone e o nome. Borda âmbar = mexe nos números. */
export default function GradeDeCondicoes({ grupos, onEscolher, onApontar }: Props) {
  return grupos.map((g) => (
    <div key={g.titulo} className="mb-2 last:mb-0">
      <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{g.titulo}</p>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-1.5">
        {g.itens.map((o) => (
          <li key={o.nome}>
            <button
              type="button"
              onClick={() => onEscolher(o.nome)}
              onMouseEnter={() => onApontar(o.nome)}
              onFocus={() => onApontar(o.nome)}
              aria-label={[o.nome, ...o.selos].join(', ')}
              className={cn(
                'flex h-full w-full flex-col items-center gap-1 rounded border px-1 py-1.5 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:h-8 [&_svg]:w-8',
                o.selos.length > 0 ? 'border-amber-500/60' : 'border-border',
              )}
            >
              <IconeDeTipo nome={o.nome} tipo={o.tipo} />
              <span className="w-full break-words text-center text-[10px] leading-tight text-foreground">{o.nome}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  ))
}
