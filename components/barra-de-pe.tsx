import type { CSSProperties, ElementType, ReactNode } from 'react'
import { cn } from '@/lib/utils'

const desliza = 'transition-[left] duration-[380ms] ease-[cubic-bezier(0.3,1.25,0.5,1)] motion-reduce:transition-none'

/** Borda de cima da barra, com a curva no meio. */
const BORDA = 'M0 0H1156C1167 0 1168 7 1171 15C1175 27 1186 34 1200 34C1214 34 1225 27 1229 15C1232 7 1233 0 1244 0H2400'

export interface ItemDaBarra<Id extends string> {
  id: Id
  nome: string
  /** Aceita `className` e `aria-hidden`, como os do lucide e do react-icons. */
  Icone: ElementType
}

interface Props<Id extends string, Item extends ItemDaBarra<Id>> {
  itens: readonly Item[]
  /** Item com a bola. Sem nenhum, a bola e a curva saem pela esquerda. */
  ativo: Id | null
  /** Link ou botão que envolve o ícone e o nome. */
  children: (item: Item, conteudo: ReactNode, classe: string) => ReactNode
}

/** Desenho da barra presa no pé do celular: a bola e a curva deslizam até o item ativo. */
export function BarraDePe<Id extends string, Item extends ItemDaBarra<Id>>({ itens, ativo, children }: Props<Id, Item>) {
  const posicao = itens.findIndex((i) => i.id === ativo)
  const centro: CSSProperties = { left: posicao < 0 ? '-100px' : `calc(20px + (100% - 40px) * ${(posicao + 0.5) / itens.length})` }

  return (
    <div className="fixed inset-x-0 bottom-0 z-[57] h-18 drop-shadow-[0_2px_8px_rgb(0_0_0/0.35)]">
      {/* 1 px acima da barra, para não cortar o contorno. */}
      <div aria-hidden="true" className="absolute inset-x-0 -top-px bottom-0 overflow-hidden">
        {/* Bem mais larga que a tela: a curva anda até as pontas sem faltar barra. */}
        <svg viewBox="0 0 2400 72" width={2400} height={72} style={centro} className={cn('absolute top-px -ml-[1200px] max-w-none overflow-visible fill-card', desliza)}>
          <path d={`${BORDA}V72H0Z`} />
          {/* No escuro a barra tem a cor dos cartões que passam atrás: o contorno separa. */}
          <path d={BORDA} fill="none" className="dark:stroke-border" />
        </svg>
      </div>
      <div aria-hidden="true" style={centro} className={cn('absolute -top-6 -ml-[25px] size-[50px] rounded-full bg-primary', desliza)} />
      <ul className="relative flex h-full px-5">
        {itens.map((item) => {
          const { id, nome, Icone } = item
          const aceso = id === ativo
          const conteudo = (
            <>
              <Icone aria-hidden="true" className={cn('absolute size-6 transition-[top] duration-300 motion-reduce:transition-none', aceso ? '-top-[11px] text-primary-foreground' : 'top-4 text-muted-foreground')} />
              <span className={cn('absolute bottom-2.5 whitespace-nowrap text-xs font-semibold max-[359px]:text-[10px]', aceso ? 'text-foreground' : 'text-muted-foreground')}>{nome}</span>
            </>
          )
          return (
            <li key={id} className="min-w-0 flex-1">
              {children(item, conteudo, 'relative flex h-full w-full justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring')}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
