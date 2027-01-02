/** Desenha as cenas dos elementos em WebGL. Sem WebGL, `criarCena` devolve nulo e a tela usa a versão parada. */

import { COMUM, FINAL, VERTICE } from './base-das-cenas'
import { cenaDeTranscender } from './cena-de-transcender'
import { DE_AFINIDADE } from './cenas-dos-elementos'
import { ESTIGMAS, QUADRO_DO_ESTIGMA } from './estigmas'
import { desenharTranscender } from './simbolo-de-transcender'

export interface Cena {
  canvas: HTMLCanvasElement
  /** `andamento` vai de 0 a 1; `segundos` corre livre. */
  desenhar: (andamento: number, segundos: number) => void
  /** Ajusta a resolução à tela. `qualidade` de 0 a 1; `curta` é a de um poder comum. */
  medir: (qualidade: number, curta: boolean) => void
  /** Quanto a placa de vídeo leva por pixel desta cena, medido no preparo. */
  msPorPixel: number
  /** O navegador pode tomar o contexto de uma cena guardada. */
  viva: () => boolean
  destruir: () => void
}

/** Onde o símbolo fica, em fração da tela, e o tamanho dele. O CSS usa os mesmos números para o texto. */
export const ALTURA_DO_SIMBOLO = 0.4
export const tamanhoDoSimbolo = (largura: number, altura: number, curta: boolean): number =>
  curta ? Math.min(largura * 0.88, altura * 0.5) : Math.min(largura * 0.72, altura * 0.42)

const LADO = 512
/** O ritual tem letra miúda. */
const LADO_DO_RITUAL = 1024
const LADO_DA_DISTANCIA = 256
/** O símbolo ocupa esta parte da textura: a folga é para a distância continuar fora dele. */
const OCUPA = 0.72
/** Passar disso não se nota num efeito macio, e custa caro em tela grande. */
const MAXIMO_DE_PIXELS = 1_300_000

function carregar(src: string): Promise<HTMLImageElement> {
  const img = new Image()
  img.src = src
  return img.decode().then(() => img)
}

function tela(largura: number, altura: number): CanvasRenderingContext2D {
  const c = document.createElement('canvas')
  c.width = largura
  c.height = altura
  const ctx = c.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('canvas 2d indisponível')
  return ctx
}

/** Opacidade do símbolo em cinza, centrado e com folga. */
function recorte(img: HTMLImageElement, lado: number): CanvasRenderingContext2D {
  const ctx = tela(lado, lado)
  const escala = (lado * OCUPA) / Math.max(img.naturalWidth, img.naturalHeight)
  const [l, a] = [img.naturalWidth * escala, img.naturalHeight * escala]
  ctx.drawImage(img, (lado - l) / 2, (lado - a) / 2, l, a)
  ctx.globalCompositeOperation = 'source-in'
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, lado, lado)
  ctx.globalCompositeOperation = 'destination-over'
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, lado, lado)
  return ctx
}

/** Distância ao quadrado até a parábola mais próxima, numa linha (Felzenszwalb e Huttenlocher). */
function distanciaNaLinha(f: Float64Array): Float64Array {
  const n = f.length
  const d = new Float64Array(n)
  const v = new Int16Array(n)
  const z = new Float64Array(n + 1)
  let k = 0
  z[0] = -Infinity
  z[1] = Infinity
  for (let q = 1; q < n; q++) {
    let s = 0
    do {
      const r = v[k]
      s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r)
    } while (s <= z[k] && --k > -1)
    k++
    v[k] = q
    z[k] = s
    z[k + 1] = Infinity
  }
  k = 0
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++
    d[q] = (q - v[k]) ** 2 + f[v[k]]
  }
  return d
}

function distancias(dentro: (i: number) => boolean, lado: number): Float64Array {
  const grade = Float64Array.from({ length: lado * lado }, (_, i) => (dentro(i) ? 0 : 1e9))
  for (let x = 0; x < lado; x++) {
    const coluna = distanciaNaLinha(Float64Array.from({ length: lado }, (_, y) => grade[y * lado + x]))
    coluna.forEach((v, y) => (grade[y * lado + x] = v))
  }
  for (let y = 0; y < lado; y++) grade.set(distanciaNaLinha(grade.slice(y * lado, (y + 1) * lado)), y * lado)
  return grade.map(Math.sqrt)
}

/** Média com os vizinhos: sem ela, o relevo do líquido fica facetado. */
function suavizar(campo: Float64Array, lado: number): Float64Array {
  const em = (x: number, y: number) => campo[Math.min(lado - 1, Math.max(0, y)) * lado + Math.min(lado - 1, Math.max(0, x))]
  return campo.map((_, i) => {
    const [x, y] = [i % lado, Math.floor(i / lado)]
    let soma = 0
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) soma += em(x + dx, y + dy)
    return soma / 9
  })
}

/** Distância com sinal até o traço: no vermelho, inteira; no azul, só o miolo, dez vezes mais fina. No verde, quanto falta para cima até ele. */
function campoDeDistancia(img: HTMLImageElement): HTMLCanvasElement {
  const lado = LADO_DA_DISTANCIA
  const ctx = recorte(img, lado)
  const pixels = ctx.getImageData(0, 0, lado, lado)
  const cheio = Uint8Array.from({ length: lado * lado }, (_, i) => (pixels.data[i * 4] > 110 ? 1 : 0))
  const fora = distancias((i) => cheio[i] === 1, lado)
  const dentro = distancias((i) => cheio[i] === 0, lado)
  let campo: Float64Array = fora.map((v, i) => v - dentro[i])
  for (let i = 0; i < 5; i++) campo = suavizar(campo, lado)
  const acima = new Float64Array(lado * lado)
  for (let i = 0; i < lado * lado; i++) {
    acima[i] = cheio[i] ? 0 : i < lado ? 255 : Math.min(255, acima[i - lado] + 1)
    pixels.data[i * 4] = Math.round(127.5 + (campo[i] / lado) * 255)
    pixels.data[i * 4 + 1] = acima[i]
    pixels.data[i * 4 + 2] = Math.round(127.5 + (campo[i] / lado) * 2550)
  }
  ctx.putImageData(pixels, 0, 0)
  return ctx.canvas
}

/** 32 letras de uma fonte de símbolos, em 8 x 4. */
async function folhaDeLetras(familia: string, letras: string): Promise<HTMLCanvasElement> {
  const ctx = tela(LADO, LADO / 2)
  const casa = LADO / 8
  const fonte = `${casa * 0.72}px ${familia}`
  await document.fonts.load(fonte)
  ctx.fillRect(0, 0, LADO, LADO / 2)
  ctx.fillStyle = '#fff'
  ctx.font = fonte
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (let i = 0; i < letras.length; i++) ctx.fillText(letras[i], ((i % 8) + 0.5) * casa, (Math.floor(i / 8) + 0.5) * casa, casa * 0.95)
  return ctx.canvas
}

const folhaDeConhecimento = () => folhaDeLetras('SigilosConhecimento', 'abcdefghijklmnopqrstuvwxyzsabert')

/** Sigilos em cima e Estigmas embaixo, em 4 x 2: os dois primeiros se repetem para não sobrar casa vazia. */
async function folhaDeIntencao(): Promise<HTMLCanvasElement> {
  const sigilos = await folhaDeConhecimento()
  const ctx = tela(LADO, LADO)
  const casa = LADO / 4
  const { largura, altura } = QUADRO_DO_ESTIGMA
  const escala = (casa * 0.86) / altura
  ctx.fillRect(0, 0, LADO, LADO)
  ctx.drawImage(sigilos, 0, 0)
  ctx.fillStyle = '#fff'
  for (let i = 0; i < 8; i++) {
    ctx.setTransform(escala, 0, 0, escala, ((i % 4) + 0.5) * casa - (largura / 2) * escala, (Math.floor(i / 4) + 2.5) * casa - (altura / 2) * escala)
    ctx.fill(new Path2D(ESTIGMAS[i % ESTIGMAS.length]))
  }
  return ctx.canvas
}

/** Símbolos que a cena do elemento espalha pela tela. */
const FOLHAS: Record<string, () => Promise<HTMLCanvasElement>> = {
  Conhecimento: folhaDeConhecimento,
  Transmissão: () => folhaDeLetras('SinaisTransmissao', 'abcdefghijklmnopqrstuvwxyz012345'),
  Intenção: folhaDeIntencao,
}

/** Espera o shader compilar sem travar a página, onde o navegador permite. */
async function compilado(gl: WebGLRenderingContext, programa: WebGLProgram): Promise<boolean> {
  const paralelo = gl.getExtension('KHR_parallel_shader_compile')
  while (paralelo && !gl.isContextLost() && !gl.getProgramParameter(programa, paralelo.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 16))
  return Boolean(gl.getProgramParameter(programa, gl.LINK_STATUS))
}

/** Tamanho da amostra, na proporção de um celular. */
const AMOSTRA = [252, 560] as const
/** O relógio do navegador pode andar de 1 em 1 ms: medida mais curta que isto engana. */
const MS_DE_AMOSTRA = 12

/** Desenha a cena fora da tela, dobrando a dose até a medida ser confiável. */
function medirPlaca(gl: WebGLRenderingContext, desenhar: (segundos: number) => void): number {
  const ponto = new Uint8Array(4)
  const tempoDe = (vezes: number): number => {
    const antes = performance.now()
    for (let i = 0; i < vezes; i++) desenhar(i * 0.1)
    // Ler um pixel obriga a placa a terminar.
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, ponto)
    return performance.now() - antes
  }
  // Com mistura ligada, a placa não pode pular os desenhos que ficam por baixo.
  gl.enable(gl.BLEND)
  // O primeiro desenho é o que compila o shader.
  tempoDe(1)
  let vezes = 1
  let tempo = tempoDe(vezes)
  while (tempo < MS_DE_AMOSTRA && vezes < 64) tempo = tempoDe((vezes *= 2))
  // A placa pode estar acordando: vale a melhor medida.
  for (let i = 0; i < 4; i++) tempo = Math.min(tempo, tempoDe(vezes))
  gl.disable(gl.BLEND)
  return tempo / (vezes * AMOSTRA[0] * AMOSTRA[1])
}

async function criarCena(elemento: string, simbolo: string, afinidade: boolean): Promise<Cena | null> {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false })
  if (!gl) return null
  const daAfinidade = afinidade ? DE_AFINIDADE[elemento] : undefined
  const [ritual, img, sigilos] = await Promise.all([
    daAfinidade ? null : desenharTranscender(LADO_DO_RITUAL, OCUPA),
    daAfinidade ? carregar(simbolo) : null,
    FOLHAS[elemento]?.() ?? null,
  ])
  const fragmento = COMUM + (daAfinidade ?? cenaDeTranscender(elemento)) + FINAL

  const programa = gl.createProgram()
  for (const [tipo, fonte] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, fragmento]] as const) {
    const shader = gl.createShader(tipo)
    if (!shader) return null
    gl.shaderSource(shader, fonte)
    gl.compileShader(shader)
    gl.attachShader(programa, shader)
  }
  gl.linkProgram(programa)
  if (!(await compilado(gl, programa))) return null
  gl.useProgram(programa)

  // Um triângulo só, maior que a tela.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const a = gl.getAttribLocation(programa, 'a')
  gl.enableVertexAttribArray(a)
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)

  const u = (nome: string) => gl.getUniformLocation(programa, nome)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
  const texturas = { forma: img ? recorte(img, LADO).canvas : ritual, distancia: img && campoDeDistancia(img), sigilos }
  Object.entries(texturas).forEach(([nome, fonte], i) => {
    if (!fonte) return
    gl.activeTexture(gl.TEXTURE0 + i)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte)
    if (fonte === ritual) gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, fonte === ritual ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.uniform1i(u(nome), i)
  })
  const [uR, uC, uS, uT, uF] = ['R', 'C', 'S', 'T', 'F'].map(u)

  const ajustar = (largura: number, altura: number, simboloEmPixels: number) => {
    canvas.width = Math.max(1, Math.round(largura))
    canvas.height = Math.max(1, Math.round(altura))
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(uR, canvas.width, canvas.height)
    gl.uniform2f(uC, canvas.width / 2, canvas.height * (1 - ALTURA_DO_SIMBOLO))
    gl.uniform1f(uS, simboloEmPixels / OCUPA / 2)
  }
  const desenhar = (andamento: number, segundos: number) => {
    gl.uniform1f(uF, andamento)
    gl.uniform1f(uT, segundos)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  ajustar(...AMOSTRA, tamanhoDoSimbolo(...AMOSTRA, !afinidade))
  const msPorPixel = medirPlaca(gl, (segundos) => desenhar(0.5, segundos))

  return {
    canvas,
    msPorPixel,
    medir(qualidade, curta) {
      const [l, h] = [canvas.clientWidth, canvas.clientHeight]
      const escala = Math.min(devicePixelRatio, Math.sqrt(MAXIMO_DE_PIXELS / (l * h))) * qualidade
      ajustar(l * escala, h * escala, tamanhoDoSimbolo(l, h, curta) * escala)
    },
    desenhar,
    viva: () => !gl.isContextLost(),
    destruir: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  }
}

let guardada: { chave: string; cena: Promise<Cena | null> } | null = null

/**
 * Cena do elemento, criada uma vez e guardada até outra ser pedida. Chamar antes da hora adianta
 * o trabalho: compilar o shader pode levar segundos.
 */
export async function cenaDe(elemento: string, simbolo: string, afinidade: boolean): Promise<Cena | null> {
  const chave = `${elemento} ${afinidade}`
  if (guardada?.chave === chave) {
    const cena = await guardada.cena
    if (cena?.viva()) return cena
  }
  if (guardada?.chave !== chave) guardada?.cena.then((c) => c?.destruir())
  guardada = { chave, cena: criarCena(elemento, simbolo, afinidade).catch(() => null) }
  return guardada.cena
}
