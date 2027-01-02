/** Subir um nível (5% de NEX): o que ele dá e o que muda na ficha. A tela só mostra. */

import type { ItemCatalogo } from '@/actions/catalogo'
import type { ElementoDeComponente } from './componentes'
import { ATRIBUTO_MAXIMO, classePorSlug, grauMaximo, marcosDoNex, normalizar, pontosDeGrau, type ClasseCriacao, type TrilhaResumo } from './criacao'
import { calcularDefesa, grauDaPericia, nivelDaFicha, PERICIAS, slugDaClasse, sugerirRecursos, usaDeterminacao, valorAtributo, type Atributo } from './ficha-rules'
import { patchDeTranscender, type OpcaoDeTranscender, type RitualAprendido } from './transcender'
import type { FichaPersonagem, PoderFichaItem, RituaisData } from './types'

const NIVEL_MAXIMO = 20
const NEX_DA_TRILHA = [10, 40, 65, 99]

export const CAMPO_DO_ATRIBUTO = { agi: 'agi', for: 'forAttr', int: 'intAttr', pre: 'pre', vig: 'vig' } as const

export interface Subida {
  nivel: number
  /** NEX da tabela da classe. Com NEX & Experiência é o nível x 5, e a exposição não muda. */
  nex: number
  classe: ClasseCriacao
  /** Entra na trilha neste nível. */
  escolheTrilha: boolean
  habilidadeDeTrilha: boolean
  atributo: boolean
  /** Poder de classe; `versatilidade` também aceita a primeira habilidade de outra trilha. */
  poder: boolean
  versatilidade: boolean
  grau: boolean
  ritual: boolean
}

const nexDoNivel = (nivel: number): number => (nivel >= NIVEL_MAXIMO ? 99 : nivel * 5)

/** Nulo para quem não sobe por nível (sem classe, sem treinamento, patentes) ou já está no máximo. */
export function proximaSubida(ficha: FichaPersonagem): Subida | null {
  const slug = slugDaClasse(ficha.classe)
  const atual = nivelDaFicha(ficha)
  const classe = classePorSlug(slug)
  if (ficha.regraPatente || !classe || !atual || atual >= NIVEL_MAXIMO) return null

  const nex = nexDoNivel(atual + 1)
  const antes = marcosDoNex(nexDoNivel(atual))
  const depois = marcosDoNex(nex)
  const versatilidade = nex === 50
  return {
    nivel: atual + 1,
    nex,
    classe,
    escolheTrilha: NEX_DA_TRILHA.includes(nex) && !ficha.trilha?.trim(),
    habilidadeDeTrilha: NEX_DA_TRILHA.includes(nex),
    atributo: depois.aumentosAtributo > antes.aumentosAtributo,
    poder: depois.poderes > antes.poderes,
    versatilidade,
    grau: depois.aumentosGrau > antes.aumentosGrau,
    ritual: slug === 'ocultista',
  }
}

export interface EscolhasDaSubida {
  /** A trilha da ficha no acervo, ou a escolhida agora. */
  trilha: TrilhaResumo | null
  atributo: Atributo | null
  /** Perícia nova, quando o Intelecto aumenta. */
  pericia: string | null
  /** Poder de classe ou geral, ou habilidade de outra trilha (Versatilidade). */
  poder: PoderFichaItem | null
  transcender: { opcao: OpcaoDeTranscender; ritual: RitualAprendido | null; afinidade: ElementoDeComponente | null } | null
  graus: string[]
  ritual: RitualAprendido | null
}

export const SEM_ESCOLHAS: EscolhasDaSubida = { trilha: null, atributo: null, pericia: null, poder: null, transcender: null, graus: [], ritual: null }

export const podeAumentarAtributo = (ficha: FichaPersonagem, a: Atributo): boolean => valorAtributo(ficha, a) < ATRIBUTO_MAXIMO

export const habilidadesDoNivel = (trilha: TrilhaResumo | null, nex: number) => trilha?.habilidades.filter((h) => h.progressao === nex) ?? []

/** A Força do Saber (Bibliotecário, NEX 99%) também dá +1 de Intelecto. */
const daIntelecto = (habilidades: { nome: string }[]): boolean => habilidades.some((h) => normalizar(h.nome).replace(/\.$/, '') === 'a forca do saber')

/** A ficha já no nível novo, com trilha, atributo e perícia: é com ela que poderes e rituais são conferidos. */
export function fichaNoNivel(ficha: FichaPersonagem, subida: Subida, e: EscolhasDaSubida): FichaPersonagem {
  const habilidades = subida.habilidadeDeTrilha ? habilidadesDoNivel(e.trilha, subida.nex) : []
  const f: FichaPersonagem = {
    ...ficha,
    ...(ficha.regraNexExperiencia ? { nivelExperiencia: subida.nivel } : { nex: subida.nex }),
    ...(subida.escolheTrilha && e.trilha ? { trilha: e.trilha.nome } : {}),
    poderesClasse: [...ficha.poderesClasse, ...habilidades.map(({ nome, descricao }) => ({ nome, descricao }))],
  }
  if (subida.atributo && e.atributo) f[CAMPO_DO_ATRIBUTO[e.atributo]] += 1
  if (daIntelecto(habilidades)) f.intAttr += 1
  if (f.agi !== ficha.agi) f.defesa = calcularDefesa(f)
  if (e.pericia && f.intAttr > ficha.intAttr) {
    f.pericias = { ...f.pericias, [e.pericia]: { ...f.pericias[e.pericia], bonus: f.pericias[e.pericia]?.bonus ?? 0, treinada: true, grau: 1 } }
  }
  return f
}

/** Perícias que podem subir de grau neste nível e quantas o jogador escolhe. */
export function grausDaSubida(depois: FichaPersonagem, subida: Subida): { quantas: number; opcoes: string[] } {
  const limite = grauMaximo(marcosDoNex(subida.nex).aumentosGrau)
  const opcoes = PERICIAS.map((p) => p.nome).filter((nome) => {
    const grau = grauDaPericia(depois.pericias[nome])
    return grau > 0 && grau < limite
  })
  return { opcoes, quantas: Math.min(opcoes.length, Math.max(0, pontosDeGrau(subida.classe, depois.intAttr, 1))) }
}

export interface GanhoDaSubida {
  pv: number
  pe: number
  san: number
}

/** Tudo o que muda na ficha. Os máximos recebem só a diferença, para não apagar o que foi digitado à mão. */
export function patchDaSubida(ficha: FichaPersonagem, subida: Subida, e: EscolhasDaSubida): { patch: Partial<FichaPersonagem>; ganho: GanhoDaSubida } {
  let f = fichaNoNivel(ficha, subida, e)
  if (subida.grau && e.graus.length > 0) {
    f.pericias = { ...f.pericias }
    for (const nome of e.graus) {
      const grau = Math.min(3, grauDaPericia(f.pericias[nome]) + 1) as 2 | 3
      f.pericias[nome] = { ...f.pericias[nome], treinada: true, grau }
    }
  }
  if (e.poder) f.poderesClasse = [...f.poderesClasse, e.poder]
  if (e.ritual) {
    const circulo = `c${e.ritual.circulo}` as keyof RituaisData
    f.rituais = { ...f.rituais, [circulo]: [...f.rituais[circulo], { nome: e.ritual.nome, descricao: e.ritual.descricao }] }
  }
  const antes = sugerirRecursos(ficha)
  if (e.transcender) {
    // A Sanidade deste nível ainda vai entrar: sem ela o preço sairia menor numa ficha zerada.
    const sanMax = f.sanMax + (sugerirRecursos(f)?.sanMax ?? 0) - (antes?.sanMax ?? 0)
    const { sanMax: _max, sanPerdida: _perdida, ...poder } = patchDeTranscender({ ...f, sanMax }, e.transcender)
    f = { ...f, ...poder }
  }

  const depois = sugerirRecursos(f)
  const ganho = antes && depois ? { pv: depois.pvMax - antes.pvMax, pe: depois.peMax - antes.peMax, san: depois.sanMax - antes.sanMax } : { pv: 0, pe: 0, san: 0 }
  f.pvMax = Math.max(0, ficha.pvMax + ganho.pv)
  f.peMax = Math.max(0, ficha.peMax + ganho.pe)
  // Com PD a Sanidade não é usada, mas segue certa para quando a regra for desligada.
  f.sanMax = Math.max(0, ficha.sanMax + ganho.san)
  // Nulo é "cheio" e continua cheio. Quem está caído não levanta por subir de nível.
  if (ficha.pvAtual !== null && ficha.pvAtual > 0) f.pvAtual = Math.min(f.pvMax, ficha.pvAtual + ganho.pv)
  if (ficha.peAtual !== null) f.peAtual = Math.min(f.peMax, ficha.peAtual + ganho.pe)

  const mudou = (Object.keys(f) as (keyof FichaPersonagem)[]).filter((campo) => f[campo] !== ficha[campo])
  return { patch: Object.fromEntries(mudou.map((campo) => [campo, f[campo]])) as Partial<FichaPersonagem>, ganho }
}

/** Como a ficha chama o recurso que ocupa o lugar do PE. */
export const siglaDoEsforco = (ficha: FichaPersonagem): 'PD' | 'PE' => (usaDeterminacao(ficha) ? 'PD' : 'PE')

/** Poderes que esta classe pode escolher: os dela e os gerais (SaH, p. 32). Transcender tem caminho próprio. */
export const poderesDaClasse = (acervo: readonly ItemCatalogo[], classe: ClasseCriacao): ItemCatalogo[] =>
  acervo
    .filter((p) => [normalizar(classe.nome), 'geral'].includes(normalizar(p.rotulo)) && normalizar(p.nome) !== 'transcender')
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
