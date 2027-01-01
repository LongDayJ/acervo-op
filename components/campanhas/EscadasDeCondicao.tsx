import { Fragment } from 'react'
import IconeDeTipo from '@/components/ficha/IconeDeTipo'
import { normalizar } from '@/lib/busca'
import { selosDaCondicao } from '@/lib/condicoes-efeitos'
import type { CondicaoCatalogo } from '@/lib/types'
import { cn } from '@/lib/utils'

interface Familia {
  titulo: string
  nomes: readonly string[]
}

/** Só o primeiro bloco segue o texto do livro; os outros são organização do site. */
const ESCADAS: readonly { titulo: string; emOrdem: boolean; familias: readonly Familia[] }[] = [
  {
    titulo: 'Quando piora, vira a próxima',
    emOrdem: true,
    familias: [
      { titulo: 'Medo', nomes: ['Abalado', 'Apavorado'] },
      { titulo: 'Corpo', nomes: ['Fraco', 'Debilitado', 'Inconsciente'] },
      { titulo: 'Cansaço', nomes: ['Fatigado', 'Exausto', 'Inconsciente'] },
      { titulo: 'Cabeça', nomes: ['Frustrado', 'Esmorecido'] },
    ],
  },
  {
    titulo: 'Da mais leve à mais grave',
    emOrdem: true,
    familias: [
      { titulo: 'Defesa', nomes: ['Vulnerável', 'Desprevenido', 'Indefeso'] },
      { titulo: 'Vida', nomes: ['Machucado', 'Morrendo'] },
      { titulo: 'Sanidade', nomes: ['Perturbado', 'Enlouquecendo'] },
    ],
  },
  {
    titulo: 'Por tipo de efeito',
    emOrdem: false,
    familias: [
      { titulo: 'Movimento', nomes: ['Lento', 'Enredado', 'Agarrado', 'Imóvel', 'Paralisado', 'Petrificado'] },
      { titulo: 'Sem agir', nomes: ['Enjoado', 'Fascinado', 'Surpreendido', 'Atordoado', 'Pasmo'] },
      { titulo: 'Sentidos', nomes: ['Ofuscado', 'Surdo', 'Cego'] },
      { titulo: 'Dano por turno', nomes: ['Sangrando', 'Em Chamas', 'Envenenado', 'Asfixiado'] },
      { titulo: 'Outras', nomes: ['Caído', 'Confuso', 'Alquebrado', 'Doente'] },
    ],
  },
]

const CONHECIDAS = new Set(ESCADAS.flatMap((e) => e.familias.flatMap((f) => f.nomes.map(normalizar))))

interface Props {
  condicoes: readonly CondicaoCatalogo[]
  aberta: string | null
  onAbrir: (nome: string) => void
}

export default function EscadasDeCondicao({ condicoes, aberta, onAbrir }: Props) {
  const porNome = new Map(condicoes.map((c) => [normalizar(c.nome), c]))
  // Condição cadastrada fora do livro também precisa aparecer.
  const demais = condicoes.filter((c) => !CONHECIDAS.has(normalizar(c.nome)))

  return ESCADAS.map((escada) => {
    const familias = escada.familias
      .map((f) => ({
        titulo: f.titulo,
        itens: [...f.nomes.flatMap((n) => porNome.get(normalizar(n)) ?? []), ...(f.titulo === 'Outras' ? demais : [])],
      }))
      .filter((f) => f.itens.length > 0)
    if (familias.length === 0) return null
    return (
      <section key={escada.titulo} className="mt-3 first:mt-0">
        <h4 className="mb-1 text-[13px] font-bold text-muted-foreground">{escada.titulo}</h4>
        {familias.map((f) => (
          <div key={f.titulo} className="grid items-center gap-x-2 gap-y-1 border-t border-border py-1 @md:grid-cols-[6rem_minmax(0,1fr)]">
            <span className="text-sm text-muted-foreground">{f.titulo}</span>
            <div className="flex flex-wrap items-center gap-1">
              {f.itens.map((c, i) => (
                <Fragment key={c.nome}>
                  {i > 0 && escada.emOrdem && <span aria-hidden="true" className="text-muted-foreground">›</span>}
                  <button
                    type="button"
                    onClick={() => onAbrir(c.nome)}
                    aria-pressed={aberta === c.nome}
                    className={cn(
                      'flex min-h-10 items-center gap-1.5 rounded border px-2 text-sm text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring @lg:min-h-[34px]',
                      selosDaCondicao(c.nome).length > 0 ? 'border-amber-500/60' : 'border-border',
                      aberta === c.nome && 'border-primary bg-primary/15',
                    )}
                  >
                    <IconeDeTipo nome={c.nome} tipo={c.tipo} />
                    {c.nome}
                  </button>
                </Fragment>
              ))}
            </div>
          </div>
        ))}
      </section>
    )
  })
}
