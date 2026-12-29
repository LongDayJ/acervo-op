import type { RituaisData } from './types'

/** A criação guiada gravava o elemento no nome, "Amaldiçoar Arma (Morte)", e a ficha não reconhecia. */
const NOME_COM_ELEMENTO = /^(Amaldiçoar Arma) \(([^)]+)\)$/

/** Devolve o nome do catálogo; só mexe quando o elemento do nome é o mesmo da descrição. */
export function semElementoNoNome(rituais: RituaisData): RituaisData {
  const limpar = (lista: RituaisData['c1']): RituaisData['c1'] =>
    lista.map((r) => {
      const [, nome, elemento] = NOME_COM_ELEMENTO.exec(r.nome) ?? []
      return nome && r.descricao?.startsWith(`[${elemento}]`) ? { ...r, nome } : r
    })
  return { c1: limpar(rituais.c1), c2: limpar(rituais.c2), c3: limpar(rituais.c3), c4: limpar(rituais.c4) }
}
