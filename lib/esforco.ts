/** Gasto de PE (ou PD) em habilidades e rituais (Livro Base, p. 78). */

import { limiteDeGasto, usaDeterminacao } from './ficha-rules'
import type { FichaPersonagem } from './types'

export interface AvaliacaoDoGasto {
  moeda: 'PE' | 'PD'
  /** Motivo que impede gastar. */
  bloqueio: string | null
  /** Passa do limite por turno. Habilidades só avisam; rituais travam. */
  excesso: string | null
}

export function avaliarGasto(ficha: FichaPersonagem, custo: number, uso: { ritual?: boolean } = {}): AvaliacaoDoGasto {
  const moeda = usaDeterminacao(ficha) ? 'PD' : 'PE'
  const atual = ficha.peAtual ?? ficha.peMax
  const limite = limiteDeGasto(ficha, uso)
  return {
    moeda,
    bloqueio: atual < custo ? `${custo - atual === 1 ? 'Falta' : 'Faltam'} ${custo - atual} ${moeda}: você tem ${atual}.` : null,
    excesso: custo <= limite ? null : limite === 0 ? 'Preencha o NEX para saber seu limite por turno.' : `Custa ${custo} ${moeda}, acima do seu limite de ${limite} por turno.`,
  }
}

/** "gastar 2 PE", "gastar uma reação e 1 PE", "pagando 2 PE". O número precisa vir na mesma frase do verbo. */
const GASTO = /\b(?:gast|pag)\p{L}*[^.;]{0,60}?(?<![\d\p{L}])(\d{1,2}) (?:PE|PD|pontos? de (?:esforço|determinação))(?!\p{L})/giu

/** Custos citados no texto de uma habilidade, na ordem e sem repetir. Vazio = o texto não cobra nada. */
export function custosNoTexto(descricao: string): number[] {
  return [...new Set([...descricao.matchAll(GASTO)].map((m) => Number(m[1])).filter((n) => n > 0))]
}
