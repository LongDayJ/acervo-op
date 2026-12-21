/**
 * Ícone de dado de RPG (d4 a d20) com o número de faces na face principal.
 * Desenho próprio: contorno em currentColor, faces com preenchimentos de opacidades diferentes
 * para dar volume, e nada cruzando o número (ele tem um contorno na cor do fundo por garantia).
 */
interface Forma {
  /** Polígonos [pontos, opacidade do preenchimento]. */
  faces: ReadonlyArray<readonly [string, number]>
  /** Arestas internas (path). */
  arestas: string
  /** Posição e tamanho do número. */
  numero: { x: number; y: number; tamanho: number }
}

const FORMAS: Record<number, Forma> = {
  // Triângulo com o ponto central ligado aos vértices; o número fica na face de baixo.
  4: {
    faces: [
      ['12,3 22,20 2,20', 0.1],
      ['2,20 22,20 12,13.5', 0.22],
    ],
    arestas: 'M12 3v10.5M2 20l10-6.5M22 20l-10-6.5',
    numero: { x: 12, y: 18.3, tamanho: 6.2 },
  },
  // Cubo em perspectiva simples: face da frente grande (com o número), topo e lateral mais escuros.
  6: {
    faces: [
      ['3,8 15,8 15,21 3,21', 0.1],
      ['3,8 8,3 20,3 15,8', 0.26],
      ['15,8 20,3 20,16 15,21', 0.18],
    ],
    arestas: 'M3 8h12M15 8v13M15 8l5-5',
    numero: { x: 9, y: 17.2, tamanho: 8.5 },
  },
  // Octaedro de frente: metade de cima (com o número) clara, metade de baixo escura.
  8: {
    faces: [
      ['12,2 22,12 2,12', 0.1],
      ['2,12 22,12 12,22', 0.24],
    ],
    arestas: 'M2 12h20',
    numero: { x: 12, y: 10.7, tamanho: 6.6 },
  },
  // Trapezoedro: faixa de cima (com o número) e pontas escuras embaixo.
  10: {
    faces: [
      ['12,2 21.5,10 12,13.5 2.5,10', 0.1],
      ['2.5,10 12,13.5 12,22', 0.2],
      ['21.5,10 12,13.5 12,22', 0.28],
    ],
    arestas: 'M2.5 10l9.5 3.5 9.5-3.5M12 13.5V22',
    numero: { x: 12, y: 10, tamanho: 5.8 },
  },
  // Dodecaedro de frente: face central (com o número) cercada pelas outras, mais escuras.
  12: {
    faces: [
      ['12,2 21.5,9 18,20.5 6,20.5 2.5,9', 0.2],
      ['12,6.6 17.2,10.4 15.2,16.6 8.8,16.6 6.8,10.4', 0.06],
    ],
    arestas: 'M12 2v4.6M21.5 9l-4.3 1.4M18 20.5l-2.8-3.9M6 20.5l2.8-3.9M2.5 9l4.3 1.4',
    numero: { x: 12, y: 14.2, tamanho: 6.4 },
  },
  // Icosaedro de frente: hexágono com a face central maior (número) e as vizinhas mais escuras.
  20: {
    faces: [
      ['12,2 21,7 21,17 12,22 3,17 3,7', 0.2],
      ['12,5.6 18,9 18,15 12,18.4 6,15 6,9', 0.06],
    ],
    arestas: 'M12 2v3.6M21 7l-3 2M21 17l-3-2M12 22v-3.6M3 17l3-2M3 7l3 2',
    numero: { x: 12, y: 14, tamanho: 6.4 },
  },
}

export default function IconeDado({ lados, size = 32 }: { lados: number; size?: number }) {
  const f = FORMAS[lados]
  if (!f) return null
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      {f.faces.map(([pontos, opacidade], i) => (
        <polygon key={i} points={pontos} fill="currentColor" fillOpacity={opacidade} />
      ))}
      {f.arestas && <path d={f.arestas} strokeWidth="1" opacity="0.8" />}
      <text
        x={f.numero.x}
        y={f.numero.y}
        textAnchor="middle"
        fontSize={f.numero.tamanho}
        fontWeight="700"
        fill="currentColor"
        stroke="var(--background)"
        strokeWidth="1.2"
        paintOrder="stroke"
      >
        {lados}
      </text>
    </svg>
  )
}
