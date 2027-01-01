import type { EquipItem } from './types'

/** Nome para mostrar. Regras, ícones e munição usam sempre `item.nome`, que é o do livro. */
export const nomeDoItem = (item: Pick<EquipItem, 'nome' | 'apelido'>): string => item.apelido?.trim() || item.nome
