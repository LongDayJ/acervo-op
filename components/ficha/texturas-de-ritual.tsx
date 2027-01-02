/** Fundo por elemento do cartão de ritual e dos cabeçalhos paranormais. Tudo desenhado aqui: CSS e SVG em data URI. */

import type { CSSProperties } from 'react'

const svg = (corpo: string, largura = 800) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${largura}' height='800'>${corpo}</svg>`)}")`

// Manchas largas e macias, sem grão: frequência baixa e poucas oitavas.
const veu = (frequencia: string, rgb: string, forca: string, semente: number, oitavas = 2, distorcao = 0) =>
  svg(`<filter id='f' x='-25%' y='-25%' width='150%' height='150%' color-interpolation-filters='sRGB'><feTurbulence type='fractalNoise' baseFrequency='${frequencia}' numOctaves='${oitavas}' seed='${semente}' stitchTiles='stitch' result='n'/>${distorcao ? `<feTurbulence type='fractalNoise' baseFrequency='0.006' numOctaves='2' seed='${semente + 1}' stitchTiles='stitch' result='d'/><feDisplacementMap in='n' in2='d' scale='${distorcao}' xChannelSelector='R' yChannelSelector='G'/>` : ''}<feColorMatrix values='0 0 0 0 ${rgb.split(' ')[0]}  0 0 0 0 ${rgb.split(' ')[1]}  0 0 0 0 ${rgb.split(' ')[2]}  0 0 0 ${forca}'/></filter><rect width='800' height='800' filter='url(#f)'/>`)

// Manchas de borda definida, como sangue que secou: o alfa é cortado em vez de esfumaçado.
const crosta = (frequencia: string, rgb: string, corte: string, semente: number) =>
  svg(`<filter id='f' x='-25%' y='-25%' width='150%' height='150%' color-interpolation-filters='sRGB'><feTurbulence type='fractalNoise' baseFrequency='${frequencia}' numOctaves='4' seed='${semente}' result='n'/><feTurbulence type='fractalNoise' baseFrequency='0.03' numOctaves='3' seed='${semente + 1}' result='d'/><feDisplacementMap in='n' in2='d' scale='45' xChannelSelector='R' yChannelSelector='G'/><feColorMatrix values='0 0 0 0 ${rgb.split(' ')[0]}  0 0 0 0 ${rgb.split(' ')[1]}  0 0 0 0 ${rgb.split(' ')[2]}  0 0 0 ${corte}'/></filter><rect width='800' height='800' filter='url(#f)'/>`)

// Raios: o trecho é quebrado ao meio várias vezes, com desvio sorteado. Sorteio fixo.
type Ponto = [number, number]
const raios = (() => {
  let n = 4211
  const sorteio = () => (n = (n * 48271) % 2147483647) / 2147483647
  const quebrar = (ini: Ponto, fim: Ponto, desvio: number): Ponto[] => {
    if (desvio < 2.5) return [ini, fim]
    const meio: Ponto = [(ini[0] + fim[0]) / 2 + (sorteio() - 0.5) * desvio, (ini[1] + fim[1]) / 2 + (sorteio() - 0.5) * desvio * 0.45]
    return [...quebrar(ini, meio, desvio * 0.52), ...quebrar(meio, fim, desvio * 0.52).slice(1)]
  }
  const caminho = (pontos: Ponto[]) => 'M' + pontos.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')
  // Afina até a ponta: o caminho é cortado em pedaços, cada um com traço menor que o anterior.
  const afinado = (pontos: Ponto[], largura: number, cor: string, opacidade: number) => {
    const pedacos = 6
    const passo = Math.ceil((pontos.length - 1) / pedacos)
    return Array.from({ length: pedacos }, (_, i) => {
      const trecho = pontos.slice(i * passo, (i + 1) * passo + 1)
      return trecho.length < 2 ? '' : `<path d='${caminho(trecho)}' stroke='${cor}' stroke-width='${(largura * (1 - i * 0.14)).toFixed(2)}' opacity='${opacidade}'/>`
    }).join('')
  }
  // Clarão largo e borrado, halo colorido e um miolo quase branco.
  const luz = (pontos: Ponto[], escala: number, cor: string) =>
    `<g filter='url(#longe)'>${afinado(pontos, 16 * escala, cor, 0.5)}</g><g filter='url(#perto)'>${afinado(pontos, 6 * escala, cor, 0.85)}</g>${afinado(pontos, 1.8 * escala, '#fffaff', 0.95)}`
  const galhos = (pontos: Ponto[], escala: number, cor: string, nivel: number): string =>
    [0.18, 0.37, 0.55, 0.74]
      .map((t) => {
        const de = pontos[Math.floor(t * (pontos.length - 1))]
        const lado = sorteio() > 0.5 ? 1 : -1
        const tamanho = (30 + sorteio() * 55) * (nivel === 0 ? 1 : 0.5)
        const galho = quebrar(de, [de[0] + lado * tamanho * 0.75, de[1] + tamanho], tamanho * 0.45)
        return luz(galho, escala * 0.4, cor) + (nivel === 0 && sorteio() > 0.4 ? galhos(galho, escala * 0.4, cor, 1) : '')
      })
      .join('')
  const raio = (ini: Ponto, fim: Ponto, escala: number, cor: string) => {
    const tronco = quebrar(ini, fim, 90)
    return galhos(tronco, escala, cor, 0) + luz(tronco, escala, cor)
  }
  const borrao = (id: string, raio: number) => `<filter id='${id}' x='-50%' y='-50%' width='200%' height='200%'><feGaussianBlur stdDeviation='${raio}'/></filter>`
  return svg(
    `<defs>${borrao('longe', 9)}${borrao('perto', 2.2)}</defs><g fill='none' stroke-linecap='round' stroke-linejoin='round'>${raio([446, -20], [404, 250], 1, '#b56bff')}${raio([492, 230], [430, 560], 0.7, '#ff6fd6')}${raio([-10, 330], [58, 520], 0.55, '#d27bff')}</g>`,
    500,
  )
})()

// Espiral traçada à mão. É uma forma preenchida, e não um traço, para a espessura variar ao longo da linha.
const espiral = (() => {
  const voltas = 15
  const passos = voltas * 120
  let n = 1337
  const sorteio = () => (n = (n * 48271) % 2147483647) / 2147483647
  // Ruído suave: valores sorteados a cada `vao` passos, ligados por interpolação.
  const ruido = (vao: number) => {
    const valores = Array.from({ length: Math.ceil(passos / vao) + 2 }, () => sorteio() - 0.5)
    return (i: number) => {
      const k = Math.floor(i / vao)
      const f = (1 - Math.cos(((i % vao) / vao) * Math.PI)) / 2
      return valores[k] * (1 - f) + valores[k + 1] * f
    }
  }
  const ondulacao = ruido(47)
  const tremor = ruido(11)
  const pressao = ruido(83)
  const dentro: string[] = []
  const fora: string[] = []
  for (let i = 0; i <= passos; i++) {
    const t = (i / passos) * voltas * Math.PI * 2
    const inicio = Math.min(1, i / 220)
    const r = 4 + (i / passos) * 380 + (ondulacao(i) * 11 + tremor(i) * 3) * inicio
    // Engrossa de leve do centro para fora, oscila como a pressão da caneta e afina na ponta.
    const base = 2.1 + (i / passos) * 2.1
    const meia = Math.max(0.6, base + pressao(i) * 2.4) * Math.min(1, (passos - i) / 160 + 0.2)
    const ponto = (raio: number) => `${(400 + Math.cos(t) * raio).toFixed(1)} ${(400 + Math.sin(t) * raio).toFixed(1)}`
    dentro.push(ponto(r - meia))
    fora.push(ponto(r + meia))
  }
  return svg(`<path d='M${dentro.join(' L')} L${fora.reverse().join(' L')} Z' fill='#fff' opacity='0.17'/>`)
})()

// A frase em sigilos, linha após linha. A fonte não tem letra acentuada.
const FRASE = 'Saber tudo e perder tudo'
// Cada linha começa em uma palavra diferente, para não formar colunas.
const PALAVRAS = FRASE.split(' ')
const SIGILOS = Array.from({ length: 40 }, (_, linha) =>
  Array.from({ length: 30 }, (_, i) => PALAVRAS[(linha * 2 + i) % PALAVRAS.length]).join(' '),
)

/** Imagens de 560 x 200 px que emendam na vertical: cobrem cartão largo e cartão alto. */
const IMAGEM_QUE_REPETE: CSSProperties = { backgroundPosition: '100% 50%', backgroundSize: 'max(100%, 560px) auto', backgroundRepeat: 'repeat-y' }

const TEXTURAS: Record<string, CSSProperties> = {
  // Dourado liso com moldura; os sigilos entram em FundoDoElemento
  Conhecimento: { backgroundColor: '#3a2507', backgroundImage: `radial-gradient(ellipse at 70% 10%, rgba(214,158,38,0.28), transparent 60%), linear-gradient(180deg, #4a3009, #2b1b04)`, boxShadow: 'inset 0 0 0 1px rgba(246,213,133,0.55), inset 0 0 0 5px rgba(30,18,3,0.9), inset 0 0 0 6px rgba(246,213,133,0.35)' },
  // Espiral
  Morte: { backgroundColor: '#0e0f11', backgroundImage: `radial-gradient(circle at 60% 50%, transparent 30%, rgba(14,15,17,0.6) 95%), ${espiral}`, backgroundPosition: '0 0, calc(50% + 70px) 50%', backgroundRepeat: 'repeat, no-repeat' },
  // Sangue seco: crostas escuras sobre marrom avermelhado
  Sangue: { backgroundColor: '#3a0f0a', backgroundImage: `radial-gradient(ellipse at 50% 50%, transparent 45%, rgba(10,2,1,0.55)), ${crosta('0.011', '0.14 0.025 0.015', '14 -7.6', 31)}, ${crosta('0.008', '0.36 0.055 0.035', '10 -5.1', 17)}, ${crosta('0.02', '0.09 0.015 0.01', '16 -9.6', 53)}` },
  // Tempestade roxa e violeta
  Energia: { backgroundColor: '#170a33', backgroundImage: `${raios}, radial-gradient(ellipse at 90% 4%, rgba(208,140,255,0.55), transparent 34%), radial-gradient(ellipse at 6% 82%, rgba(255,92,200,0.34), transparent 36%), radial-gradient(ellipse at 96% 74%, rgba(255,122,217,0.3), transparent 30%), ${veu('0.009 0.02', '0.95 0.45 0.85', '2 -1.15', 33, 4, 120)}, ${veu('0.006 0.014', '0.55 0.3 0.95', '2.3 -1.05', 21, 5, 120)}, ${veu('0.005 0.01', '0.07 0.02 0.16', '2.4 -1', 4, 4, 90)}`, backgroundPosition: 'right top, 0 0, 0 0, 0 0, 0 0, 0 0', backgroundRepeat: 'no-repeat, repeat, repeat, repeat, repeat, repeat' },
  // Névoa
  Medo: { backgroundColor: '#545a5c', backgroundImage: `${veu('0.007 0.012', '0.82 0.85 0.86', '1.7 -0.8', 11, 5, 170)}, ${veu('0.004', '0.16 0.18 0.19', '1.1 -0.45', 3)}` },
  // Metal da Coroa de Espinhos, coberto de aguilhões
  Intenção: { backgroundColor: '#3a0a07', backgroundImage: `url('/elementos/intencao-cartao.webp')`, ...IMAGEM_QUE_REPETE },
  // Tela cheia de Sinais, com linhas fora do lugar
  Transmissão: { backgroundColor: '#052a1a', backgroundImage: `url('/elementos/transmissao-cartao.webp')`, ...IMAGEM_QUE_REPETE },
}

const NEUTRO: CSSProperties = { backgroundColor: '#23272f' }

export const temTextura = (elemento: string | undefined): boolean => Boolean(elemento && TEXTURAS[elemento])

export function texturaDoElemento(elemento: string | undefined): CSSProperties {
  return (elemento && TEXTURAS[elemento]) || NEUTRO
}

/** Camada de sigilos atrás do texto; só Conhecimento tem. O pai precisa de `relative isolate overflow-hidden`. */
export function FundoDoElemento({ elemento }: { elemento: string | undefined }) {
  if (elemento !== 'Conhecimento') return null
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 select-none overflow-hidden whitespace-nowrap p-2 font-sigilos text-[30px] leading-[46px] text-[#f2cd74] opacity-[0.15]"
    >
      {SIGILOS.map((linha, i) => (
        <p key={i}>{linha}</p>
      ))}
    </div>
  )
}
