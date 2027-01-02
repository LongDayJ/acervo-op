/**
 * Bônus permanentes de PV, PE (ou PD) e SAN máximos que vêm de origem, trilha e poderes.
 * Valem pelo nome da habilidade, esteja ela na ficha ou implícita na origem ou na trilha; cada uma conta uma vez.
 * Textos: Livro Básico, Sobrevivendo ao Horror e os suplementos do acervo.
 */

import type { FichaPersonagem } from './types'

export type FichaComHabilidades = Pick<FichaPersonagem, 'vig' | 'pre'> &
  Partial<Pick<FichaPersonagem, 'origem' | 'trilha' | 'intAttr' | 'poderesClasse' | 'poderesParanormais'>>

export interface BonusDeRecurso {
  nome: string
  pv: number
  pe: number
  san: number
}

interface Contexto {
  /** 5% de NEX = 1 nível; zero em quem não tem treinamento. Com patentes, o limite de PD. */
  nivel: number
  /** Quantas vezes o atributo entra na conta: uma no valor inicial e uma a cada aumento. */
  vezesDoAtributo: number
  ficha: FichaComHabilidades
  comAfinidade: boolean
}

interface Regra {
  nome: string
  /** Outras grafias do mesmo nome no acervo. */
  tambem?: string[]
  origem?: string
  trilha?: { nome: string; nivel: number }
  ganho: (c: Contexto) => Partial<Omit<BonusDeRecurso, 'nome'>>
}

const REGRAS: readonly Regra[] = [
  { nome: 'Calejado', origem: 'Desgarrado', ganho: ({ nivel }) => ({ pv: nivel }) },
  { nome: 'Cicatrizes Psicológicas', origem: 'Vítima', ganho: ({ nivel }) => ({ san: nivel }) },
  // +1, e mais 1 em NEX 15%, 25%, 35%... até 95%.
  { nome: 'Dedicação', origem: 'Universitário', ganho: ({ nivel }) => ({ pe: 1 + Math.max(0, Math.floor((nivel - 1) / 2)) }) },
  { nome: 'Fôlego de Nadador', tambem: ['Fólego de Nadador'], origem: 'Mergulhador', ganho: () => ({ pv: 5 }) },
  { nome: 'Casca Grossa', trilha: { nome: 'Tropa de Choque', nivel: 2 }, ganho: ({ nivel }) => ({ pv: nivel }) },
  { nome: 'A Força do Saber', trilha: { nome: 'Bibliotecário', nivel: 20 }, ganho: ({ ficha }) => ({ pe: ficha.intAttr ?? 0 }) },
  { nome: 'Vitalidade Reforçada', ganho: ({ nivel }) => ({ pv: nivel }) },
  { nome: 'Vontade Inabalável', ganho: ({ nivel }) => ({ pe: Math.floor(nivel / 2) }) },
  { nome: 'Personalidade Esotérica', ganho: () => ({ pe: 3 }) },
  { nome: 'Combatente Esforçado', ganho: ({ nivel }) => ({ pe: nivel }) },
  // Intelecto no lugar de Presença, se for melhor: o poder diz "pode usar".
  { nome: 'Racionalidade Inflexível', ganho: ({ ficha, vezesDoAtributo }) => ({ pe: Math.max(0, (ficha.intAttr ?? 0) - ficha.pre) * vezesDoAtributo }) },
  // Combatente: PV 24 e +6 por nível, SAN 11 e +2 por nível, no lugar de 20 e +4, 12 e +3.
  { nome: 'Vitalidade Sofrida', ganho: ({ nivel }) => (nivel > 0 ? { pv: 4 + 2 * (nivel - 1), san: -nivel } : {}) },
  { nome: 'Potencial Aprimorado', ganho: ({ nivel, comAfinidade }) => ({ pe: nivel * (comAfinidade ? 2 : 1) }) },
  { nome: 'Sangue de Ferro', ganho: ({ nivel }) => ({ pv: 2 * nivel }) },
]

const normalizar = (texto: string | null | undefined): string =>
  (texto ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/\.$/, '')
    .trim()
    .toLowerCase()

/** De onde vem cada ponto além da classe e dos atributos. Só as habilidades que mudam algum máximo. */
export function bonusDeRecursos(ficha: FichaComHabilidades, { nivel, vezesDoAtributo }: Pick<Contexto, 'nivel' | 'vezesDoAtributo'>): BonusDeRecurso[] {
  const paranormais = ficha.poderesParanormais ?? []
  const naFicha = new Set([...(ficha.poderesClasse ?? []), ...paranormais].map((p) => normalizar(p.nome)))
  const origem = normalizar(ficha.origem)
  const trilha = normalizar(ficha.trilha)

  return REGRAS.flatMap((r) => {
    const nomes = [r.nome, ...(r.tambem ?? [])].map(normalizar)
    const tem =
      nomes.some((n) => naFicha.has(n)) ||
      (r.origem !== undefined && normalizar(r.origem) === origem) ||
      (r.trilha !== undefined && normalizar(r.trilha.nome) === trilha && nivel >= r.trilha.nivel)
    if (!tem) return []
    const comAfinidade = paranormais.some((p) => p.comAfinidade && nomes.includes(normalizar(p.nome)))
    const { pv = 0, pe = 0, san = 0 } = r.ganho({ nivel, vezesDoAtributo, ficha, comAfinidade })
    return pv || pe || san ? [{ nome: r.nome, pv, pe, san }] : []
  })
}

export const somaDosBonus = (bonus: readonly BonusDeRecurso[]): Omit<BonusDeRecurso, 'nome'> =>
  bonus.reduce((t, b) => ({ pv: t.pv + b.pv, pe: t.pe + b.pe, san: t.san + b.san }), { pv: 0, pe: 0, san: 0 })

/** O que depende de uma escolha que a ficha não guarda: o jogador soma à mão. */
export function bonusParaConferir(ficha: Pick<FichaComHabilidades, 'trilha'>, nivel: number): string | null {
  if (normalizar(ficha.trilha) !== 'monstruoso' || nivel < 2) return null
  return nivel >= 8
    ? 'Monstruoso: o elemento escolhido muda o atributo do PE e, em Morte, soma a Força aos PV. Some à mão.'
    : 'Monstruoso de Morte soma a Força aos PV. Some à mão.'
}
