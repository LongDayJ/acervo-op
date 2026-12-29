/**
 * Pacotes de munição do inventário. Sem a contagem de munição, o pacote dura cenas; com ela, cada
 * pacote tem um número de ataques (20; foguete, 1).
 */

import type { EquipItem } from '@/lib/types'

export interface TipoDeMunicao {
  nome: string
  /** Ataques que o pacote cheio rende com a contagem de munição. */
  tiros: number
  /** Duração sem a contagem. Nulo: dura a missão inteira. */
  duracao: { quantidade: number; unidade: 'cena' | 'disparo' } | null
  /** Armas do livro que usam este pacote (a linha embaixo da arma na tabela). */
  armas: ReadonlyArray<string>
}

const MUNICOES: ReadonlyArray<TipoDeMunicao> = [
  { nome: 'Balas curtas', tiros: 20, duracao: { quantidade: 2, unidade: 'cena' }, armas: ['pistola', 'pistola pesada', 'revolver', 'revolver compacto', 'submetralhadora'] },
  { nome: 'Balas longas', tiros: 20, duracao: { quantidade: 1, unidade: 'cena' }, armas: ['fuzil de caca', 'fuzil de assalto', 'fuzil de precisao', 'metralhadora'] },
  { nome: 'Cartuchos', tiros: 20, duracao: { quantidade: 1, unidade: 'cena' }, armas: ['espingarda', 'espingarda de cano duplo'] },
  { nome: 'Flechas', tiros: 20, duracao: null, armas: ['arco', 'arco composto', 'besta', 'balestra'] },
  { nome: 'Combustível', tiros: 20, duracao: { quantidade: 1, unidade: 'cena' }, armas: ['lanca-chamas'] },
  { nome: 'Foguete', tiros: 1, duracao: { quantidade: 1, unidade: 'disparo' }, armas: ['bazuca'] },
]

function normalizar(nome: string): string {
  return (
    nome
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      // "Pistola (2)" é a segunda pistola do inventário.
      .replace(/ \(\d+\)$/, '')
      .trim()
      .toLowerCase()
  )
}

/** Pacote que a arma usa. Nulo para arma fora da lista: ela não gasta pacote. */
export function municaoDaArma(arma: string): TipoDeMunicao | null {
  const nome = normalizar(arma)
  return MUNICOES.find((m) => m.armas.includes(nome)) ?? null
}

/** Preenchido quando o item do inventário é um pacote de munição. */
export function municaoDoItem(item: string): TipoDeMunicao | null {
  const nome = normalizar(item)
  return MUNICOES.find((m) => normalizar(m.nome) === nome) ?? null
}

/** Ataques somados de todos os pacotes daquele tipo. */
export function tirosDisponiveis(itens: ReadonlyArray<EquipItem>, tipo: TipoDeMunicao): number {
  return itens.reduce((total, x) => (municaoDoItem(x.nome) === tipo ? total + (x.tiros ?? tipo.tiros) : total), 0)
}

/**
 * Tira até `quantidade` ataques dos pacotes e remove os que zerarem. Gasta primeiro o pacote sem
 * modificação e, entre iguais, o que está mais no fim.
 */
export function gastarTiros(itens: ReadonlyArray<EquipItem>, tipo: TipoDeMunicao, quantidade: number): { itens: EquipItem[]; gastos: number } {
  const restam = (x: EquipItem) => x.tiros ?? tipo.tiros
  const fila = itens
    .filter((x) => municaoDoItem(x.nome) === tipo)
    .sort((a, b) => Number(!!a.modificacoes?.length) - Number(!!b.modificacoes?.length) || restam(a) - restam(b))

  let falta = Math.max(0, quantidade)
  const novos = new Map<EquipItem, number>()
  for (const pacote of fila) {
    if (falta === 0) break
    const usado = Math.min(falta, restam(pacote))
    novos.set(pacote, restam(pacote) - usado)
    falta -= usado
  }

  return {
    gastos: Math.max(0, quantidade) - falta,
    itens: itens.flatMap((x) => {
      const tiros = novos.get(x)
      if (tiros === undefined) return [x]
      return tiros > 0 ? [{ ...x, tiros }] : []
    }),
  }
}

/** Quanto resta no pacote, na unidade da regra em uso: ataques (com a contagem) ou cenas. */
export function restanteDoPacote(item: EquipItem, tipo: TipoDeMunicao, contagem: boolean): number {
  return contagem ? (item.tiros ?? tipo.tiros) : (item.cenas ?? tipo.duracao?.quantidade ?? 0)
}

/**
 * Cartões do inventário, como listas de índices: pacotes de munição iguais e sem modificação viram um só.
 * Dentro da pilha, o mais vazio vem primeiro (é o que se gasta, edita ou remove).
 */
export function empilharItens(itens: ReadonlyArray<EquipItem>, contagem: boolean): number[][] {
  const pilhas: number[][] = []
  const porTipo = new Map<TipoDeMunicao, number[]>()
  itens.forEach((item, i) => {
    const tipo = item.modificacoes?.length ? null : municaoDoItem(item.nome)
    const pilha = tipo ? porTipo.get(tipo) : undefined
    if (pilha) pilha.push(i)
    else {
      const nova = [i]
      pilhas.push(nova)
      if (tipo) porTipo.set(tipo, nova)
    }
  })
  porTipo.forEach((pilha, tipo) => pilha.sort((a, b) => restanteDoPacote(itens[a], tipo, contagem) - restanteDoPacote(itens[b], tipo, contagem)))
  return pilhas
}
