/** Estado inicial vindo do endereço: a página (servidor) achata os parâmetros e o cliente lê daqui. */
export type ParamsIniciais = Record<string, string>

type Busca = Record<string, string | string[] | undefined>

export function achatarParams(q: Busca): ParamsIniciais {
  const out: ParamsIniciais = {}
  for (const [k, v] of Object.entries(q)) {
    const um = Array.isArray(v) ? v[0] : v
    if (um !== undefined) out[k] = um
  }
  return out
}

export const lista = (p: ParamsIniciais, chave: string): string[] => (p[chave] ?? '').split(',').filter(Boolean)
export const soValidos = (valores: string[], validos: readonly string[]): string[] => valores.filter((v) => validos.includes(v))
export const alternar = <T,>(l: T[], x: T): T[] => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x])
