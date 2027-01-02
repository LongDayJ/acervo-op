/**
 * Regras da criação de personagem (Livro Básico, capítulo 1), em funções puras.
 * Classes: quadro "Características" de cada classe. Atributos: "Geração de atributos".
 * Perícias: "Se receber uma perícia que já havia recebido pela origem, escolha outra."
 */

import { PERICIAS, sugerirRecursos, ATRIBUTO_NOME, type Atributo, nivelDeExposicao } from '@/lib/ficha-rules'
import type { Ritual, FichaPersonagem, Origem, Trilha } from '@/lib/types'

export type ClasseSlug = 'combatente' | 'especialista' | 'ocultista' | 'mundano' | 'sobrevivente'

export interface ClasseCriacao {
  slug: ClasseSlug
  nome: string
  resumo: string
  /** Perícias que a classe sempre treina. */
  fixas: string[]
  /** Grupos "uma das duas": o jogador escolhe uma perícia de cada grupo. */
  escolhas: string[][]
  /** Perícias livres: este número mais o Intelecto. */
  livresBase: number
  /** Perícias que sobem um grau em NEX 35% e 70%: este número mais o Intelecto. */
  grausBase?: number
  proficiencias: string
  /** NEX 0%: recebe 3 pontos de atributo (e não 4), sem trilha, poderes nem rituais. */
  semTreino?: boolean
  /** Habilidades que a classe já dá na criação e vão para a ficha. */
  habilidades?: { nome: string; descricao: string }[]
}

const EMPENHO = {
  nome: 'Empenho',
  descricao: 'Quando faz um teste de perícia, você pode gastar 1 PE para receber +2 nesse teste.',
}

export const CLASSES: ReadonlyArray<ClasseCriacao> = [
  {
    slug: 'combatente',
    nome: 'Combatente',
    resumo: 'Treinado para o combate. Mais pontos de vida e proficiência com armas táticas.',
    fixas: [],
    escolhas: [
      ['Luta', 'Pontaria'],
      ['Fortitude', 'Reflexos'],
    ],
    livresBase: 1,
    grausBase: 2,
    proficiencias: 'Armas simples, armas táticas e proteções leves',
  },
  {
    slug: 'especialista',
    nome: 'Especialista',
    resumo: 'Mestre em perícias. É a classe que treina mais perícias.',
    fixas: [],
    escolhas: [],
    livresBase: 7,
    grausBase: 5,
    proficiencias: 'Armas simples e proteções leves',
  },
  {
    slug: 'ocultista',
    nome: 'Ocultista',
    resumo: 'Lida com o paranormal. Mais pontos de esforço e Sanidade; treinado em Ocultismo e Vontade.',
    fixas: ['Ocultismo', 'Vontade'],
    escolhas: [],
    livresBase: 3,
    grausBase: 3,
    proficiencias: 'Armas simples',
  },
  {
    slug: 'mundano',
    nome: 'Mundano',
    resumo: 'Pessoa comum, NEX 0%, sem contato com o paranormal. Regra opcional do Livro Básico.',
    fixas: [],
    escolhas: [],
    livresBase: 1,
    proficiencias: 'Armas simples',
    semTreino: true,
    habilidades: [EMPENHO],
  },
  {
    slug: 'sobrevivente',
    nome: 'Sobrevivente',
    resumo: 'Pessoa comum frente ao horror, NEX 0%, evolui por estágios. Sobrevivendo ao Horror.',
    fixas: [],
    escolhas: [],
    livresBase: 1,
    proficiencias: 'Armas simples',
    semTreino: true,
    habilidades: [EMPENHO],
  },
]

export function classePorSlug(slug: string | null): ClasseCriacao | null {
  return CLASSES.find((c) => c.slug === slug) ?? null
}

// ——— Atributos ———

export type Atributos = Record<Atributo, number>

export const ATRIBUTOS_INICIAIS: Atributos = { agi: 1, for: 1, int: 1, pre: 1, vig: 1 }
export const ATRIBUTO_MAXIMO_INICIAL = 3
/** Todos começam em 1 (soma 5) e há 4 pontos; zerar um atributo devolve 1 ponto. Em qualquer caso a soma final é 9. */
export const SOMA_ATRIBUTOS = 9

export const ORDEM_ATRIBUTOS: Atributo[] = ['agi', 'for', 'int', 'pre', 'vig']

const soma = (a: Atributos): number => ORDEM_ATRIBUTOS.reduce((t, k) => t + a[k], 0)
const zerados = (a: Atributos): number => ORDEM_ATRIBUTOS.filter((k) => a[k] === 0).length
/** Quanto os atributos passam do teto inicial (3): cada ponto desses veio de um "Aumento de Atributo". */
const excesso = (a: Atributos): number => ORDEM_ATRIBUTOS.reduce((t, k) => t + Math.max(0, a[k] - ATRIBUTO_MAXIMO_INICIAL), 0)

/** Nenhum atributo passa de 5 pelos aumentos de NEX. */
export const ATRIBUTO_MAXIMO = 5

/** `aumentos` = quantos "Aumento de Atributo" o NEX inicial já concedeu (20%, 50%, 80%, 95%). */
export function pontosRestantes(a: Atributos, aumentos = 0): number {
  return SOMA_ATRIBUTOS + aumentos - soma(a)
}

export function podeAumentar(a: Atributos, k: Atributo, aumentos = 0): boolean {
  if (pontosRestantes(a, aumentos) <= 0) return false
  if (a[k] < ATRIBUTO_MAXIMO_INICIAL) return true
  return a[k] < ATRIBUTO_MAXIMO && excesso(a) < aumentos
}

/** Reduzir até 1 é sempre permitido; até 0 só para um atributo. */
export function podeDiminuir(a: Atributos, k: Atributo): boolean {
  if (a[k] > 1) return true
  return a[k] === 1 && zerados(a) === 0
}

// ——— NEX inicial: o que cada marco concede ———

export const NEX_OPCOES: ReadonlyArray<number> = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 99]

export interface Marcos {
  /** A trilha é escolhida em NEX 10%. */
  trilha: boolean
  /** Poderes de classe: 15%, 30%, 45%, 60%, 75%, 90% mais o poder da Versatilidade (50%). */
  poderes: number
  /** +1 em um atributo, em 20%, 50%, 80% e 95% (máximo 5). */
  aumentosAtributo: number
  /** Grau de treinamento, em 35% e 70%. */
  aumentosGrau: number
}

/** Tabelas 1.3 a 1.5 do Livro Básico (iguais nas três classes para estes marcos). */
export function marcosDoNex(nex: number): Marcos {
  const ate = (lista: number[]): number => lista.filter((n) => nex >= n).length
  return {
    trilha: nex >= 10,
    poderes: ate([15, 30, 45, 60, 75, 90]) + (nex >= 50 ? 1 : 0),
    aumentosAtributo: ate([20, 50, 80, 95]),
    aumentosGrau: ate([35, 70]),
  }
}

// ——— Perícias ———

export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

const NOMES_PERICIAS = PERICIAS.map((p) => p.nome)

/** Procura nomes de perícias dentro de um texto livre, na ordem em que aparecem. */
function periciasNoTexto(texto: string): string[] {
  const alvo = normalizar(texto)
  return NOMES_PERICIAS.map((nome) => ({ nome, pos: alvo.search(new RegExp(`\\b${normalizar(nome)}\\b`)) }))
    .filter((x) => x.pos >= 0)
    .sort((a, b) => a.pos - b.pos)
    .map((x) => x.nome)
}

export interface PericiasDaOrigem {
  /** Perícias treinadas pela origem sem escolha. */
  fixas: string[]
  /** Perícias a mais que o jogador escolhe (livres, ou entre `opcoes` quando houver). */
  extras: number
  opcoes: string[] | null
  aviso: string | null
}

/**
 * 56 das 59 origens trazem um par simples ("Ciências e Investigação."). As três especiais
 * (Amnésico, Profetizado, Ferido por Ritual) são tratadas à parte.
 */
export function periciasDaOrigem(origem: Origem): PericiasDaOrigem {
  const texto = Array.isArray(origem.periciasTreinadas) ? origem.periciasTreinadas.join(' ') : ''
  const nome = normalizar(origem.nome)

  if (nome === 'amnesico') {
    return { fixas: [], extras: 2, opcoes: null, aviso: 'No livro, o mestre define as duas perícias. Combine com ele e escolha aqui.' }
  }
  if (nome === 'profetizado') {
    return { fixas: ['Vontade'], extras: 1, opcoes: null, aviso: 'Vontade e mais uma perícia à sua escolha.' }
  }
  if (nome === 'ferido por ritual') {
    return {
      fixas: ['Ocultismo'],
      extras: 1,
      opcoes: ['Fortitude', 'Vontade', 'Reflexos'],
      aviso: 'A segunda perícia depende do elemento do ritual: Fortitude (Sangue), Vontade (Morte, Conhecimento) ou Reflexos (Energia).',
    }
  }

  const achadas = periciasNoTexto(texto)
  if (achadas.length === 2) return { fixas: achadas, extras: 0, opcoes: null, aviso: null }
  return {
    fixas: achadas.slice(0, 2),
    extras: Math.max(0, 2 - achadas.length),
    opcoes: null,
    aviso: texto ? `Texto da origem: ${texto}` : null,
  }
}

export interface EstadoPericias {
  /** Escolha de cada grupo "uma das duas" da classe (pelo índice do grupo). */
  escolhasClasse: Record<number, string>
  /** Escolhas das extras da origem. */
  extrasOrigem: string[]
  /** Perícias livres da classe. */
  livres: string[]
}

export interface ResumoPericias {
  origem: string[]
  classe: string[]
  /** Treinadas por escolha livre ou extra de origem. */
  escolhidas: string[]
  /** Todas as treinadas, sem repetição. */
  todas: Set<string>
  /** Quantas livres o jogador ainda pode escolher (pode ser negativo se exceder). */
  livresRestantes: number
  livresTotal: number
  extrasRestantes: number
  /** Grupos da classe ainda sem escolha. */
  gruposPendentes: number
}

/**
 * Consolida as perícias. Perícia que a classe daria e que a origem já deu vira uma escolha
 * livre a mais ("escolha outra").
 */
export function resumirPericias(
  origem: PericiasDaOrigem,
  classe: ClasseCriacao,
  intelecto: number,
  estado: EstadoPericias,
): ResumoPericias {
  const daOrigem = new Set(origem.fixas)
  let livresExtras = 0
  const daClasse: string[] = []

  for (const nome of classe.fixas) {
    if (daOrigem.has(nome)) livresExtras += 1
    else daClasse.push(nome)
  }

  let gruposPendentes = 0
  classe.escolhas.forEach((grupo, i) => {
    const escolhida = estado.escolhasClasse[i]
    if (!escolhida || !grupo.includes(escolhida)) {
      gruposPendentes += 1
      return
    }
    if (daOrigem.has(escolhida) || daClasse.includes(escolhida)) livresExtras += 1
    else daClasse.push(escolhida)
  })

  const todas = new Set<string>([...origem.fixas, ...daClasse])
  const extrasValidos = estado.extrasOrigem.filter((n) => !todas.has(n))
  extrasValidos.forEach((n) => todas.add(n))
  const livresValidas = estado.livres.filter((n) => !todas.has(n))
  livresValidas.forEach((n) => todas.add(n))

  const livresTotal = classe.livresBase + intelecto + livresExtras
  return {
    origem: origem.fixas,
    classe: daClasse,
    escolhidas: [...extrasValidos, ...livresValidas],
    todas,
    livresTotal,
    livresRestantes: livresTotal - livresValidas.length,
    extrasRestantes: origem.extras - extrasValidos.length,
    gruposPendentes,
  }
}

// ——— Grau de treinamento (NEX 35% e 70%) ———

/** Em cada marco, perícias treinadas sobem um grau (treinado → veterano → expert): o número da classe + Intelecto. */
export function pontosDeGrau(classe: ClasseCriacao | null, intelecto: number, aumentosGrau: number): number {
  return aumentosGrau * ((classe?.grausBase ?? 0) + intelecto)
}

/** Treinado (1) pode chegar a veterano (2) no primeiro marco e a expert (3) no segundo. */
export function grauMaximo(aumentosGrau: number): number {
  return Math.min(3, 1 + aumentosGrau)
}

export const NOME_GRAU: Record<number, string> = { 1: 'Treinado', 2: 'Veterano', 3: 'Expert' }

/** Só conta aumentos de perícias treinadas, limitados ao grau máximo. */
export function extrasValidos(extras: Record<string, number>, treinadas: Set<string>, aumentosGrau: number): Record<string, number> {
  const limite = grauMaximo(aumentosGrau) - 1
  const saida: Record<string, number> = {}
  for (const [nome, n] of Object.entries(extras)) {
    if (treinadas.has(nome) && n > 0) saida[nome] = Math.min(n, limite)
  }
  return saida
}

export function pontosDeGrauUsados(extras: Record<string, number>): number {
  return Object.values(extras).reduce((t, n) => t + n, 0)
}

// ——— Requisitos de poderes ———

export interface ContextoRequisitos {
  atributos: Atributos
  treinadas: Set<string>
  nex: number
}

export interface ResultadoRequisitos {
  /** false só quando algum requisito reconhecido NÃO é atendido. */
  atende: boolean
  naoAtendidos: string[]
  /** Textos que não soubemos avaliar; o jogador confere. */
  naoVerificados: string[]
}

const CHAVE_ATRIBUTO: Record<string, Atributo> = { agi: 'agi', for: 'for', int: 'int', pre: 'pre', vig: 'vig' }

/** Avalia um requisito simples. Retorna null quando o texto não é reconhecido. */
function requisitoSimples(texto: string, ctx: ContextoRequisitos): boolean | null {
  const t = texto.replace(/[.;]+$/, '').trim()

  const attr = t.match(/^(agi|for|int|pre|vig)\s*(\d)$/)
  if (attr) return ctx.atributos[CHAVE_ATRIBUTO[attr[1]]] >= Number(attr[2])

  const nex = t.match(/^nex\s*(\d{1,2})\s*%?$/)
  if (nex) return ctx.nex >= Number(nex[1])

  // "treinado em Luta ou Pontaria" (basta uma) e "treinado em Percepção e Tática" (precisa das duas):
  // o "ou"/"e" pertence ao "treinado em", por isso este caso é avaliado antes de separar alternativas.
  const treino = t.match(/^treinad[oa]\s+em\s+(.+)$/)
  if (treino) {
    const nomes = periciasNoTexto(treino[1])
    if (nomes.length === 0) return null
    return /\sou\s/.test(treino[1]) ? nomes.some((n) => ctx.treinadas.has(n)) : nomes.every((n) => ctx.treinadas.has(n))
  }
  return null
}

/** Um requisito pode trazer alternativas ("For 2 ou Agi 3"): basta uma. */
function requisitoAtendido(texto: string, ctx: ContextoRequisitos): boolean | null {
  const t = normalizar(texto)
  if (/^treinad[oa]\s+em\s/.test(t)) return requisitoSimples(t, ctx)

  const resultados = t.split(/\s+ou\s+/).map((alt) => requisitoSimples(alt, ctx))
  if (resultados.some((r) => r === true)) return true
  if (resultados.every((r) => r === false)) return false
  return null
}

/**
 * Cada item do array é um requisito (todos valem). "Nenhum", "N/A" e habilidades de classe
 * (como "Escolhido pelo Outro Lado") não bloqueiam: ficam como "não verificados".
 */
export function avaliarRequisitos(requisitos: string[] | null, ctx: ContextoRequisitos): ResultadoRequisitos {
  const naoAtendidos: string[] = []
  const naoVerificados: string[] = []

  for (const bruto of requisitos ?? []) {
    const texto = bruto.trim()
    const n = normalizar(texto)
    if (!n || n === 'nenhum' || n === 'n/a') continue

    const r = requisitoAtendido(texto, ctx)
    if (r === false) naoAtendidos.push(texto)
    else if (r === null) naoVerificados.push(texto)
  }
  return { atende: naoAtendidos.length === 0, naoAtendidos, naoVerificados }
}

// ——— Trilhas e poderes (dados da API, reduzidos ao que a criação usa) ———

export interface HabilidadeResumo {
  progressao: number
  nome: string
  descricao: string
}

export interface TrilhaResumo {
  slug: string
  nome: string
  descricao: string
  classeSlug: string
  fonte: { nome: string; sigla: string }
  habilidades: HabilidadeResumo[]
}

export interface PoderResumo {
  slug: string
  nome: string
  tipo: string
  requisitos: string[] | null
  descricao: string
}

/** Só o que a criação e a subida de nível usam: evita mandar ids e afins para o navegador. */
export const resumirTrilha = (t: Trilha): TrilhaResumo => ({
  slug: t.slug,
  nome: t.nome,
  descricao: t.descricao,
  classeSlug: t.classe.slug,
  fonte: { nome: t.fonte.nome, sigla: t.fonte.abreviacao ?? t.fonte.nome },
  habilidades: t.habilidades.map((h) => ({ progressao: h.progressao, nome: h.nome, descricao: h.descricao })),
})

/** Habilidades da trilha já liberadas no NEX informado. */
export function habilidadesLiberadas(trilha: TrilhaResumo, nex: number): HabilidadeResumo[] {
  return trilha.habilidades.filter((h) => h.progressao <= nex).sort((a, b) => a.progressao - b.progressao)
}

// ——— Rituais do Ocultista (Escolhido pelo Outro Lado) ———

export interface RitualResumo {
  slug: string
  nome: string
  circulo: number
  elementos: string[]
  execucao: string | null
  alcance: string | null
  area: string | null
  alvo: string | null
  efeito: string | null
  duracao: string | null
  resistencia: string | null
  descricao: string
  fonte: string | null
  modificacoes: NonNullable<Ritual['modificacoes']>
}

/** NEX em que cada avanço acontece: 10%, 15%, ..., 95%, 99%. */
const AVANCOS_DE_NEX: ReadonlyArray<number> = [10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 99]

/** Maior círculo que o Ocultista lança no NEX: 1º, 2º em 25%, 3º em 55%, 4º em 85%. */
export function maiorCirculo(nex: number): number {
  return nex >= 85 ? 4 : nex >= 55 ? 3 : nex >= 25 ? 2 : 1
}

export interface VagasRituais {
  /** Começa com 3 rituais de 1º círculo e aprende 1 a cada avanço de NEX. */
  total: number
  /** Vagas que aceitam círculo 2 ou maior (avanços a partir de NEX 25%). */
  ate2: number
  /** Vagas que aceitam círculo 3 ou maior (a partir de NEX 55%). */
  ate3: number
  /** Vagas que aceitam círculo 4 (a partir de NEX 85%). */
  ate4: number
}

/** Cada ritual aprendido num avanço pode ser de qualquer círculo que o Ocultista já lançava naquele NEX. */
export function vagasDeRituais(nex: number): VagasRituais {
  const avancos = AVANCOS_DE_NEX.filter((n) => n <= nex)
  const desde = (limite: number): number => avancos.filter((n) => n >= limite).length
  return { total: 3 + avancos.length, ate2: desde(25), ate3: desde(55), ate4: desde(85) }
}

export interface ResumoRituais {
  total: number
  restantes: number
  porCirculo: Record<1 | 2 | 3 | 4, number>
}

export function resumirRituais(escolhidos: RitualResumo[], nex: number): ResumoRituais {
  const vagas = vagasDeRituais(nex)
  const porCirculo = { 1: 0, 2: 0, 3: 0, 4: 0 }
  escolhidos.forEach((r) => {
    if (r.circulo >= 1 && r.circulo <= 4) porCirculo[r.circulo as 1 | 2 | 3 | 4] += 1
  })
  return { total: escolhidos.length, restantes: vagas.total - escolhidos.length, porCirculo }
}

/**
 * Diz se ainda cabe mais um ritual deste círculo. As vagas são aninhadas (quem aceita o 4º
 * aceita o 3º, o 2º e o 1º), então basta conferir a contagem "deste círculo para cima".
 */
export function cabeRitual(escolhidos: RitualResumo[], circulo: number, nex: number): boolean {
  const vagas = vagasDeRituais(nex)
  if (circulo < 1 || circulo > maiorCirculo(nex)) return false
  if (escolhidos.length + 1 > vagas.total) return false
  const limites: Array<[number, number]> = [[2, vagas.ate2], [3, vagas.ate3], [4, vagas.ate4]]
  return limites.every(([minimo, vagasDoNivel]) => {
    if (circulo < minimo) return true
    return escolhidos.filter((r) => r.circulo >= minimo).length + 1 <= vagasDoNivel
  })
}

/** Texto curto para a ficha: elementos e dados de uso antes da descrição. */
export function descreverRitual(r: RitualResumo): string {
  const dados = ([
    ['Execução', r.execucao],
    ['Alcance', r.alcance],
    ['Alvo', r.alvo],
    ['Área', r.area],
    ['Efeito', r.efeito],
    ['Duração', r.duracao],
    ['Resistência', r.resistencia],
  ] as Array<[string, string | null]>)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}: ${v}`)
    .join(' · ')
  const elementos = r.elementos.length > 0 ? `[${r.elementos.join(', ')}] ` : ''
  return `${elementos}${dados}${dados ? ' — ' : ''}${r.descricao}`.trim()
}

// ——— Montagem da ficha ———

export interface EntradaCriacao {
  nome: string
  classe: ClasseCriacao
  origem: Origem
  /** Define a progressão (trilha, poderes, atributos). Com a regra separada, é o nível x 5. */
  nex: number
  /** Regra NEX & Experiência: o NEX de exposição, à parte do nível. Nulo na regra padrão. */
  exposicao: number | null
  atributos: Atributos
  treinadas: Set<string>
  /** Aumentos de grau por perícia (0 = só treinado). */
  extrasGrau: Record<string, number>
  trilha: TrilhaResumo | null
  poderes: PoderResumo[]
  /** Só para o Ocultista. */
  rituais: RitualResumo[]
  aparencia: string
}

function agruparRituais(rituais: RitualResumo[]): NonNullable<FichaPersonagem['rituais']> {
  const grupos: NonNullable<FichaPersonagem['rituais']> = { c1: [], c2: [], c3: [], c4: [] }
  const chave = { 1: 'c1', 2: 'c2', 3: 'c3', 4: 'c4' } as const
  rituais.forEach((r) => {
    const k = chave[r.circulo as 1 | 2 | 3 | 4]
    if (k) grupos[k].push({ nome: r.nome, descricao: descreverRitual(r) })
  })
  return grupos
}

/** Campos que a ficha recebe ao ser criada pelo fluxo guiado (enviados por PATCH após o POST). */
export function montarFicha(e: EntradaCriacao): Partial<FichaPersonagem> {
  const pericias: FichaPersonagem['pericias'] = {}
  e.treinadas.forEach((nome) => {
    const grau = Math.min(3, 1 + (e.extrasGrau[nome] ?? 0)) as 1 | 2 | 3
    pericias[nome] = { treinada: true, grau, bonus: 0 }
  })

  const separado = e.exposicao !== null
  const nivelExperiencia = !separado ? 1 : e.classe.semTreino ? 0 : nivelDeExposicao(e.nex)

  const habilidades = [
    ...(e.classe.habilidades ?? []),
    ...(e.origem.nomeDoPoder ? [{ nome: e.origem.nomeDoPoder, descricao: e.origem.poderDeOrigem }] : []),
    ...(e.trilha ? habilidadesLiberadas(e.trilha, e.nex).map((h) => ({ nome: h.nome, descricao: h.descricao })) : []),
    ...e.poderes.map((p) => ({ nome: p.nome, descricao: p.descricao })),
  ]
  const recursos = sugerirRecursos({ classe: e.classe.nome, nex: e.nex, vig: e.atributos.vig, pre: e.atributos.pre, regraNexExperiencia: separado, nivelExperiencia, regraSemSanidade: false, estagio: 1, trilha: e.trilha?.nome ?? null, origem: e.origem.nome, intAttr: e.atributos.int, poderesClasse: habilidades })

  return {
    nome: e.nome.trim(),
    classe: e.classe.nome,
    origem: e.origem.nome,
    nex: e.exposicao ?? e.nex,
    // Só enviados com a regra ligada: em campanha, a API recusa valor diferente do padrão dela.
    ...(separado ? { regraNexExperiencia: true, nivelExperiencia } : {}),
    ...(e.trilha ? { trilha: e.trilha.nome } : {}),
    agi: e.atributos.agi,
    forAttr: e.atributos.for,
    intAttr: e.atributos.int,
    pre: e.atributos.pre,
    vig: e.atributos.vig,
    pericias,
    proficiencias: e.classe.proficiencias,
    defesa: 10 + e.atributos.agi,
    ...(recursos ? { pvMax: recursos.pvMax, peMax: recursos.peMax, sanMax: recursos.sanMax } : {}),
    poderesClasse: habilidades,
    ...(e.classe.slug === 'ocultista' && e.rituais.length > 0 ? { rituais: agruparRituais(e.rituais) } : {}),
    ...(e.aparencia.trim() ? { aparenciaTexto: e.aparencia.trim() } : {}),
  }
}

export { ATRIBUTO_NOME }
