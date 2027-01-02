/** Salvamento da ficha em que um campo inválido não segura os outros. */

import type { FichaPersonagem } from '@/lib/types'

type Campos = Partial<FichaPersonagem>

/** O PV vai como variação, para somar ao que o mestre tiver mudado. `pvEnvio` impede somar duas vezes ao repetir. */
export type EnvioDaFicha = Omit<Campos, 'pvAtual'> & { pvVariacao?: number; pvEnvio?: string }

export interface VariacaoDePv {
  id: string
  variacao: number
}

export function novaVariacaoDePv(variacao: number): VariacaoDePv {
  // Não usa crypto.randomUUID: ele só existe em HTTPS ou localhost.
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
  return { id, variacao }
}

/** Quanto o PV anda com esta mudança. Baixar o máximo não conta: a API já limita o atual a ele. */
export function variacaoDoPv(ficha: Pick<FichaPersonagem, 'pvAtual' | 'pvMax'>, patch: Campos): number {
  if (patch.pvAtual === undefined || patch.pvAtual === ficha.pvAtual) return 0
  const max = patch.pvMax ?? ficha.pvMax
  return (patch.pvAtual ?? max) - Math.min(ficha.pvAtual ?? ficha.pvMax, max)
}

/** `recusado`: a API não aceitou o conteúdo, e repetir igual não adianta. Falso em falha passageira. */
/** `pvAtual`, `morrendo` e `subidasLiberadas`: o que ficou no banco. */
export type ResultadoDeSalvar = { ok: true; pvAtual: number | null; morrendo: boolean; subidasLiberadas: number } | { ok: false; error: string; recusado: boolean }

export interface Salvamento {
  /** Campo e motivo do que a API não aceitou. */
  recusados: Map<string, string>
  /** O que não chegou a ser salvo por falha passageira. */
  faltam: Campos
  /** Motivo da falha passageira. */
  erro: string | null
}

/** A API recusa o pedido inteiro por um campo só: nesse caso cada campo vai sozinho. */
export async function salvarPorPartes(enviar: (patch: Campos) => Promise<ResultadoDeSalvar>, patch: Campos): Promise<Salvamento> {
  const tentar = (p: Campos) => enviar(p).catch((): ResultadoDeSalvar => ({ ok: false, error: 'Servidor indisponível', recusado: false }))
  const recusados = new Map<string, string>()

  const tudo = await tentar(patch)
  if (tudo.ok) return { recusados, faltam: {}, erro: null }
  if (!tudo.recusado) return { recusados, faltam: patch, erro: tudo.error }

  const campos = Object.entries(patch)
  for (const [i, [campo, valor]] of campos.entries()) {
    const r = campos.length === 1 ? tudo : await tentar({ [campo]: valor })
    if (r.ok) continue
    if (!r.recusado) return { recusados, faltam: Object.fromEntries(campos.slice(i)), erro: r.error }
    recusados.set(campo, r.error)
  }
  return { recusados, faltam: {}, erro: null }
}

/** Nome na tela dos campos digitados à mão; os outros aparecem com o nome da API. */
const ROTULOS: Partial<Record<string, string>> = {
  nome: 'Personagem',
  origem: 'Origem',
  classe: 'Classe',
  trilha: 'Trilha',
  nex: 'NEX',
  deslocamento: 'Deslocamento',
  protecao: 'Proteção',
  resistencias: 'Resistências',
  proficiencias: 'Proficiências',
  aparenciaTexto: 'Aparência',
  pericias: 'Perícias',
  itens: 'Inventário',
  armas: 'Ataques',
}

export const nomeDoCampo = (campo: string): string => ROTULOS[campo] ?? campo
