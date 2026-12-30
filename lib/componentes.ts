/**
 * Itens paranormais de um elemento (componentes, amarras, scanner e catalisadores): o nome do item
 * guarda qual foi escolhido.
 */

export const ELEMENTOS_DE_COMPONENTE = ['Sangue', 'Morte', 'Conhecimento', 'Energia'] as const
export type ElementoDeComponente = (typeof ELEMENTOS_DE_COMPONENTE)[number]

export interface ItemComElemento {
  tipo: 'componente' | 'amarras' | 'scanner' | 'catalisador'
  /** Nome como está no catálogo, antes da escolha. */
  noCatalogo: string
  elemento: ElementoDeComponente | null
}

const ESCOLHA = '\\(elemento\\)|sangue|morte|conhecimento|energia'
const COM_LACUNA = new RegExp(`^(componentes ritual[ií]sticos|amarras|scanner de manifesta[cç][aã]o paranormal) de (${ESCOLHA})$`, 'i')
// No livro o catalisador não tem a lacuna "(elemento)": ela é acrescentada no fim.
const CATALISADOR = new RegExp(`^(catalisador ritual[ií]stico: .+?)(?: de (${ESCOLHA}))?$`, 'i')

const elementoDe = (escrito: string | undefined): ElementoDeComponente | null =>
  ELEMENTOS_DE_COMPONENTE.find((e) => e.toLowerCase() === escrito?.toLowerCase()) ?? null

/** Nulo se o item não for de um elemento. */
export function lerComponente(nome: string): ItemComElemento | null {
  const lacuna = COM_LACUNA.exec(nome.trim())
  if (lacuna) {
    const [, base, escrito] = lacuna
    const tipo = /^componentes/i.test(base) ? 'componente' : /^amarras/i.test(base) ? 'amarras' : 'scanner'
    return { tipo, noCatalogo: `${base} de (elemento)`, elemento: elementoDe(escrito) }
  }
  const catalisador = CATALISADOR.exec(nome.trim())
  if (!catalisador) return null
  return { tipo: 'catalisador', noCatalogo: catalisador[1], elemento: elementoDe(catalisador[2]) }
}

export const comElemento = (noCatalogo: string, elemento: ElementoDeComponente): string =>
  noCatalogo.includes('(elemento)') ? noCatalogo.replace('(elemento)', elemento) : `${noCatalogo} de ${elemento}`
