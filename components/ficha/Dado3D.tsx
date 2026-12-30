'use client'

/** d20 em 3D desenhado num canvas: enquanto `rolando`, entra quicando e para com `numero` de frente. */

import { useEffect, useRef } from 'react'

type Vetor = readonly [number, number, number]

const TAMANHO = 60
const RAIO = 28
const GIRO_TOTAL = 14
const ENTRADA_PX = 140
const ALTURA_DO_QUIQUE_PX = 22

const normalizar = ([x, y, z]: Vetor): Vetor => {
  const n = Math.hypot(x, y, z) || 1
  return [x / n, y / n, z / n]
}

const meio = (a: Vetor, b: Vetor, c: Vetor): Vetor => normalizar([a[0] + b[0] + c[0], a[1] + b[1] + c[1], a[2] + b[2] + c[2]])

/** Gira `v` em volta do eixo unitário `k` (fórmula de Rodrigues). */
function girar([x, y, z]: Vetor, [a, b, c]: Vetor, angulo: number): Vetor {
  const cos = Math.cos(angulo)
  const sen = Math.sin(angulo)
  const d = (a * x + b * y + c * z) * (1 - cos)
  return [x * cos + (b * z - c * y) * sen + a * d, y * cos + (c * x - a * z) * sen + b * d, z * cos + (a * y - b * x) * sen + c * d]
}

const FACES: ReadonlyArray<Vetor> = [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
]

/** Icosaedro já virado com a face 0 para quem olha e um vértice dela para cima. */
const VERTICES: ReadonlyArray<Vetor> = (() => {
  const f = (1 + Math.sqrt(5)) / 2
  const crus: Vetor[] = [
    [-1, f, 0], [1, f, 0], [-1, -f, 0], [1, -f, 0], [0, -1, f], [0, 1, f],
    [0, -1, -f], [0, 1, -f], [f, 0, -1], [f, 0, 1], [-f, 0, -1], [-f, 0, 1],
  ]
  const unitarios = crus.map(normalizar)
  const frente = meio(unitarios[0], unitarios[11], unitarios[5])
  const eixo = normalizar([frente[1], -frente[0], 0])
  const deFrente = unitarios.map((v) => girar(v, eixo, Math.acos(frente[2])))
  const sobra = Math.PI / 2 - Math.atan2(deFrente[0][1], deFrente[0][0])
  return deFrente.map((v) => girar(v, [0, 0, 1], sobra))
})()

const EIXO_DO_GIRO = normalizar([1, 0.7, 0.3])

function desenhar(g: CanvasRenderingContext2D, giro: number, numero: number, cor: string, corDoNumero: string) {
  const vertices = VERTICES.map((v) => girar(v, EIXO_DO_GIRO, giro))
  const centro = TAMANHO / 2
  g.clearRect(0, 0, TAMANHO, TAMANHO)
  FACES.forEach((face, indice) => {
    const [a, b, c] = face.map((i) => vertices[i])
    const normal = meio(a, b, c)
    if (normal[2] <= 0) return // de costas: não aparece
    g.beginPath()
    g.moveTo(centro + a[0] * RAIO, centro - a[1] * RAIO)
    g.lineTo(centro + b[0] * RAIO, centro - b[1] * RAIO)
    g.lineTo(centro + c[0] * RAIO, centro - c[1] * RAIO)
    g.closePath()
    g.fillStyle = cor
    g.fill()
    g.fillStyle = `rgba(0,0,0,${(0.55 * (1 - normal[2])).toFixed(2)})`
    g.fill()
    g.strokeStyle = 'rgba(255,255,255,.45)'
    g.lineWidth = 1
    g.stroke()
    if (indice !== 0 || normal[2] < 0.6) return
    g.globalAlpha = Math.min(1, (normal[2] - 0.6) * 2.6)
    g.fillStyle = corDoNumero
    g.font = '800 13px sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(String(numero), centro + normal[0] * RAIO * 0.8, centro - normal[1] * RAIO * 0.8 + 1)
    g.globalAlpha = 1
  })
}

interface Props {
  numero: number
  rolando: boolean
  duracaoMs: number
  /** Classes de cor: `text-*` pinta o dado, `border-*` o número. */
  className: string
  /** Lado do desenho em px. */
  tamanho?: number
}

export default function Dado3D({ numero, rolando, duracaoMs, className, tamanho = TAMANHO }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const g = canvas?.getContext('2d')
    if (!canvas || !g) return
    const escala = window.devicePixelRatio || 1
    canvas.width = tamanho * escala
    canvas.height = tamanho * escala
    const zoom = (escala * tamanho) / TAMANHO
    g.setTransform(zoom, 0, 0, zoom, 0, 0)
    // As cores vêm do tema, pelas classes do próprio canvas.
    const estilo = getComputedStyle(canvas)
    const cor = estilo.color
    const corDoNumero = estilo.borderTopColor

    if (!rolando) {
      canvas.style.transform = ''
      desenhar(g, 0, numero, cor, corDoNumero)
      return
    }
    const inicio = performance.now()
    let quadro = requestAnimationFrame(function passo(agora) {
      const t = Math.min(1, Math.max(0, (agora - inicio) / duracaoMs))
      const falta = (1 - t) ** 3
      const quique = Math.abs(Math.sin((1 - falta) * Math.PI * 3)) * falta * ALTURA_DO_QUIQUE_PX
      canvas.style.transform = `translate(${falta * ENTRADA_PX}px, ${-quique}px)`
      desenhar(g, falta * GIRO_TOTAL, numero, cor, corDoNumero)
      if (t < 1) quadro = requestAnimationFrame(passo)
    })
    return () => cancelAnimationFrame(quadro)
  }, [numero, rolando, duracaoMs, className, tamanho])

  return <canvas ref={ref} aria-hidden="true" style={{ width: tamanho, height: tamanho }} className={`pointer-events-none relative z-10 shrink-0 ${className}`} />
}
