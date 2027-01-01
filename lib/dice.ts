/** Rolagem de dados (client-side), com sorteio por crypto e sem viés de módulo. */

export type ModoPericia = 'maior' | 'menor'

export interface ResultadoPericia {
  tipo: 'pericia'
  nome: string
  /** Todos os d20 rolados. */
  dados: number[]
  modo: ModoPericia
  /** Dado considerado (o maior, ou o menor se o atributo é 0). */
  escolhido: number
  bonus: number
  total: number
}

export type ModoMonte = 'somar' | 'maior'

export interface ResultadoFormula {
  tipo: 'formula'
  formula: string
  /** Título no lugar da fórmula (ex.: "Dano: Acha"). */
  rotulo?: string
  dados: number[]
  bonus: number
  total: number
  /** Só nas rolagens montadas por botões. */
  modo?: ModoMonte
  /** Para cada dado de `dados`, se ele conta no total (false = descartado por "pegar o maior"). */
  mantidos?: boolean[]
}

export type Resultado = (ResultadoPericia | ResultadoFormula) & { id: number; hora: string }

/** Sorteia 1..lados sem viés (rejeita a faixa que causaria viés de módulo). */
export function rolarDado(lados: number): number {
  if (!Number.isInteger(lados) || lados < 2) throw new RangeError('Dado inválido')
  const limite = Math.floor(0x100000000 / lados) * lados
  const buf = new Uint32Array(1)
  let x: number
  do {
    crypto.getRandomValues(buf)
    x = buf[0]
  } while (x >= limite)
  return (x % lados) + 1
}

/**
 * Teste de perícia: 1d20 por ponto de atributo-base, fica o maior.
 * Atributo 0: rola 2d20 e fica o menor. Soma o bônus da perícia.
 */
/**
 * Quantos d20 o teste rola. A penalidade tira dados do atributo; sobrando 0, rola como atributo 0
 * (dois, fica o pior), e cada dado abaixo disso soma mais um. Regra da mesa.
 */
export function dadosDoTeste(atributo: number, penalidade = 0): { quantidade: number; modo: ModoPericia } {
  const dados = atributo - penalidade
  if (dados >= 1) return { quantidade: Math.min(dados, 20), modo: 'maior' }
  return { quantidade: Math.min(2 - dados, 20), modo: 'menor' }
}

export function rolarPericia(nome: string, atributo: number, bonus: number, penalidade = 0): ResultadoPericia {
  const { quantidade, modo } = dadosDoTeste(atributo, penalidade)
  const dados = Array.from({ length: quantidade }, () => rolarDado(20))
  const escolhido = modo === 'maior' ? Math.max(...dados) : Math.min(...dados)
  return { tipo: 'pericia', nome, dados, modo, escolhido, bonus, total: escolhido + bonus }
}

const FORMULA = /^\d{1,2}d\d{1,3}(\+\d{1,2}d\d{1,3}|[+-]\d{1,4})*$/i
const PARTES = /([+-]?)(\d+)(?:d(\d+))?/gi

export const AJUDA_DA_FORMULA = 'Use algo como 2d6, 1d8+3 ou 2d6+1d8+3.'

interface FormulaAnalisada {
  grupos: GrupoDeDados[]
  bonus: number
}

/** Valida e decompõe "2d6", "1d20+5", "2d6+1d8-2" sem rolar nada. Máx. 50 dados no total, lados de 2 a 100. */
function analisarFormula(texto: string): FormulaAnalisada | null {
  const limpo = texto.replace(/\s+/g, '')
  if (!FORMULA.test(limpo)) return null

  const grupos: GrupoDeDados[] = []
  let bonus = 0
  for (const [, sinal, numero, lados] of limpo.matchAll(PARTES)) {
    if (lados === undefined) bonus += Number(`${sinal}${numero}`)
    else grupos.push({ quantidade: Number(numero), lados: Number(lados) })
  }
  if (grupos.some((g) => g.quantidade < 1 || g.lados < 2 || g.lados > 100)) return null
  if (grupos.reduce((n, g) => n + g.quantidade, 0) > MAX_DADOS_NO_MONTE) return null
  return { grupos, bonus }
}

export function formulaValida(texto: string): boolean {
  return analisarFormula(texto) !== null
}

export function rolarFormula(texto: string): ResultadoFormula | null {
  const f = analisarFormula(texto)
  if (!f) return null

  const dados = f.grupos.flatMap((g) => Array.from({ length: g.quantidade }, () => rolarDado(g.lados)))
  const soma = dados.reduce((a, b) => a + b, 0)
  const sufixo = f.bonus ? (f.bonus > 0 ? `+${f.bonus}` : `${f.bonus}`) : ''
  return { tipo: 'formula', formula: `${f.grupos.map((g) => `${g.quantidade}d${g.lados}`).join('+')}${sufixo}`, dados, bonus: f.bonus, total: soma + f.bonus }
}

/** Dados disponíveis nos botões. */
export const LADOS_DOS_BOTOES = [4, 6, 8, 10, 12, 20] as const

export interface GrupoDeDados {
  lados: number
  quantidade: number
}

export const MAX_DADOS_NO_MONTE = 50
const BONUS_MAXIMO = 9999

/**
 * Rola um monte de dados montado por botões (ex.: 2d6 + 1d8) e um bônus.
 * 'somar' soma todos os dados. 'maior' vale para dados do MESMO tipo: de cada grupo fica só o maior,
 * e grupos de tipos diferentes sempre se somam (1d6 + 2d20 = d6 + o maior dos dois d20).
 * Retorna null se o monte estiver vazio ou for grande demais.
 */
export function rolarMonte(monte: GrupoDeDados[], bonus: number, modo: ModoMonte): ResultadoFormula | null {
  const grupos = monte.filter((g) => g.quantidade > 0 && Number.isInteger(g.lados) && g.lados >= 2 && g.lados <= 100)
  const total = grupos.reduce((n, g) => n + g.quantidade, 0)
  if (total < 1 || total > MAX_DADOS_NO_MONTE) return null

  const b = Math.max(-BONUS_MAXIMO, Math.min(BONUS_MAXIMO, Math.trunc(bonus) || 0))
  const dados: number[] = []
  const mantidos: boolean[] = []
  let soma = 0

  for (const g of grupos) {
    const rolados = Array.from({ length: g.quantidade }, () => rolarDado(g.lados))
    if (modo === 'maior') {
      const maior = Math.max(...rolados)
      const indiceDoMaior = rolados.indexOf(maior)
      rolados.forEach((d, i) => {
        dados.push(d)
        mantidos.push(i === indiceDoMaior)
      })
      soma += maior
    } else {
      rolados.forEach((d) => {
        dados.push(d)
        mantidos.push(true)
      })
      soma += rolados.reduce((a, c) => a + c, 0)
    }
  }

  const notacao = grupos.map((g) => `${g.quantidade}d${g.lados}`).join(' + ')
  const sufixo = b ? ` ${b > 0 ? '+' : '−'} ${Math.abs(b)}` : ''
  let formula = `${notacao}${sufixo}`
  if (modo === 'maior') formula = grupos.length === 1 ? `Maior de ${notacao}${sufixo}` : `${notacao} (maior de cada tipo)${sufixo}`
  return { tipo: 'formula', formula, dados, bonus: b, total: soma + b, modo, mantidos }
}
