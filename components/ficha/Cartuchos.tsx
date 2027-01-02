/**
 * Desenho do que resta num pacote de munição: um ícone por unidade (cheio é o que resta, só o
 * contorno é o que já foi gasto). Combustível é líquido, então vira barra.
 */

import type { ReactNode } from 'react'
import { GiRocket } from '@/components/desenhos-comuns'

/** Formas em uma caixa de 10 x 24, uma por tipo de munição. */
const FORMAS: Record<string, ReactNode> = {
  // Calibre menor: curta e gorda.
  'Balas curtas': (
    <>
      <path d="M2 13c0-3.5 1.2-5.5 3-5.5s3 2 3 5.5z" />
      <path d="M1.8 14.5h6.4v6H1.8z" />
      <path d="M1.3 21.5h7.4V23H1.3z" />
    </>
  ),
  // Calibre maior: comprida, ponta afilada e estojo com ombro.
  'Balas longas': (
    <>
      <path d="M3.3 7.5C3.3 4.5 4.2 2 5 .8c.8 1.2 1.7 3.7 1.7 6.7z" />
      <path d="M3.3 8.5h3.4v2.2l1.3 2V20H2v-7.3l1.3-2z" />
      <path d="M1.5 21.3h7V23h-7z" />
    </>
  ),
  // Espingarda: tubo de topo chato e base de metal.
  Cartuchos: (
    <>
      <path d="M1.5 5h7v12h-7z" />
      <path d="M1.5 18h7v3.5h-7z" />
      <path d="M1 22h8v1.3H1z" />
    </>
  ),
  // Flecha: ponta em cunha, haste fina e duas penas inclinadas atrás.
  Flechas: (
    <>
      <path d="M5 .8 8.5 7 5 5.6 1.5 7z" />
      <path d="M4.6 6h.8v16.5h-.8z" />
      <path d="M4.6 14.5 1.2 18v4.5l3.4-3.3zM5.4 14.5 8.8 18v4.5l-3.4-3.3z" />
    </>
  ),
}

interface Props {
  /** Nome do pacote (ex.: "Cartuchos"). */
  tipo: string
  restantes: number
  total: number
}

export default function Cartuchos({ tipo, restantes, total }: Props) {
  // O número já vai escrito ao lado: para leitor de tela o desenho é enfeite.
  if (tipo === 'Combustível') {
    return (
      <div className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full border border-slate-500 bg-slate-500/50" aria-hidden="true">
        <div className="h-full rounded-full bg-primary" style={{ width: `${total > 0 ? Math.min(100, (restantes / total) * 100) : 0}%` }} />
      </div>
    )
  }

  // Foguete não se reconhece na caixa estreita das balas: usa um desenho largo.
  if (tipo === 'Foguete') {
    return (
      <div className="flex min-w-0 flex-1 flex-wrap gap-1" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <GiRocket key={i} className={`h-6 w-6 ${i < restantes ? 'text-primary' : 'text-slate-500'}`} />
        ))}
      </div>
    )
  }

  const forma = FORMAS[tipo] ?? FORMAS['Balas curtas']
  return (
    <div className="grid min-w-0 flex-1 grid-cols-[repeat(20,minmax(0,1fr))] justify-items-center gap-y-1" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <svg key={i} viewBox="0 0 10 24" className={`h-5 w-[9px] ${i < restantes ? 'text-primary' : 'text-slate-500'}`}>
          <g fill={i < restantes ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1" strokeLinejoin="round">
            {forma}
          </g>
        </svg>
      ))}
    </div>
  )
}
