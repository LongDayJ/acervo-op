/**
 * Itens feitos para uma perícia (kit de perícia e vestimenta): o nome do item guarda qual foi
 * escolhida. O efeito (–5 sem kit, +2 da vestimenta) fica por conta da mesa.
 */

import { PERICIAS } from './ficha-rules'

/** Perícias com usos que exigem kit no livro. */
const PERICIAS_COM_KIT: ReadonlyArray<string> = ['Crime', 'Enganação', 'Medicina', 'Tecnologia']

/** A vestimenta serve a qualquer perícia, menos Luta e Pontaria. */
const periciasDeVestimenta = (): ReadonlyArray<string> => PERICIAS.map((p) => p.nome).filter((p) => p !== 'Luta' && p !== 'Pontaria')

const ITENS = [
  { nome: /^(kit de per[ií]cia)(?: \((.+)\))?$/i, pericias: () => PERICIAS_COM_KIT },
  { nome: /^(vestimenta)(?: \((.+)\))?$/i, pericias: periciasDeVestimenta },
]

export interface ItemDePericia {
  /** Nome como está no catálogo, antes da escolha. */
  noCatalogo: string
  pericia: string | null
  /** Perícias que dá para escolher. */
  pericias: ReadonlyArray<string>
}

/** Nulo se o item não pede perícia. */
export function lerItemDePericia(nome: string): ItemDePericia | null {
  for (const item of ITENS) {
    const achado = item.nome.exec(nome.trim())
    if (achado) return { noCatalogo: achado[1], pericia: achado[2] ?? null, pericias: item.pericias() }
  }
  return null
}

export const comPericia = (noCatalogo: string, pericia: string): string => `${noCatalogo} (${pericia})`

/** Só uma vestimenta por perícia: diz se `nome` repetiria uma das que já estão em `nomes`. */
export function vestimentaRepetida(nomes: ReadonlyArray<string>, nome: string): boolean {
  const chave = (n: string): string | null => {
    const item = lerItemDePericia(n)
    return item?.pericia && item.noCatalogo.toLowerCase() === 'vestimenta' ? item.pericia.toLowerCase() : null
  }
  const pericia = chave(nome)
  return pericia !== null && nomes.some((n) => chave(n) === pericia)
}
