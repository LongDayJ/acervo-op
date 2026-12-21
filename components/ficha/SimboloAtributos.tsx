import type { ReactNode } from 'react'
import type { Atributo } from '@/lib/ficha-rules'

/**
 * Símbolo dos atributos (/atributos-simbolo.png: tinta branca em fundo transparente, 720x720).
 * Os nomes (AGILIDADE AGI etc.) e "ATRIBUTOS" já fazem parte da arte; por cima de cada círculo
 * só entram os valores, na metade de cima do círculo. No tema claro a imagem é invertida para
 * ficar preta. Posições em % da imagem, medidas no centro de cada círculo.
 */
const CIRCULO: Record<Atributo, { x: number; y: number }> = {
  agi: { x: 50.1, y: 21.4 },
  for: { x: 19.3, y: 43.6 },
  int: { x: 81.5, y: 43.5 },
  pre: { x: 29.2, y: 80.4 },
  vig: { x: 70.1, y: 80.3 },
}

interface Props {
  /** Conteúdo de cada círculo (valor e controles), alinhado na metade de cima. */
  hexagono: (atributo: Atributo) => ReactNode
  /** Largura máxima (classe Tailwind). */
  largura?: string
}

export default function SimboloAtributos({ hexagono, largura = 'max-w-[26rem]' }: Props) {
  return (
    <div className={`relative mx-auto aspect-square w-full ${largura}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/atributos-simbolo.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="absolute inset-0 h-full w-full select-none invert dark:invert-0"
      />

      {(Object.keys(CIRCULO) as Atributo[]).map((a) => (
        <div
          key={a}
          className="absolute flex aspect-square w-[24.5%] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-start pt-[2.4%]"
          style={{ left: `${CIRCULO[a].x}%`, top: `${CIRCULO[a].y}%` }}
        >
          {hexagono(a)}
        </div>
      ))}
    </div>
  )
}
