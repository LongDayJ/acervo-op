/**
 * Regras da ficha de Ordem Paranormal, em funcoes puras (sem React, sem rede).
 * Fonte: vault de regras (personagem/caracteristicas-derivadas, pericias, equipamento, combate).
 */

import { lerItemDePericia } from './kit'
import { defesaDoInventario } from './protecao'
import { espacosDoItem } from './efeitos-modificacao'
import { bonusDeRecursos, somaDosBonus, type BonusDeRecurso, type FichaComHabilidades } from './bonus-de-recursos'
import type {
  FichaPersonagem,
  Arma,
  ArmaCatalogo,
  EquipItem,
  CategoriaItem,
} from '@/lib/types'

export type Atributo = 'agi' | 'for' | 'int' | 'pre' | 'vig'

export const ATRIBUTO_NOME: Record<Atributo, string> = {
  agi: 'AGI',
  for: 'FOR',
  int: 'INT',
  pre: 'PRE',
  vig: 'VIG',
}

/** Perícias e seus atributos-base (Tabela de Perícias do livro). */
const PERICIAS_BASE: ReadonlyArray<{ nome: string; atributo: Atributo }> = [
  { nome: 'Acrobacia', atributo: 'agi' },
  { nome: 'Adestramento', atributo: 'pre' },
  { nome: 'Artes', atributo: 'pre' },
  { nome: 'Atletismo', atributo: 'for' },
  { nome: 'Atualidades', atributo: 'int' },
  { nome: 'Ciências', atributo: 'int' },
  { nome: 'Crime', atributo: 'agi' },
  { nome: 'Diplomacia', atributo: 'pre' },
  { nome: 'Enganação', atributo: 'pre' },
  { nome: 'Fortitude', atributo: 'vig' },
  { nome: 'Furtividade', atributo: 'agi' },
  { nome: 'Iniciativa', atributo: 'agi' },
  { nome: 'Intimidação', atributo: 'pre' },
  { nome: 'Intuição', atributo: 'pre' },
  { nome: 'Investigação', atributo: 'int' },
  { nome: 'Luta', atributo: 'for' },
  { nome: 'Medicina', atributo: 'int' },
  { nome: 'Ocultismo', atributo: 'int' },
  { nome: 'Percepção', atributo: 'pre' },
  { nome: 'Pilotagem', atributo: 'agi' },
  { nome: 'Pontaria', atributo: 'agi' },
  { nome: 'Profissão', atributo: 'int' },
  { nome: 'Reflexos', atributo: 'agi' },
  { nome: 'Religião', atributo: 'pre' },
  { nome: 'Sobrevivência', atributo: 'int' },
  { nome: 'Tática', atributo: 'int' },
  { nome: 'Tecnologia', atributo: 'int' },
  { nome: 'Vontade', atributo: 'pre' },
]

/** Só podem ser usadas por quem é treinado (coluna "Treinada" da Tabela de Perícias). */
const SOMENTE_TREINADA = new Set([
  'Adestramento', 'Artes', 'Ciências', 'Crime', 'Ocultismo',
  'Pilotagem', 'Profissão', 'Religião', 'Tática', 'Tecnologia',
])

/** Sofrem a penalidade de carga (coluna "Carga"). */
const COM_CARGA = new Set(['Acrobacia', 'Crime', 'Furtividade'])

export interface PericiaInfo {
  nome: string
  atributo: Atributo
  somenteTreinada: boolean
  carga: boolean
}

export const PERICIAS: ReadonlyArray<PericiaInfo> = PERICIAS_BASE.map((p) => ({
  ...p,
  somenteTreinada: SOMENTE_TREINADA.has(p.nome),
  carga: COM_CARGA.has(p.nome),
}))

export const limitar = (n: number, min: number, max: number): number => Math.min(max, Math.max(min, n))

// ——— Valor atual de PV, PE e SAN ———

export type Recurso = 'pv' | 'pe' | 'san'

const maximoDoRecurso = (ficha: FichaPersonagem, recurso: Recurso): number => (recurso === 'pv' ? ficha.pvMax : recurso === 'pe' ? ficha.peMax : ficha.sanMax)

export function valorDoRecurso(ficha: Pick<FichaPersonagem, 'pvAtual' | 'pvMax' | 'peAtual' | 'peMax' | 'sanMax' | 'sanPerdida'>, recurso: Recurso): number {
  if (recurso === 'pv') return ficha.pvAtual ?? ficha.pvMax
  if (recurso === 'pe') return ficha.peAtual ?? ficha.peMax
  return ficha.sanMax - ficha.sanPerdida
}

/** O que gravar para o recurso ficar em `valor`, entre 0 e o máximo. */
export function patchDoRecurso(ficha: FichaPersonagem, recurso: Recurso, valor: number): Partial<FichaPersonagem> {
  const v = limitar(valor, 0, maximoDoRecurso(ficha, recurso))
  if (recurso === 'pv') return { pvAtual: v }
  if (recurso === 'pe') return { peAtual: v }
  return { sanPerdida: ficha.sanMax - v }
}

/** "23" é o novo valor; "-7" e "+5" mudam o atual. Nulo quando não é número (inclusive vazio). */
export function lerValorDigitado(texto: string, atual: number, max: number): number | null {
  const m = texto.replace(/\s+/g, '').replace('−', '-').match(/^([+-]?)(\d{1,5})$/)
  if (!m) return null
  const n = Number(m[2])
  return limitar(m[1] === '-' ? atual - n : m[1] === '+' ? atual + n : n, 0, max)
}

/** Grau de treinamento: 0 destreinado, 1 treinado, 2 veterano, 3 expert. */
export type Grau = 0 | 1 | 2 | 3

export const GRAUS: ReadonlyArray<{ grau: Grau; nome: string; bonus: number }> = [
  { grau: 0, nome: 'Destreinado', bonus: 0 },
  { grau: 1, nome: 'Treinado', bonus: 5 },
  { grau: 2, nome: 'Veterano', bonus: 10 },
  { grau: 3, nome: 'Expert', bonus: 15 },
]

/** Fichas antigas so tem `treinada`: tratam-se como grau 1. */
export function grauDaPericia(entry: { treinada: boolean; grau?: number } | undefined): Grau {
  if (!entry) return 0
  if (entry.grau === 1 || entry.grau === 2 || entry.grau === 3) return entry.grau
  return entry.treinada ? 1 : 0
}

export function valorAtributo(ficha: Pick<FichaPersonagem, 'agi' | 'forAttr' | 'intAttr' | 'pre' | 'vig'>, atributo: Atributo): number {
  switch (atributo) {
    case 'agi':
      return ficha.agi
    case 'for':
      return ficha.forAttr
    case 'int':
      return ficha.intAttr
    case 'pre':
      return ficha.pre
    case 'vig':
      return ficha.vig
  }
}

/** Bônus total da perícia = bônus do grau + outros bônus digitados na ficha. */
export function bonusDaPericia(entry: { treinada: boolean; grau?: number; bonus: number } | undefined): number {
  const grau = grauDaPericia(entry)
  return (GRAUS.find((g) => g.grau === grau)?.bonus ?? 0) + (entry?.bonus ?? 0)
}

// ——— Recursos (PV / PE / SAN) ———

export type EstadoFicha = 'normal' | 'machucado' | 'morrendo' | 'enlouquecendo'

/**
 * Machucado: PV na metade ou menos. Morrendo: PV 0, ou já curado mas ainda não estabilizado. Enlouquecendo: SAN 0.
 * Morrendo e enlouquecendo vencem machucado; morrendo vence enlouquecendo.
 */
export function estadoDaFicha(
  ficha: Pick<FichaPersonagem, 'pvMax' | 'pvAtual' | 'sanMax' | 'sanPerdida' | 'regraSemSanidade' | 'regraPatente' | 'morrendo'>,
): EstadoFicha {
  const pvAtual = ficha.pvAtual ?? ficha.pvMax
  if (ficha.pvMax > 0 && (pvAtual <= 0 || ficha.morrendo)) return 'morrendo'
  // Sem Sanidade não existe "enlouquecendo": o dano mental gasta PD.
  if (!ficha.regraSemSanidade && !ficha.regraPatente && ficha.sanMax > 0 && ficha.sanMax - ficha.sanPerdida <= 0) return 'enlouquecendo'
  if (ficha.pvMax > 0 && pvAtual * 2 <= ficha.pvMax) return 'machucado'
  return 'normal'
}

type ClasseSlug = 'combatente' | 'especialista' | 'ocultista'

interface Progressao {
  /** Valores no NEX 5% (nível 1). PV e PE somam VIG e PRE respectivamente. */
  pvInicial: number
  peInicial: number
  sanInicial: number
  /** Ganho a cada novo nível de exposição (NEX +5%). PV e PE somam VIG e PRE de novo. */
  pvPorNivel: number
  pePorNivel: number
  sanPorNivel: number
}

/**
 * Valores conferidos no Livro Básico: quadro "Características" de cada classe
 * (Combatente p. 25, Especialista p. 29, Ocultista p. 33 do livro; páginas 35, 39 e 43 do PDF)
 * e Tabela 1.2 (p. 23) para o nível de exposição.
 * Observação: o vault perdeu os valores iniciais na conversão do PDF; os ganhos por nível estão nele.
 */
const PROGRESSAO: Record<ClasseSlug, Progressao> = {
  combatente: { pvInicial: 20, peInicial: 2, sanInicial: 12, pvPorNivel: 4, pePorNivel: 2, sanPorNivel: 3 },
  especialista: { pvInicial: 16, peInicial: 3, sanInicial: 16, pvPorNivel: 3, pePorNivel: 3, sanPorNivel: 4 },
  ocultista: { pvInicial: 12, peInicial: 4, sanInicial: 20, pvPorNivel: 2, pePorNivel: 4, sanPorNivel: 5 },
}

/**
 * Classes sem treinamento, sempre NEX 0%: Mundano (Livro Básico, regra opcional "Personagens de NEX 0%")
 * e Sobrevivente (Sobrevivendo ao Horror, p. 31). PV soma VIG e PE soma PRE. Os valores são os iniciais;
 * o Sobrevivente soma GANHO_POR_ESTAGIO a cada estágio além do 1º.
 */
const SEM_TREINO: Record<string, { pv: number; pe: number; san: number }> = {
  mundano: { pv: 8, pe: 1, san: 8 },
  sobrevivente: { pv: 8, pe: 2, san: 8 },
}

const GANHO_POR_ESTAGIO = { pv: 2, pe: 1, san: 2, pd: 2 }

/**
 * PV da habilidade Durão (trilha de Sobrevivente, Sobrevivendo ao Horror): +4 no 2º estágio
 * e +2 ao chegar ao 3º. A trilha é texto livre na ficha, por isso a comparação ignora acento e caixa.
 */
function pvDaTrilhaDurao(trilha: string | null, estagio: number): number {
  const nome = trilha?.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase()
  if (nome !== 'durao' || estagio < 2) return 0
  return estagio >= 3 ? 6 : 4
}

/** O Sobrevivente sem treinamento, único que evolui por estágios. */
export function ehSobrevivente(ficha: Pick<FichaPersonagem, 'classe'>): boolean {
  return semTreinoDe(ficha) === SEM_TREINO.sobrevivente
}

/**
 * Jogando sem Sanidade (SaH, p. 104): os PD tomam o lugar de PE e SAN. Valor inicial e ganho por
 * novo NEX, ambos somando PRE. O livro não lista o Mundano.
 */
const DETERMINACAO: Record<ClasseSlug, { inicial: number; porNivel: number }> = {
  combatente: { inicial: 6, porNivel: 3 },
  especialista: { inicial: 8, porNivel: 4 },
  ocultista: { inicial: 10, porNivel: 5 },
}
/** PD inicial do Sobrevivente (+PRE). */
const DETERMINACAO_SOBREVIVENTE = 4

/** Valores da classe sem treinamento; null para as outras. Vale a classe: quem ganha NEX troca de classe. */
export function semTreinamento(ficha: Pick<FichaPersonagem, 'classe'>): boolean {
  return semTreinoDe(ficha) !== null
}

function semTreinoDe(ficha: Pick<FichaPersonagem, 'classe'>) {
  return SEM_TREINO[ficha.classe?.trim().toLowerCase() ?? ''] ?? null
}

export function slugDaClasse(classe: string | null): ClasseSlug | null {
  if (!classe) return null
  const normal = classe
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
  return normal === 'combatente' || normal === 'especialista' || normal === 'ocultista' ? normal : null
}

/** NEX 5% = nível 1 ... NEX 95% = nível 19, NEX 99% = nível 20. */
export function nivelDeExposicao(nex: number): number {
  if (nex >= 99) return 20
  return Math.max(1, Math.floor(nex / 5))
}

export interface SugestaoRecursos {
  pvMax: number
  peMax: number
  sanMax: number
  nivel: number
  /** Parte que veio de origem, trilha e poderes, já somada nos totais. */
  bonus: BonusDeRecurso[]
}

/** Sanidade que a classe recebe a cada aumento de NEX; zero em classe sem tabela aqui. */
export function sanidadePorNivel(classe: string | null): number {
  const slug = slugDaClasse(classe)
  return slug ? PROGRESSAO[slug].sanPorNivel : 0
}

/** Sanidade máxima que deixou de vir, somando cada vez que transcendeu. */
export const sanidadeDeTranscender = (poderes: FichaPersonagem['poderesParanormais']): number =>
  poderes.reduce((soma, p) => soma + (p.sanidade ?? 0), 0)

/**
 * Calcula PV, PE e SAN máximos pela classe, NEX, Vigor, Presença e pelos bônus de origem, trilha e poderes.
 * Não considera itens.
 * A Sanidade perdida para sempre e a que não veio por transcender já saem do máximo.
 * Jogando sem Sanidade, `peMax` é o total de PD; `sanMax` segue calculado para quando a regra for desligada.
 * Retorna null para classe sem tabela aqui ou sem NEX. No Sobrevivente, o estágio faz o papel do nível.
 */
export function sugerirRecursos(
  ficha: Pick<FichaPersonagem, 'classe' | 'nex' | 'vig' | 'pre' | 'regraNexExperiencia' | 'nivelExperiencia' | 'regraSemSanidade' | 'estagio' | 'trilha' | 'sanPermanente'> & FichaComHabilidades,
): SugestaoRecursos | null {
  const foraDoMaximo = (ficha.sanPermanente ?? 0) + sanidadeDeTranscender(ficha.poderesParanormais ?? [])
  const base = semTreinoDe(ficha)
  if (base) {
    const sobrevivente = base === SEM_TREINO.sobrevivente
    if (ficha.regraSemSanidade && !sobrevivente) return null
    const estagio = sobrevivente ? limitar(ficha.estagio, 1, 5) : 1
    const extra = estagio - 1
    const pe = ficha.regraSemSanidade ? DETERMINACAO_SOBREVIVENTE : base.pe
    const bonus = bonusDeRecursos(ficha, { nivel: 0, vezesDoAtributo: 1 })
    const soma = somaDosBonus(bonus)
    return {
      nivel: estagio,
      bonus,
      pvMax:
        base.pv + ficha.vig + extra * GANHO_POR_ESTAGIO.pv + (sobrevivente ? pvDaTrilhaDurao(ficha.trilha, estagio) : 0) + soma.pv,
      peMax: pe + ficha.pre + extra * (ficha.regraSemSanidade ? GANHO_POR_ESTAGIO.pd : GANHO_POR_ESTAGIO.pe) + soma.pe,
      sanMax: Math.max(0, base.san + extra * GANHO_POR_ESTAGIO.san + soma.san - foraDoMaximo),
    }
  }

  const slug = slugDaClasse(ficha.classe)
  const nivel = nivelDaFicha(ficha)
  if (!slug || nivel === null) return null

  const p = PROGRESSAO[slug]
  // Classe treinada nunca calcula abaixo do nível 1.
  const extra = Math.max(1, nivel) - 1
  const bonus = bonusDeRecursos(ficha, { nivel: extra + 1, vezesDoAtributo: extra + 1 })
  const soma = somaDosBonus(bonus)

  return {
    nivel,
    bonus,
    pvMax: p.pvInicial + ficha.vig + extra * (p.pvPorNivel + ficha.vig) + soma.pv,
    peMax: soma.pe + (ficha.regraSemSanidade
      ? DETERMINACAO[slug].inicial + ficha.pre + extra * (DETERMINACAO[slug].porNivel + ficha.pre)
      : p.peInicial + ficha.pre + extra * (p.pePorNivel + ficha.pre)),
    sanMax: Math.max(0, p.sanInicial + extra * p.sanPorNivel + soma.san - foraDoMaximo),
  }
}

// ——— Regras opcionais: Jogando sem Sanidade e Evolução por Patentes (Sobrevivendo ao Horror) ———

/**
 * Benefícios por patente: crédito e limite de itens das categorias I a IV (livro base, Tabela 3.1);
 * limite de PD e recuperação (SaH, Tabela 2.6, só na regra de patentes).
 */
export const PATENTES = [
  { nome: 'Recruta', prestigio: 0, limitePd: 1, recuperacao: 1, credito: 'Baixo', itens: { i: 2, ii: 0, iii: 0, iv: 0 } },
  { nome: 'Operador', prestigio: 20, limitePd: 3, recuperacao: 2, credito: 'Médio', itens: { i: 3, ii: 1, iii: 0, iv: 0 } },
  { nome: 'Agente especial', prestigio: 50, limitePd: 6, recuperacao: 3, credito: 'Médio', itens: { i: 3, ii: 2, iii: 1, iv: 0 } },
  { nome: 'Oficial de operações', prestigio: 100, limitePd: 10, recuperacao: 4, credito: 'Alto', itens: { i: 3, ii: 3, iii: 2, iv: 1 } },
  { nome: 'Agente de elite', prestigio: 200, limitePd: 15, recuperacao: 5, credito: 'Ilimitado', itens: { i: 3, ii: 3, iii: 3, iv: 2 } },
] as const

/** Índice (0 = recruta ... 4 = agente de elite) da maior patente cujo mínimo de prestígio foi atingido. */
export function indiceDaPatente(prestigio: number): number {
  let indice = 0
  PATENTES.forEach((p, i) => {
    if (prestigio >= p.prestigio) indice = i
  })
  return indice
}

export function patenteDaFicha(prestigio: number) {
  return PATENTES[indiceDaPatente(prestigio)]
}

/** Com Sanidade desligada (ou com patentes, que usa PD), os Pontos de Determinação ocupam o lugar de PE e SAN. */
export function usaDeterminacao(ficha: Pick<FichaPersonagem, 'regraSemSanidade' | 'regraPatente'>): boolean {
  return ficha.regraSemSanidade || ficha.regraPatente
}

/** Valores das classes na regra de patentes (SaH, p. 110-112): inicial e ganho a cada nova patente. */
const PROGRESSAO_PATENTE: Record<ClasseSlug, { pv: [number, number]; pd: [number, number] }> = {
  combatente: { pv: [20, 10], pd: [8, 4] },
  especialista: { pv: [16, 8], pd: [12, 6] },
  ocultista: { pv: [12, 6], pd: [16, 8] },
}

/**
 * PV e PD máximos pela patente: valor inicial + VIG/PRE, e a cada nova patente o ganho + VIG/PRE.
 * Nos bônus, o limite de PD faz o papel do nível (SaH: agente especial, limite 6, recebe +6 PV de Calejado).
 */
export function sugerirRecursosPatente(
  ficha: Pick<FichaPersonagem, 'classe' | 'vig' | 'pre' | 'prestigio'> & FichaComHabilidades,
): { pvMax: number; pdMax: number; bonus: BonusDeRecurso[] } | null {
  const slug = slugDaClasse(ficha.classe)
  if (!slug) return null
  const extra = indiceDaPatente(ficha.prestigio)
  const p = PROGRESSAO_PATENTE[slug]
  const bonus = bonusDeRecursos(ficha, { nivel: patenteDaFicha(ficha.prestigio).limitePd, vezesDoAtributo: extra + 1 })
  const soma = somaDosBonus(bonus)
  return {
    bonus,
    pvMax: p.pv[0] + ficha.vig + extra * (p.pv[1] + ficha.vig) + soma.pv,
    pdMax: p.pd[0] + ficha.pre + extra * (p.pd[1] + ficha.pre) + soma.pe,
  }
}

/**
 * Nível usado nos "Benefícios por NEX": o nível de exposição (NEX 5% = 1, NEX 35% = 7) ou, com a regra
 * NEX & Experiência (SaH, p. 98), o nível de experiência (1 nível equivale a 5% de NEX). Nulo sem NEX.
 */
export function nivelDaFicha(
  ficha: Pick<FichaPersonagem, 'nex' | 'regraNexExperiencia' | 'nivelExperiencia'>,
): number | null {
  if (ficha.regraNexExperiencia) return limitar(ficha.nivelExperiencia, 0, 20)
  return ficha.nex === null || ficha.nex < 5 ? null : nivelDeExposicao(ficha.nex)
}

/** Limite de PE por rodada = nível (de exposição ou de experiência). */
export function limitePePorRodada(
  ficha: Pick<FichaPersonagem, 'classe' | 'nex' | 'regraNexExperiencia' | 'nivelExperiencia'>,
): number {
  // Sem treinamento o limite é 1 (o livro diz isso do Sobrevivente; o Mundano precisa de 1 para usar Empenho).
  if (semTreinoDe(ficha)) return 1
  const nivel = nivelDaFicha(ficha)
  return nivel === null ? 0 : Math.max(1, nivel)
}

const mesmoNome = (a: string | null, b: string): boolean => !!a && a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }) === 0

/**
 * PE (ou PD) que dá para gastar por turno: o limite do nível ou da patente, +1 da origem Universitário
 * (Dedicação). Em rituais, o Intuitivo soma a Presença a partir do nível 8, NEX 40% (Presença Poderosa).
 * Nada disso entra na DT, que usa limitePePorRodada. Zero = ficha sem NEX.
 */
export function limiteDeGasto(
  ficha: Pick<FichaPersonagem, 'classe' | 'nex' | 'regraNexExperiencia' | 'nivelExperiencia' | 'regraPatente' | 'prestigio' | 'origem' | 'trilha' | 'pre'>,
  { ritual = false }: { ritual?: boolean } = {},
): number {
  const base = ficha.regraPatente ? patenteDaFicha(ficha.prestigio).limitePd : limitePePorRodada(ficha)
  if (base === 0) return 0
  const presenca = ritual && base >= 8 && mesmoNome(ficha.trilha?.trim() ?? null, 'Intuitivo') ? Math.max(0, ficha.pre) : 0
  return base + (mesmoNome(ficha.origem?.trim() ?? null, 'Universitário') ? 1 : 0) + presenca
}

/** Defesa = 10 + Agilidade + bônus de equipamento + outros bônus. */
export function calcularDefesa(ficha: Pick<FichaPersonagem, 'agi' | 'defesaEquip' | 'defesaOutros'>): number {
  return 10 + ficha.agi + ficha.defesaEquip + ficha.defesaOutros
}

/** −5 na Defesa com a carga acima do limite. */
export function penalidadeDeDefesa(ficha: Pick<FichaPersonagem, 'forAttr' | 'armas' | 'itens'>): number {
  return calcularCarga(ficha).situacao === 'normal' ? 0 : -5
}

type CamposDaDefesa = Pick<FichaPersonagem, 'agi' | 'defesaEquip' | 'defesaOutros' | 'forAttr' | 'armas' | 'itens'>

/** Defesa que vale na mesa. A coluna "defesa" gravada segue sem a penalidade, que muda com o inventário. */
export function defesaAtual(ficha: CamposDaDefesa): number {
  return calcularDefesa(ficha) + penalidadeDeDefesa(ficha)
}

/** Bloqueio: RD igual ao bônus de Fortitude. Só para treinados em Fortitude. */
export function valorBloqueio(ficha: Pick<FichaPersonagem, 'pericias' | 'itens'>): number | null {
  const e = ficha.pericias['Fortitude']
  return grauDaPericia(e) > 0 ? bonusDaPericia(e) + bonusDeVestimenta(ficha, 'Fortitude') : null
}

/** Esquiva: Defesa + bônus de Reflexos. Só para treinados em Reflexos. */
export function valorEsquiva(
  ficha: CamposDaDefesa & Pick<FichaPersonagem, 'pericias'>,
): number | null {
  const e = ficha.pericias['Reflexos']
  return grauDaPericia(e) > 0 ? defesaAtual(ficha) + bonusDaPericia(e) + bonusDeVestimenta(ficha, 'Reflexos') : null
}

/** De onde vêm os bônus de origem, trilha e poderes. */
const CAMPOS_DOS_BONUS: ReadonlyArray<keyof FichaPersonagem> = ['origem', 'trilha', 'intAttr', 'poderesClasse', 'poderesParanormais']

/** Campos que, ao mudar, pedem o recálculo de PV, PE e SAN máximos. */
const CAMPOS_DO_RECALCULO: ReadonlyArray<keyof FichaPersonagem> = [...CAMPOS_DOS_BONUS, 'classe', 'nex', 'vig', 'pre', 'nivelExperiencia', 'regraNexExperiencia', 'regraSemSanidade', 'estagio']

/** Atual de PV/PE: null significa "cheio". Quem estava cheio continua cheio no novo máximo. */
function ajustarAtual(atual: number | null, maxAntigo: number, maxNovo: number): number | null {
  if (atual === null) return null
  if (atual >= maxAntigo) return maxNovo
  return Math.min(atual, maxNovo)
}

type Maximos = Pick<FichaPersonagem, 'pvMax' | 'peMax' | 'sanMax'>

/** Os novos máximos e os atuais ajustados a eles; vazio quando nada mudou. */
function maximosNovos(ficha: FichaPersonagem, { pvMax, peMax, sanMax }: Maximos): Partial<FichaPersonagem> {
  if (pvMax === ficha.pvMax && peMax === ficha.peMax && sanMax === ficha.sanMax) return {}
  return {
    pvMax,
    peMax,
    sanMax,
    pvAtual: ajustarAtual(ficha.pvAtual, ficha.pvMax, pvMax),
    peAtual: ajustarAtual(ficha.peAtual, ficha.peMax, peMax),
    sanPerdida: Math.min(ficha.sanPerdida, sanMax),
  }
}

const CAMPOS_DA_PATENTE: ReadonlyArray<keyof FichaPersonagem> = [...CAMPOS_DOS_BONUS, 'classe', 'vig', 'pre', 'prestigio', 'regraPatente']

/**
 * Evolução por patentes: PV e PD máximos vêm da classe, da patente, do Vigor e da Presença.
 * Os PD ficam em peMax/peAtual (eles tomam o lugar do PE). Segue a mesma cautela do recálculo
 * por NEX: só age se os máximos estavam no padrão, exceto ao ligar a regra.
 */
function recalculoPorPatente(
  ficha: FichaPersonagem,
  patch: Partial<FichaPersonagem>,
  depois: FichaPersonagem,
): Partial<FichaPersonagem> {
  if (!CAMPOS_DA_PATENTE.some((campo) => campo in patch)) return {}
  const nova = sugerirRecursosPatente(depois)
  if (!nova) return {}

  const ligouAgora = !ficha.regraPatente && depois.regraPatente
  const antiga = ficha.regraPatente ? sugerirRecursosPatente(ficha) : null
  const zerados = ficha.pvMax === 0 && ficha.peMax === 0
  const padrao = antiga && { pvMax: antiga.pvMax, peMax: antiga.pdMax }
  const bonus = antiga ? somaDosBonus(antiga.bonus) : null
  const semBonus = padrao && bonus && { pvMax: padrao.pvMax - bonus.pv, peMax: padrao.peMax - bonus.pe }
  const noPadrao = [padrao, semBonus].some((p) => p && ficha.pvMax === p.pvMax && ficha.peMax === p.peMax)
  if (!ligouAgora && !zerados && !noPadrao) return {}

  const doZero = ligouAgora || zerados || !padrao
  return maximosNovos(ficha, {
    pvMax: doZero ? nova.pvMax : ficha.pvMax + nova.pvMax - padrao.pvMax,
    peMax: doZero ? nova.pdMax : ficha.peMax + nova.pdMax - padrao.peMax,
    sanMax: ficha.sanMax,
  })
}

/**
 * Recalcula PV, PE e SAN máximos sozinho quando classe, NEX, atributo, origem, trilha ou poder mudam.
 * Só age se os máximos ainda estão no padrão (zerados, ou iguais ao valor calculado antes da
 * mudança, com ou sem os bônus): quem digitou outro valor à mão não é sobrescrito.
 * Retorna só o que deve ser somado ao patch (vazio quando não há o que fazer).
 */
function recalculoDeRecursos(
  ficha: FichaPersonagem,
  patch: Partial<FichaPersonagem>,
): Partial<FichaPersonagem> {
  const depois = { ...ficha, ...patch }
  if (depois.regraPatente) return recalculoPorPatente(ficha, patch, depois)

  if (!CAMPOS_DO_RECALCULO.some((campo) => campo in patch)) return {}

  const nova = sugerirRecursos({ ...ficha, ...patch })
  if (!nova) return {}

  const antiga = sugerirRecursos(ficha)
  const zerados = ficha.pvMax === 0 && ficha.peMax === 0 && ficha.sanMax === 0
  if (zerados || !antiga) return zerados ? maximosNovos(ficha, nova) : {}

  const bonus = somaDosBonus(antiga.bonus)
  const semBonus = { pvMax: antiga.pvMax - bonus.pv, peMax: antiga.peMax - bonus.pe, sanMax: antiga.sanMax - bonus.san }
  const noPadrao = [antiga, semBonus].some((p) => ficha.pvMax === p.pvMax && ficha.peMax === p.peMax && ficha.sanMax === p.sanMax)
  if (!noPadrao) return {}

  // Só a diferença: a ficha que ainda não tinha os bônus não ganha os antigos de surpresa.
  return maximosNovos(ficha, {
    pvMax: Math.max(0, ficha.pvMax + nova.pvMax - antiga.pvMax),
    peMax: Math.max(0, ficha.peMax + nova.peMax - antiga.peMax),
    sanMax: Math.max(0, ficha.sanMax + nova.sanMax - antiga.sanMax),
  })
}

// ——— Carga ———

export interface Carga {
  usados: number
  /** Limite sem penalidade: 5 por ponto de Força (2 se Força 0). */
  limite: number
  /** Não pode carregar mais que o dobro do limite. */
  maximo: number
  situacao: 'normal' | 'sobrecarregado' | 'excedido'
  /** Espaços extras de equipamento (mochila militar), já somados ao limite. */
  bonus: number
}

export function calcularCarga(
  ficha: Pick<FichaPersonagem, 'forAttr' | 'armas' | 'itens'>,
): Carga {
  const usados =
    ficha.armas.reduce((soma, a) => soma + (Number.isFinite(a.espacos) ? a.espacos : 0), 0) +
    ficha.itens.reduce((soma, i) => soma + espacosDoItem(i), 0)

  // Mochila militar (OPRPG): não ocupa espaço e aumenta a capacidade em 2. Não acumula.
  const bonus = ficha.itens.some((i) => i.nome.trim().toLowerCase() === 'mochila militar') ? 2 : 0
  const limite = (ficha.forAttr > 0 ? ficha.forAttr * 5 : 2) + bonus
  const maximo = limite * 2
  const situacao = usados > maximo ? 'excedido' : usados > limite ? 'sobrecarregado' : 'normal'

  return { usados, limite, maximo, situacao, bonus }
}

/** −5 em Acrobacia, Crime e Furtividade com a carga acima do limite. */
export function penalidadeDeCarga(ficha: Pick<FichaPersonagem, 'forAttr' | 'armas' | 'itens'>, pericia: string): number {
  return COM_CARGA.has(pericia) && calcularCarga(ficha).situacao !== 'normal' ? -5 : 0
}

/**
 * Deslocamento que vale na mesa: −3 m com a carga acima do limite. O campo gravado segue sem a
 * penalidade. Texto sem um valor em metros volta como está, com penalidade 0.
 */
export function deslocamentoAtual(
  ficha: Pick<FichaPersonagem, 'deslocamento' | 'forAttr' | 'armas' | 'itens'>,
): { texto: string; penalidade: 0 | -3 } {
  const valor = /(\d+(?:[.,]\d+)?)(?=\s*m)/i
  if (calcularCarga(ficha).situacao === 'normal' || !valor.test(ficha.deslocamento)) {
    return { texto: ficha.deslocamento, penalidade: 0 }
  }
  const texto = ficha.deslocamento.replace(valor, (metros) =>
    String(Math.max(0, Number(metros.replace(',', '.')) - 3)).replace('.', ','),
  )
  return { texto, penalidade: -3 }
}

/**
 * +2 da vestimenta (+5 com Aprimorado). Bônus de item não acumula na mesma perícia e só duas
 * vestimentas valem ao mesmo tempo: contam as duas primeiras perícias na ordem do inventário.
 */
export function bonusDeVestimenta(ficha: Pick<FichaPersonagem, 'itens'>, pericia: string): number {
  const porPericia = new Map<string, number>()
  for (const item of ficha.itens) {
    const lido = lerItemDePericia(item.nome)
    if (!lido?.pericia || lido.noCatalogo.toLowerCase() !== 'vestimenta' || item.equipado === false) continue
    const aprimorado = item.modificacoes?.some((m) => m.nome.trim().toLowerCase() === 'aprimorado')
    porPericia.set(lido.pericia, Math.max(porPericia.get(lido.pericia) ?? 0, aprimorado ? 5 : 2))
  }
  return [...porPericia].slice(0, 2).find(([nome]) => nome === pericia)?.[1] ?? 0
}

/** Bônus que de fato entra na rolagem: treino + outros + vestimenta + penalidade de carga. */
export function totalDaPericia(ficha: Pick<FichaPersonagem, 'forAttr' | 'armas' | 'itens' | 'pericias'>, pericia: string): number {
  return bonusDaPericia(ficha.pericias[pericia]) + bonusDeVestimenta(ficha, pericia) + penalidadeDeCarga(ficha, pericia)
}

// ——— Contagem de munição (OPRPG, p. 174) ———

/** Capacidade de armazenamento das armas de fogo do livro: ataques antes de recarregar. */
const CAPACIDADE_ARMAS: ReadonlyArray<readonly [string, number]> = [
  ['pistola', 12],
  ['revolver', 6],
  ['fuzil de caca', 4],
  ['submetralhadora', 20],
  ['espingarda', 6],
  ['fuzil de assalto', 30],
  ['fuzil de precisao', 1],
  ['metralhadora', 50],
]

/** Capacidade sugerida pelo nome da arma (igualdade exata, sem acento ou maiúsculas). Nulo se não for arma de fogo conhecida. */
export function capacidadeSugerida(nome: string): number | null {
  const normal = nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
  return CAPACIDADE_ARMAS.find(([n]) => n === normal)?.[1] ?? null
}

/** Atributo-base de uma perícia nesta ficha: o escolhido pelo jogador, ou o padrão da perícia. */
export function atributoDaPericia(ficha: Pick<FichaPersonagem, 'pericias'>, nome: string): Atributo {
  const alterado = ficha.pericias[nome]?.atributo
  if (alterado) return alterado
  return PERICIAS.find((p) => p.nome === nome)?.atributo ?? 'agi'
}

/** Arma do catálogo do site no formato dos campos de ataque da ficha. */
export function armaParaFicha(a: Arma): ArmaCatalogo {
  return {
    nome: a.nome,
    dano: a.danoUmaMao ?? a.danoDuasMaos ?? '',
    critico: a.criticoMargem >= 20 ? `x${a.criticoMulti}` : `${a.criticoMargem}/x${a.criticoMulti}`,
    alcance: a.alcance ?? '',
    tipo: a.tipoDano ?? '',
    espacos: a.espacos,
    categoria: a.categoria,
    ...(a.capacidade ? { capacidade: a.capacidade } : {}),
    // Luta no corpo a corpo, Pontaria à distância. Arma ágil soma Agilidade; corpo a corpo, arremesso
    // e arco composto/estilingue somam Força; demais armas de disparo e de fogo não somam atributo.
    pericia: a.tipoCombate === 'corpo_a_corpo' ? 'Luta' : 'Pontaria',
    atributoDano: a.agil
      ? 'agi'
      : a.tipoCombate === 'corpo_a_corpo' || a.subtipo === 'arremesso' || ['arco-composto', 'estilingue'].includes(a.slug)
        ? 'for'
        : undefined,
  }
}

const CATEGORIAS_DE_ITEM = ['0', 'I', 'II', 'III', 'IV'] as const

/** Posição numérica da categoria do item já com modificações. Pode passar de 4 (acima do permitido). */
export function nivelDeCategoria(item: Pick<EquipItem, 'categoria' | 'modificacoes'>): number {
  const base = CATEGORIAS_DE_ITEM.indexOf(item.categoria ?? '0')
  const mods = item.modificacoes ?? []
  const comuns = mods.filter((m) => !m.maldicao).reduce((soma, m) => soma + m.incremento, 0)
  const maldicoes = mods.filter((m) => m.maldicao).length
  // A primeira maldição aumenta a categoria em II; as seguintes, em I.
  return base + comuns + (maldicoes > 0 ? maldicoes + 1 : 0)
}

export function categoriaEfetiva(item: Pick<EquipItem, 'categoria' | 'modificacoes'>): CategoriaItem {
  return CATEGORIAS_DE_ITEM[Math.min(4, nivelDeCategoria(item))]
}

/**
 * Proteção do inventário entra na Defesa pela diferença, para não apagar o bônus digitado à mão.
 */
function recalculoDaProtecao(ficha: FichaPersonagem, patch: Partial<FichaPersonagem>): Partial<FichaPersonagem> {
  // Bônus já no patch (desfazer) vale como está.
  if (!patch.itens || patch.defesaEquip !== undefined) return {}
  const diferenca = defesaDoInventario(patch.itens) - defesaDoInventario(ficha.itens)
  if (diferenca === 0) return {}
  const defesaEquip = Math.max(0, ficha.defesaEquip + diferenca)
  return { defesaEquip, defesa: calcularDefesa({ ...ficha, ...patch, defesaEquip }) }
}

export function recalculoAutomatico(ficha: FichaPersonagem, patch: Partial<FichaPersonagem>): Partial<FichaPersonagem> {
  const recursos = recalculoDeRecursos(ficha, patch)
  // O que já veio no pedido vale como está: é o desfazer, ou quem mudou já fez a conta.
  const calculados = Object.fromEntries(Object.entries(recursos).filter(([campo]) => !(campo in patch)))
  return { ...calculados, ...recalculoDaProtecao(ficha, patch) }
}
