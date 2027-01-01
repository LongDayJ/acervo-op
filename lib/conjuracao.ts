/** Regras de conjurar um ritual (Livro Base, p. 119 a 121): custo, avisos e o Custo do Paranormal. */

import { ELEMENTOS_DE_COMPONENTE, lerComponente } from './componentes'
import { maiorCirculo } from './criacao'
import { avaliarGasto } from './esforco'
import { limitar, nivelDaFicha, patenteDaFicha, slugDaClasse, usaDeterminacao } from './ficha-rules'
import { TIPO_PROTECAO } from './protecao'
import { nomeDoItem } from './item'
import type { FichaPersonagem, Modificacao } from './types'

/** Custo em PE de cada círculo (Tabela 5.2). */
const CUSTO_DO_CIRCULO: Record<number, number> = { 1: 1, 2: 3, 3: 6, 4: 10 }

export type Forma = 'padrao' | 'discente' | 'verdadeiro'

export const ROTULO_DA_FORMA: Record<Forma, string> = { padrao: 'Padrão', discente: 'Discente', verdadeiro: 'Verdadeiro' }

/** Sanidade que um ritual de Medo tira para sempre. */
const PERMANENTE_DO_MEDO: Record<Forma, number> = { padrao: 1, discente: 2, verdadeiro: 3 }

export interface OpcaoDeForma {
  forma: Forma
  custo: number
  requisitos: string[]
}

/** A forma padrão e as que o catálogo tem para o ritual, já com o custo total. */
export function formasDoRitual(circulo: number, modificacoes: readonly Modificacao[], custoExtra = 0): OpcaoDeForma[] {
  const base = (CUSTO_DO_CIRCULO[circulo] ?? 0) + custoExtra
  const formas: OpcaoDeForma[] = [{ forma: 'padrao', custo: base, requisitos: [] }]
  for (const forma of ['discente', 'verdadeiro'] as const) {
    // O painel do mestre grava o tipo com inicial maiúscula.
    const mod = modificacoes.find((m) => m.tipo.toLowerCase() === forma)
    if (mod) formas.push({ forma, custo: base + mod.custo_pe, requisitos: mod.requisitos ?? [] })
  }
  return formas
}

export const ehDeMedo = (elementos: readonly string[]): boolean => elementos.includes('Medo')

/** DT do teste de Ocultismo do Custo do Paranormal. */
export const dtDoParanormal = (custo: number): number => 20 + custo

const semAcento = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase()

/** Situações que pedem teste de Vontade: terrível é DT 20 + custo; ruim, DT 15 + custo. */
const CONDICOES_TERRIVEIS = ['agarrado']
const CONDICOES_RUINS = ['caido', 'surdo']

function concentracao(ficha: Pick<FichaPersonagem, 'itens'>, condicoes: readonly string[], custo: number): string | null {
  const vestidas = ficha.itens.filter((i) => i.tipo === TIPO_PROTECAO && i.equipado !== false).map((i) => i.nome)
  const causas = (protecao: RegExp, lista: string[]) => [
    ...vestidas.filter((nome) => protecao.test(nome)),
    ...condicoes.filter((c) => lista.includes(semAcento(c))),
  ]
  const terriveis = causas(/prote[cç][aã]o pesada/i, CONDICOES_TERRIVEIS)
  const ruins = causas(/prote[cç][aã]o leve/i, CONDICOES_RUINS)
  const [dt, porque] = terriveis.length > 0 ? [20 + custo, terriveis] : [15 + custo, ruins]
  return porque.length > 0 ? `Teste de Vontade DT ${dt} antes (${porque.join(', ')}). Se falhar, o ritual não funciona e o custo é gasto.` : null
}

/** Poder de ocultista que gasta +2 PE para conjurar sem componentes. */
const SEM_COMPONENTES = 'camuflar ocultismo'

const elementosDoRitual = (elementos: readonly string[]) => ELEMENTOS_DE_COMPONENTE.filter((e) => elementos.includes(e))

const temAfinidade = (ficha: Pick<FichaPersonagem, 'afinidade'>, doRitual: readonly string[]): boolean =>
  doRitual.some((e) => semAcento(e) === semAcento(ficha.afinidade ?? ''))

/** O que cada catalisador muda no ritual (SaH). Quem aplica é a mesa. */
const EFEITO_DO_CATALISADOR: Record<string, string> = {
  ampliador: 'Alcance aumenta um passo ou a área dobra.',
  perturbador: 'DT para resistir +2.',
  potencializador: 'Dano +1 dado do mesmo tipo.',
  prolongador: 'Duração dobra; não vale para instantâneo nem sustentado.',
}

export interface Catalisador {
  /** Posição do item no inventário. */
  indice: number
  nome: string
  efeito: string | null
}

export interface Materiais {
  /** Do elemento do ritual, um de cada nome. */
  catalisadores: Catalisador[]
  /** Nada mais atende o ritual: sem um catalisador ele não sai. */
  precisaDeCatalisador: boolean
  /** Por que não há componentes; nulo quando não fazem falta. */
  falta: string | null
}

/**
 * O ritual exige componentes ou um catalisador do elemento dele; de mais de um elemento, serve
 * qualquer um. Medo não exige, nem quem tem afinidade com o elemento.
 */
export function materiaisDoRitual(ficha: Pick<FichaPersonagem, 'itens' | 'afinidade' | 'poderesClasse'>, elementos: readonly string[]): Materiais {
  const doRitual = elementosDoRitual(elementos)
  const catalisadores: Catalisador[] = []
  let temComponente = false
  ficha.itens.forEach((item, indice) => {
    const lido = lerComponente(item.nome)
    if (!lido?.elemento || !doRitual.includes(lido.elemento)) return
    if (lido.tipo === 'componente') temComponente = true
    if (lido.tipo !== 'catalisador') return
    const nome = nomeDoItem(item).replace(/^catalisador ritual[ií]stico: /i, '')
    if (catalisadores.some((c) => c.nome === nome)) return
    const tipo = Object.keys(EFEITO_DO_CATALISADOR).find((t) => semAcento(lido.noCatalogo).endsWith(t))
    catalisadores.push({ indice, nome, efeito: tipo ? EFEITO_DO_CATALISADOR[tipo] : null })
  })

  if (doRitual.length === 0 || temComponente || temAfinidade(ficha, doRitual)) return { catalisadores, precisaDeCatalisador: false, falta: null }
  const falta = `Sem componentes de ${doRitual.join(' ou ')} no inventário.`
  if (ficha.poderesClasse.some((p) => semAcento(p.nome) === SEM_COMPONENTES)) {
    return { catalisadores, precisaDeCatalisador: false, falta: `${falta} Com Camuflar Ocultismo, gaste também +2 PE.` }
  }
  return { catalisadores, precisaDeCatalisador: true, falta: catalisadores.length > 0 ? falta : `Sem componentes nem catalisador de ${doRitual.join(' ou ')} no inventário.` }
}

/**
 * Maior círculo que o personagem conjura: o do Ocultista pelo nível; o dos outros pelo poder Aprender
 * Ritual, que depende da exposição (2º em NEX 45%, 3º em 75%). Com patentes, o nível é o limite de PD (SaH).
 */
export function circuloMaximo(ficha: Pick<FichaPersonagem, 'classe' | 'nex' | 'regraNexExperiencia' | 'nivelExperiencia' | 'regraPatente' | 'prestigio'>): number {
  const daPatente = ficha.regraPatente ? patenteDaFicha(ficha.prestigio).limitePd * 5 : null
  if (slugDaClasse(ficha.classe) === 'ocultista') return maiorCirculo(daPatente ?? (nivelDaFicha(ficha) ?? 0) * 5)
  const nex = daPatente ?? ficha.nex ?? 0
  return nex >= 75 ? 3 : nex >= 45 ? 2 : 1
}

/** Círculo citado num requisito, como "2º círculo". Nulo se o requisito for outro. */
function circuloExigido(requisito: string): number | null {
  const achado = /([1-4])\s*[ºo°]?\s*c[ií]rculo/i.exec(requisito)
  return achado ? Number(achado[1]) : null
}

export interface Avaliacao {
  /** Motivos que impedem conjurar. */
  bloqueios: string[]
  /** Só avisam: a mesa decide. */
  avisos: string[]
}

export function avaliarConjuracao(
  ficha: FichaPersonagem,
  {
    elementos,
    circulo,
    materiais,
    comCatalisador,
    opcao,
    condicoes,
  }: { elementos: readonly string[]; circulo: number; materiais: Materiais; comCatalisador: boolean; opcao: OpcaoDeForma; condicoes: readonly string[] },
): Avaliacao {
  const gasto = avaliarGasto(ficha, opcao.custo, { ritual: true })
  const avisos: string[] = []
  // A forma pode exigir um círculo maior que o do ritual. Afinidade só dá para conferir em ritual com elemento.
  const maximo = circuloMaximo(ficha)
  const exigido = Math.max(circulo, ...opcao.requisitos.map((r) => circuloExigido(r) ?? 0))
  const doCirculo = exigido > maximo ? `Exige o ${exigido}º círculo; você conjura até o ${maximo}º.` : null
  const doRitual = elementosDoRitual(elementos)
  const pedeAfinidade = (r: string) => doRitual.length > 0 && /afinidade/i.test(r)
  const daAfinidade = opcao.requisitos.some(pedeAfinidade) && !temAfinidade(ficha, doRitual) ? `Exige afinidade com ${doRitual.join(' ou ')}.` : null
  const outros = opcao.requisitos.filter((r) => circuloExigido(r) === null && !pedeAfinidade(r))
  if (outros.length > 0) avisos.push(`Requer ${outros.join(' e ')}.`)

  const falta = comCatalisador ? null : materiais.falta
  if (falta && !materiais.precisaDeCatalisador) avisos.push(falta)

  const vontade = concentracao(ficha, condicoes, opcao.custo)
  if (vontade) avisos.push(vontade)

  return { bloqueios: [doCirculo, daAfinidade, gasto.excesso, materiais.precisaDeCatalisador ? falta : null, gasto.bloqueio].filter((b): b is string => b !== null), avisos }
}

export interface PerdaDeSanidade {
  sanidade: number
  permanente: number
}

/** `total` é o resultado do teste de Ocultismo. */
export function custoDoParanormal(custo: number, total: number): PerdaDeSanidade {
  const falta = dtDoParanormal(custo) - total
  if (falta <= 0) return { sanidade: 0, permanente: 0 }
  return { sanidade: custo, permanente: falta >= 5 ? 1 : 0 }
}

/** Ritual de Medo não tem teste: a perda é certa. */
export const custoDoMedo = (custo: number, forma: Forma): PerdaDeSanidade => ({ sanidade: custo, permanente: PERMANENTE_DO_MEDO[forma] })

type Recursos = Pick<FichaPersonagem, 'peAtual' | 'peMax' | 'sanMax' | 'sanPerdida' | 'sanPermanente' | 'regraSemSanidade' | 'regraPatente'>

/** O que saiu de fato da ficha, para poder devolver. */
export interface Gasto {
  pe: number
  /** Variação de `sanPerdida`; pode ser negativa quando o máximo caiu com a Sanidade já em zero. */
  sanPerdida: number
  permanente: number
}

/**
 * Calcula o que muda na ficha. A perda permanente baixa o máximo, e com ele a Sanidade atual.
 * Os campos de Sanidade só entram no patch quando mudam.
 * Com Determinação, toda a perda sai dos PD, inclusive a permanente, e o máximo não cai (SaH, p. 105).
 */
export function gastar(ficha: Recursos, pe: number, perda: PerdaDeSanidade): { patch: Partial<FichaPersonagem>; gasto: Gasto } {
  const atual = ficha.peAtual ?? ficha.peMax
  if (usaDeterminacao(ficha)) {
    const gasto = Math.min(pe + perda.sanidade + perda.permanente, atual)
    return { patch: { peAtual: atual - gasto }, gasto: { pe: gasto, sanPerdida: 0, permanente: 0 } }
  }
  const permanente = Math.min(perda.permanente, ficha.sanMax)
  const sanMax = ficha.sanMax - permanente
  const sanPerdida = Math.min(ficha.sanPerdida + perda.sanidade, sanMax)
  return {
    patch: {
      peAtual: atual - pe,
      ...(perda.sanidade > 0 || permanente > 0 ? { sanPerdida } : {}),
      ...(permanente > 0 ? { sanMax, sanPermanente: (ficha.sanPermanente ?? 0) + permanente } : {}),
    },
    gasto: { pe, sanPerdida: sanPerdida - ficha.sanPerdida, permanente },
  }
}

/** Devolve só o que a conjuração tirou: o que mudou na ficha depois dela continua valendo. */
export function devolver(ficha: Recursos, gasto: Gasto): Partial<FichaPersonagem> {
  const permanente = Math.min(gasto.permanente, ficha.sanPermanente ?? 0)
  const sanMax = ficha.sanMax + permanente
  return {
    peAtual: limitar((ficha.peAtual ?? ficha.peMax) + gasto.pe, 0, ficha.peMax),
    ...(gasto.sanPerdida !== 0 || permanente > 0 ? { sanPerdida: limitar(ficha.sanPerdida - gasto.sanPerdida, 0, sanMax) } : {}),
    ...(permanente > 0 ? { sanMax, sanPermanente: (ficha.sanPermanente ?? 0) - permanente } : {}),
  }
}
