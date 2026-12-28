/** Só aceita caminho deste site, para o `?redirect=` não levar a outro endereço nem a um `javascript:`. */
export function caminhoInterno(destino: string | null): string {
  // "//host" e "/\\host" são lidos pelo navegador como outro site; caracteres de controle são descartados por ele.
  const seguro = !!destino && destino.startsWith('/') && !destino.startsWith('//') && !/[\\\u0000-\u001f]/.test(destino)
  return seguro ? destino : '/'
}
