import type { Tema } from '@/lib/temas'
import { cn } from '@/lib/utils'

// Cores fixas: as variantes `dark:` do Tailwind seguem a página, não a prévia.
const MODOS = [
  { classe: 'dark', nome: 'Escuro', elementos: ['#fb7185', '#cbd5e1', '#facc15', '#d8b4fe'] },
  { classe: 'light', nome: 'Claro', elementos: ['#be123c', '#475569', '#854d0e', '#7e22ce'] },
] as const

const ELEMENTOS = ['Sangue', 'Morte', 'Conhec.', 'Energia']
const PERICIAS = [
  { nome: 'Acrobacia', total: '+0', treinada: false },
  { nome: 'Adestramento', total: '+5', treinada: true },
  { nome: 'Atualidades', total: '+0', treinada: false },
]

/** Amostra de um tema nos modos escuro e claro, sem aplicá-lo à página. */
export function TemaPrevia({ tema }: { tema: Tema }) {
  return (
    <div aria-hidden="true" className="grid gap-3 sm:grid-cols-2">
      {MODOS.map((modo) => (
        <div key={modo.classe} title={modo.nome} data-tema={tema} className={cn(modo.classe, 'rounded-lg border border-border bg-card p-2.5 text-foreground')}>
          <p className="border-b-2 border-primary pb-1 text-center text-sm font-bold uppercase tracking-wider">Perícias</p>
          <ul>
            {PERICIAS.map((p) => (
              <li key={p.nome} className={cn('flex justify-between border-b border-border px-1 py-2 text-sm', p.treinada && 'text-primary')}>
                <span>{p.nome}</span>
                <span>{p.total}</span>
              </li>
            ))}
          </ul>
          <div className="my-2 flex flex-wrap gap-1">
            {ELEMENTOS.map((nome, i) => (
              <span key={nome} className="rounded border px-1 text-[11px]" style={{ borderColor: modo.elementos[i], color: modo.elementos[i] }}>
                {nome}
              </span>
            ))}
          </div>
          <span className="inline-block rounded bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">Adicionar</span>
          <span className="ml-3 text-xs text-muted-foreground">Filtrar habilidades</span>
        </div>
      ))}
    </div>
  )
}
