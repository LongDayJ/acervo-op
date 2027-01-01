/** Efeitos numéricos das modificações (OPRPG). Os demais são só texto. */

import type { EquipItem } from './types'

export interface EfeitosDeArma {
  /** Bônus no teste de ataque. */
  ataque: number
  /** Bônus fixo no dano. */
  dano: number
  /** Dados a mais, do mesmo tipo do dano da arma. */
  dados: number
  /** Quanto a margem de ameaça aumenta. */
  margem: number
}

const ARMA: Record<string, Partial<EfeitosDeArma>> = {
  certeira: { ataque: 2 },
  alongada: { ataque: 2 },
  cruel: { dano: 2 },
  'calibre grosso': { dados: 1 },
  perigosa: { margem: 2 },
  'mira laser': { margem: 2 },
}

const ESPACOS: Record<string, number> = {
  discreta: -1,
  'discreta (proteção)': -1,
  discreto: -1,
  blindada: 1,
  'reforçada': 1,
}

const chave = (nome: string) => nome.trim().toLowerCase()

export function efeitosDeArma(item: EquipItem | undefined): EfeitosDeArma {
  const total: EfeitosDeArma = { ataque: 0, dano: 0, dados: 0, margem: 0 }
  for (const m of item?.modificacoes ?? []) {
    const e = ARMA[chave(m.nome)]
    total.ataque += e?.ataque ?? 0
    total.dano += e?.dano ?? 0
    total.dados += e?.dados ?? 0
    total.margem += e?.margem ?? 0
  }
  return total
}

/** Espaços que o item ocupa já com as modificações (nunca abaixo de 0). */
export function espacosDoItem(item: EquipItem): number {
  const base = Number.isFinite(item.espacos) ? item.espacos : 0
  const ajuste = (item.modificacoes ?? []).reduce((soma, m) => soma + (ESPACOS[chave(m.nome)] ?? 0), 0)
  return Math.max(0, base + ajuste)
}

/** Acrescenta dados ao primeiro grupo da fórmula: "1d12" com 1 dado vira "2d12". */
export function comDadosExtras(formula: string, dados: number): string {
  if (!dados) return formula
  return formula.replace(/^(\s*)(\d+)(d\d+)/i, (_, espaco: string, n: string, d: string) => `${espaco}${Number(n) + dados}${d}`)
}

/** Soma um bônus fixo à fórmula ("2d6+1d8+3"). Fora desse padrão ela fica como está. */
export function comBonus(formula: string, bonus: number): string {
  const m = formula.replace(/\s+/g, '').match(/^(\d+d\d+(?:\+\d+d\d+)*)([+-]\d+)?$/i)
  if (!bonus || !m) return formula
  const total = Number(m[2] ?? 0) + bonus
  return total === 0 ? m[1] : `${m[1]}${total > 0 ? '+' : ''}${total}`
}

/** "19/x2" com margem +2 vira "17/x2". Texto fora do padrão do livro fica como está. */
export function criticoComMargem(critico: string, margem: number): string {
  const m = critico.trim().match(/^(\d{1,2})?\s*\/?\s*(?:x(\d))?$/i)
  if (!margem || !critico.trim() || !m) return critico
  return `${Number(m[1] ?? 20) - margem}/x${m[2] ?? 2}`
}

/** "19/x3", "19" ou "x3": margem (padrão 20) e multiplicador (padrão 2). Texto fora disso usa os padrões. */
export function lerCritico(critico: string): { margem: number; multiplicador: number } {
  const m = critico.trim().match(/^(\d{1,2})?\s*\/?\s*(?:x(\d))?$/i)
  return { margem: Number(m?.[1] ?? 20), multiplicador: Number(m?.[2] ?? 2) }
}

/** No crítico multiplicam-se os dados, não o bônus fixo: "1d12+5" x3 vira "3d12+5". */
export function danoCritico(formula: string, multiplicador: number): string {
  return formula.replace(/^(\s*)(\d+)(d\d+)/i, (_, espaco: string, n: string, d: string) => `${espaco}${Number(n) * multiplicador}${d}`)
}

/**
 * Crítico brutal: os dados da arma (já com os extras de modificação) valem o máximo e só os que o
 * multiplicador acrescenta são rolados: "1d12+5" x2 vira "1d12+17". Fórmula fora do padrão segue o crítico comum.
 */
export function danoCriticoBrutal(formula: string, multiplicador: number): { formula: string; garantido: number } {
  const m = formula.replace(/\s+/g, '').match(/^(\d+)d(\d+)([+-]\d+)?$/i)
  if (!m || multiplicador < 2) return { formula: danoCritico(formula, multiplicador), garantido: 0 }
  const quantidade = Number(m[1])
  const lados = Number(m[2])
  const garantido = quantidade * lados
  const bonus = garantido + Number(m[3] ?? 0)
  return { formula: `${quantidade * (multiplicador - 1)}d${lados}${bonus >= 0 ? '+' : ''}${bonus}`, garantido }
}
