import type { Ameaca, Arma, ItemCatalogoApi, ModificacaoCatalogo, Origem, Poder, ProtecaoCatalogo, Ritual, Trilha } from '@/lib/types'

/** Um resultado inteiro do acervo, para abrir por cima da ficha ou da campanha. */
export type Consulta =
  | { tipo: 'rituais'; dados: Ritual }
  | { tipo: 'poderes'; dados: Poder }
  | { tipo: 'origens'; dados: Origem }
  | { tipo: 'trilhas'; dados: Trilha }
  | { tipo: 'ameacas'; dados: Ameaca }
  | { tipo: 'armas'; dados: Arma }
  | { tipo: 'itens'; dados: ItemCatalogoApi }
  | { tipo: 'protecoes'; dados: ProtecaoCatalogo }
  | { tipo: 'modificacoes'; dados: ModificacaoCatalogo }

/** Endereço dos dados de um resultado da busca, lido do link dele ("/rituais?item=x"). */
export function rotaDaConsulta(href: string): string | null {
  const [caminho, busca = ''] = href.split('?')
  const params = new URLSearchParams(busca)
  const chave = params.get('item') ?? params.get('ameaca')
  return chave && `/api/acervo${caminho}/${encodeURIComponent(chave)}`
}
