/**
 * Desenho do que resta num pacote de munição: um ícone por unidade (cheio é o que resta, só o
 * contorno é o que já foi gasto). Combustível é líquido, então vira barra.
 */

import type { ReactNode } from 'react'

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
  // Em pé como as balas: ponta larga, haste e duas penas em V.
  Flechas: <path d="M5 .8 9 8H5.9v9.5L9 20v3.3L5 20.5l-4 2.8V20l3.1-2.5V8H1z" />,
  // Granada de bazuca: ogiva bojuda, corpo fino e aletas.
  Foguete: (
    <>
      <path d="M5 .8C7.4 3 9 5.6 9 8.3L6.5 12h-3L1 8.3C1 5.6 2.6 3 5 .8z" />
      <path d="M3.8 13h2.4v4H3.8z" />
      <path d="M3.8 17.8h2.4L9 23.2H1z" />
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
