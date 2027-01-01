/**
 * Nova posição de um elemento depois que a lista mudou. Os cartões abertos guardam a posição, e ela
 * anda quando outro item sai ou volta (catalisador gasto, munição que acabou). Nulo = não dá para saber qual é.
 */
export function novaPosicao<T>(antes: readonly T[], agora: readonly T[], posicao: number | null): number | null {
  if (posicao === null) return null
  const achada = agora.indexOf(antes[posicao])
  if (achada >= 0) return achada
  // Mesmo tamanho: o elemento foi editado sem sair do lugar.
  return antes.length === agora.length ? posicao : null
}
