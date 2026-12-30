import type { EquipItem } from './types'

/** Grupo das proteções no inventário e no catálogo. */
export const TIPO_PROTECAO = 'Proteções'

export const ehEscudo = (item: EquipItem): boolean => /escudo/i.test(item.nome)

const bonusDe = (item: EquipItem): number =>
  (item.defesa ?? 0) + ((item.modificacoes ?? []).some((m) => m.nome.trim().toLowerCase() === 'reforçada') ? 2 : 0)

/** Defesa que o inventário dá: só a melhor proteção equipada, e o escudo por fora (um só). */
export function defesaDoInventario(itens: ReadonlyArray<EquipItem>): number {
  const protecoes = itens.filter((i) => i.tipo === TIPO_PROTECAO && i.equipado !== false)
  const melhor = (lista: EquipItem[]) => lista.reduce((max, i) => Math.max(max, bonusDe(i)), 0)
  return melhor(protecoes.filter((i) => !ehEscudo(i))) + melhor(protecoes.filter(ehEscudo))
}
