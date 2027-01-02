/**
 * Símbolo do ritual Transcender, redesenhado traço a traço para a cena poder escrevê-lo na ordem.
 * Coordenadas de um quadro de 874 × 874, com o centro em (437, 437).
 */

const QUADRO = 874
const CENTRO = { x: 429, y: 463 }

type Ponto = readonly [number, number]
/** `u` vai de 0 a 1 ao longo do traço. */
type Curva = (u: number) => Ponto

const reta = (a: Ponto, b: Ponto): Curva => (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
/** Ângulos em graus, no sentido do relógio a partir da direita. */
const arco = (x: number, y: number, raio: number, de: number, ate: number): Curva => (u) => {
  const a = ((de + (ate - de) * u) * Math.PI) / 180
  return [x + Math.cos(a) * raio, y + Math.sin(a) * raio]
}

/** Curva, espessura e o intervalo da escrita (0 a 1) em que ela aparece. */
const TRACOS: readonly (readonly [Curva, number, number, number])[] = [
  [arco(CENTRO.x, CENTRO.y, 272, -90, 270), 9, 0, 0.2],
  [arco(CENTRO.x, CENTRO.y, 328, 90, 450), 11, 0.1, 0.32],
  [reta([426, 205], [206, 598]), 9, 0.26, 0.34],
  [reta([206, 598], [662, 598]), 9, 0.34, 0.42],
  [reta([662, 598], [426, 205]), 9, 0.42, 0.5],
  [reta([447, 35], [69, 700]), 13, 0.46, 0.55],
  [reta([47, 661], [827, 661]), 11, 0.54, 0.63],
  [reta([799, 708], [401, 18]), 13, 0.62, 0.71],
  [reta([426, 205], [426, 852]), 10, 0.68, 0.78],
  [arco(CENTRO.x, CENTRO.y, 391, 141, 40), 9, 0.76, 0.9],
  // Miolo: círculos soltos, finos.
  [arco(531, 515, 74, -60, 300), 5, 0.5, 0.64],
  [arco(506, 462, 35, 0, 360), 2.5, 0.56, 0.66],
  [arco(389, 385, 103, -90, 60), 4, 0.52, 0.66],
  [arco(271, 558, 35, 0, 360), 2.5, 0.58, 0.68],
  [arco(295, 546, 22, 0, 360), 2.5, 0.62, 0.7],
  [arco(262, 520, 148, -62, 32), 4, 0.54, 0.68],
  [arco(262, 520, 96, -62, 48), 2.5, 0.58, 0.7],
  [arco(426, 690, 52, 200, -20), 3, 0.74, 0.84],
  [arco(426, 690, 32, 200, -20), 3, 0.76, 0.86],
  [arco(390, 410, 190, 232, 170), 3, 0.3, 0.42],
  [arco(405, 410, 190, 232, 170), 3, 0.32, 0.44],
  [arco(468, 410, 190, -52, 10), 3, 0.34, 0.46],
  [arco(453, 410, 190, -52, 10), 3, 0.36, 0.48],
]

/** As frases do ritual. A fonte de sigilos não tem acento. */
const FORA = 'abra sua percepcao a uma infinidade superior '
const DENTRO = 'a sua mente torna se involucro inerte para poderes que te formam '
const TRIANGULO = 'descubra e perceba o real proposito da sua propria entidade'

/** Sorteio de semente fixa: o símbolo sai sempre igual. */
function sorteio(semente: number): () => number {
  let s = semente
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

function quadro(lado: number, ocupa: number, fundo: string): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = lado
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('canvas 2d indisponível')
  ctx.fillStyle = fundo
  ctx.fillRect(0, 0, lado, lado)
  const escala = (lado * ocupa) / QUADRO
  ctx.setTransform(escala, 0, 0, escala, lado / 2 - (QUADRO / 2) * escala, lado / 2 - (QUADRO / 2) * escala)
  ctx.lineCap = 'round'
  return ctx
}

const cinza = (v: number): string => `rgb(${Math.round(v * 255)},${Math.round(v * 255)},${Math.round(v * 255)})`

/** Vermelho: traço. Verde: quando é escrito. Azul: só os sigilos. */
export async function desenharTranscender(lado: number, ocupa: number): Promise<HTMLCanvasElement> {
  await document.fonts.load('24px SigilosConhecimento')
  const tinta = quadro(lado, ocupa, '#000')
  const ordem = quadro(lado, ocupa, '#fff')
  const letras = quadro(lado, ocupa, '#000')
  const r = sorteio(41)
  // Onde dois traços se cruzam, vale o que foi escrito antes.
  ordem.globalCompositeOperation = 'darken'

  for (const [curva, largura, de, ate] of TRACOS) {
    const partes = 72
    for (let i = 0; i < partes; i++) {
      const [a, b] = [curva(i / partes), curva((i + 1) / partes)]
      ordem.strokeStyle = cinza(de + (ate - de) * (i / partes))
      ordem.lineWidth = largura * 2.6
      ordem.beginPath()
      ordem.moveTo(...a)
      ordem.lineTo(...b)
      ordem.stroke()
    }
    // Pincel seco: um corpo e dois fios que fogem dele.
    for (const [fuga, peso] of [[0, 0.8], [largura * 0.5, 0.22], [largura * 0.62, 0.16]] as const) {
      const [f1, f2, torto] = [r() * 6, r() * 6, r() > 0.5 ? 1 : -1]
      tinta.strokeStyle = '#fff'
      let [x, y] = curva(0)
      for (let i = 1; i <= partes; i++) {
        const u = i / partes
        const [px, py] = curva(u)
        const desvio = fuga * torto * (0.7 + 0.5 * Math.sin(u * 9 + f1)) + Math.sin(u * 23 + f2) * largura * 0.05
        const [dx, dy] = [px - curva(u - 1 / partes)[0], py - curva(u - 1 / partes)[1]]
        const n = Math.hypot(dx, dy) || 1
        const [qx, qy] = [px - (dy / n) * desvio, py + (dx / n) * desvio]
        // As pontas afinam.
        tinta.lineWidth = largura * peso * Math.min(1, 0.25 + Math.min(u, 1 - u) * 14)
        if (fuga === 0 || r() > 0.12) {
          tinta.beginPath()
          tinta.moveTo(x, y)
          tinta.lineTo(qx, qy)
          tinta.stroke()
        }
        ;[x, y] = [qx, qy]
      }
    }
  }
  tinta.fillStyle = '#fff'
  tinta.beginPath()
  tinta.arc(468, 345, 17, 0, 7)
  tinta.fill()
  ordem.fillStyle = cinza(0.62)
  ordem.beginPath()
  ordem.arc(468, 345, 22, 0, 7)
  ordem.fill()

  letras.fillStyle = '#fff'
  letras.textAlign = 'center'
  letras.textBaseline = 'middle'
  const escrever = (letra: string, [x, y]: Ponto, giro: number, tamanho: number, quando: number) => {
    letras.save()
    letras.translate(x, y)
    letras.rotate(giro)
    letras.font = `${tamanho}px SigilosConhecimento`
    letras.fillText(letra, 0, 0)
    letras.restore()
    ordem.fillStyle = cinza(quando)
    ordem.beginPath()
    ordem.arc(x, y, tamanho * 0.62, 0, 7)
    ordem.fill()
  }
  const emVolta = (texto: string, raio: number, de: number, ate: number, tamanho: number, t0: number, t1: number) =>
    [...texto].forEach((letra, i) => {
      const u = (i + 0.5) / texto.length
      const graus = de + (ate - de) * u
      escrever(letra, arco(CENTRO.x, CENTRO.y, raio, graus, graus)(0), ((graus + 90) * Math.PI) / 180, tamanho, t0 + (t1 - t0) * u)
    })
  const naReta = (texto: string, a: Ponto, b: Ponto, tamanho: number, t0: number, t1: number) =>
    [...texto].forEach((letra, i) => {
      const u = (i + 0.5) / texto.length
      escrever(letra, reta(a, b)(u), Math.atan2(b[1] - a[1], b[0] - a[0]), tamanho, t0 + (t1 - t0) * u)
    })
  emVolta(FORA, 352, -202, 22, 25, 0.5, 0.92)
  emVolta(DENTRO, 300, -90, 270, 23, 0.36, 0.84)
  emVolta('abra sua percepcao', 360, 138, 44, 22, 0.8, 0.97)
  naReta(TRIANGULO.slice(0, 20), [216, 540], [400, 214], 21, 0.55, 0.7)
  naReta(TRIANGULO.slice(20, 40), [452, 214], [650, 556], 21, 0.64, 0.8)
  naReta(TRIANGULO.slice(40), [236, 629], [640, 629], 23, 0.74, 0.9)
  escrever('c', [429, 118], 0, 24, 0.9)
  escrever('i', [112, 640], 0, 24, 0.94)
  escrever('t', [748, 640], 0, 24, 0.97)

  const [t, o, l] = [tinta, ordem, letras].map((c) => c.getImageData(0, 0, lado, lado))
  for (let i = 0; i < t.data.length; i += 4) {
    t.data[i] = Math.max(t.data[i], l.data[i])
    t.data[i + 1] = o.data[i]
    t.data[i + 2] = l.data[i]
  }
  tinta.putImageData(t, 0, 0)
  return tinta.canvas
}
