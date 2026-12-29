/** Visuais do retrato. Vão no link (?tema=), então trocar de tema é copiar o link de novo. */

export const TEMAS_DE_RETRATO = {
  floresta: { nome: 'Segredo na Floresta', largura: 1000, altura: 500 },
  desconjuracao: { nome: 'Desconjuração', largura: 650, altura: 350 },
  natal: { nome: 'Natal Macabro', largura: 640, altura: 360 },
  calamidade: { nome: 'Calamidade', largura: 600, altura: 425 },
  ilha: { nome: 'Segredo na Ilha', largura: 750, altura: 390 },
  sinais: { nome: 'Sinais do Outro Lado', largura: 575, altura: 300 },
  quarentena: { nome: 'Quarentena', largura: 500, altura: 280 },
  hexatombe: { nome: 'Hexatombe', largura: 575, altura: 350 },
  vigilia: { nome: 'Vigília', largura: 480, altura: 270 },
} as const

export type TemaDeRetrato = keyof typeof TEMAS_DE_RETRATO

export function temaDoRetrato(valor: unknown): TemaDeRetrato {
  return typeof valor === 'string' && Object.hasOwn(TEMAS_DE_RETRATO, valor) ? (valor as TemaDeRetrato) : 'floresta'
}
