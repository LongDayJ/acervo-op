/** Cálculos de um ataque da ficha, usados na tela e na exportação em PDF. */

import { comBonus, comDadosExtras, criticoComMargem, efeitosDeArma } from '@/lib/efeitos-modificacao'
import { atributoDaPericia, bonusDaPericia, bonusDeVestimenta, valorAtributo } from '@/lib/ficha-rules'
import type { ArmaFichaItem, EquipItem, FichaPersonagem } from '@/lib/types'

/** Corpo a corpo usa Luta; alcance em metros/curto/médio/longo/extremo usa Pontaria. */
function periciaPeloAlcance(alcance: string): 'Luta' | 'Pontaria' {
  return /curto|m[eé]dio|longo|extremo|\d+\s*m\b/i.test(alcance) ? 'Pontaria' : 'Luta'
}

/** Só arma à distância gasta munição. Vale o alcance ou a perícia Pontaria escolhida à mão. */
export function ataqueADistancia(a: ArmaFichaItem): boolean {
  return periciaPeloAlcance(a.alcance) === 'Pontaria' || a.pericia === 'Pontaria'
}

/** Perícia do ataque: a escolhida na ficha ou, na falta, a que o alcance sugere. */
export function periciaDoAtaque(a: ArmaFichaItem): string {
  return a.pericia || periciaPeloAlcance(a.alcance)
}

/**
 * Arma do inventário usada no ataque. Ataque nunca ligado (ficha antiga) usa a arma de mesmo nome;
 * itemId vazio é "Nenhuma" escolhida pelo jogador.
 */
export function itemDoAtaque(ficha: Pick<FichaPersonagem, 'itens'>, a: ArmaFichaItem): EquipItem | undefined {
  if (a.itemId === undefined) return ficha.itens.find((x) => x.tipo === 'Arma' && x.nome === a.nome)
  return a.itemId ? ficha.itens.find((x) => x.id === a.itemId) : undefined
}

/** "Pistola (2)" é a segunda pistola: o nome no livro é sem o número. */
export const nomeNoLivro = (nome: string): string => nome.replace(/ \(\d+\)$/, '')

/** Nome do ataque sem apelido próprio: o da arma, se ela foi renomeada no inventário. */
export function nomePadraoDoAtaque(ficha: Pick<FichaPersonagem, 'itens'>, a: ArmaFichaItem): string {
  const item = itemDoAtaque(ficha, a)
  return (item?.nome === nomeNoLivro(a.nome) && item.apelido) || a.nome
}

/** Nome para mostrar. Regras, ícone e munição usam sempre `a.nome`. */
export const nomeDoAtaque = (ficha: Pick<FichaPersonagem, 'itens'>, a: ArmaFichaItem): string => a.apelido || nomePadraoDoAtaque(ficha, a)

/** Ataque sem item ligado sempre aparece; o de arma desequipada, não. */
export const ataqueEquipado = (ficha: Pick<FichaPersonagem, 'itens'>, a: ArmaFichaItem): boolean => itemDoAtaque(ficha, a)?.equipado !== false

/** Atributo e bônus do teste de ataque, já com as modificações da arma. */
export function testeDeAtaque(ficha: FichaPersonagem, a: ArmaFichaItem): { pericia: string; atributo: number; bonus: number } {
  const pericia = periciaDoAtaque(a)
  return {
    pericia,
    // Usa o atributo da perícia nesta ficha, que o jogador pode ter trocado no lápis de edição.
    atributo: valorAtributo(ficha, atributoDaPericia(ficha, pericia)),
    bonus: bonusDaPericia(ficha.pericias[pericia]) + bonusDeVestimenta(ficha, pericia) + (a.bonusAtaque ?? 0) + efeitosDeArma(itemDoAtaque(ficha, a)).ataque,
  }
}

/** Fórmula de dano com o atributo escolhido somado (ex.: 1d6 + FOR 2 => 1d6+2). */
function formulaDeDano(dano: string, valorDoAtributo: number): string {
  if (valorDoAtributo === 0) return dano
  const base = dano.trim()
  const soma = `${valorDoAtributo > 0 ? '+' : ''}${valorDoAtributo}`
  // Se a fórmula já termina com um bônus fixo (ex.: 1d6+2), não soma de novo: o jogador já a ajustou à mão.
  return /[+-]\d+$/.test(base) ? base : `${base}${soma}`
}

/** `dadosDaRajada` soma dados do mesmo tipo, que também multiplicam no crítico. */
export function danoDoAtaque(ficha: FichaPersonagem, a: ArmaFichaItem, dadosDaRajada = 0): string {
  const e = efeitosDeArma(itemDoAtaque(ficha, a))
  const valor = a.atributoDano ? valorAtributo(ficha, a.atributoDano) : 0
  return comBonus(formulaDeDano(comDadosExtras(a.dano, e.dados + dadosDaRajada), valor), e.dano)
}

/** Armas automáticas do livro. A modificação Ferrolho Automático torna outra arma automática. */
const AUTOMATICAS = ['submetralhadora', 'fuzil de assalto', 'metralhadora']

/**
 * Rajada de arma automática: −1 dado no teste (Compensador anula) e +1 dado de dano. Com a contagem
 * de munição, gasta 10 balas e dá +2 dados. Nulo quando a arma não dispara rajada.
 */
export function rajadaDoAtaque(ficha: FichaPersonagem, a: ArmaFichaItem): { penalidade: number; dados: number; balas: number } | null {
  const item = itemDoAtaque(ficha, a)
  const tem = (mod: string) => !!item?.modificacoes?.some((m) => m.nome.trim().toLowerCase() === mod)
  const nome = nomeNoLivro(item?.nome ?? a.nome).trim().toLowerCase()
  if (!ataqueADistancia(a) || !(AUTOMATICAS.includes(nome) || tem('ferrolho automático'))) return null
  return {
    penalidade: tem('compensador') ? 0 : 1,
    dados: ficha.regraMunicao ? 2 : 1,
    balas: ficha.regraMunicao ? 10 : 0,
  }
}

export function criticoDoAtaque(ficha: Pick<FichaPersonagem, 'itens'>, a: ArmaFichaItem): string {
  return criticoComMargem(a.critico, efeitosDeArma(itemDoAtaque(ficha, a)).margem)
}
