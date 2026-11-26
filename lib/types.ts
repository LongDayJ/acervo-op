export interface Elemento {
  id: number
  nome: string
  cor: string
}

export interface Fonte {
  id: number
  nome: string
  abreviacao: string | null
}

export interface Modificacao {
  tipo: 'discente' | 'verdadeiro'
  custo_pe: number
  requisitos?: string[] | null
  descricao: string
}

export interface Ritual {
  id: number
  slug: string
  nome: string
  circulo: number
  elementos: string[]
  execucao?: string | null
  alcance?: string | null
  area?: string | null
  alvo?: string | null
  efeito?: string | null
  duracao?: string | null
  resistencia?: string | null
  descricao: string
  modificacoes?: Modificacao[]
  fonte: Fonte
}

export interface Origem {
  nome: string
  slug: string
  descricao: string
  periciasTreinadas: string[] | null
  nomeDoPoder: string
  poderDeOrigem: string
  fonte: Fonte
}

export type PoderTipo = 'Combatente' | 'Especialista' | 'Geral' | 'Ocultista' | 'Paranormal'

export interface Classe {
  id: number
  slug: string
  nome: string
  progressaoTipo: 'nex' | 'nivel'
}

export interface TrilhaHabilidade {
  id: number
  progressao: number
  nome: string
  descricao: string
}

export interface Trilha {
  id: number
  slug: string
  nome: string
  descricao: string
  classe: Classe
  fonte: Fonte
  habilidades: TrilhaHabilidade[]
}

export type ArmaEmpunhadura = 'leve' | 'uma_mao' | 'duas_maos' | 'versatil'
export type ArmaProficiencia = 'simples' | 'tatica' | 'pesada'
export type ArmaTipoCombate = 'corpo_a_corpo' | 'distancia'
export type ArmaSubtipo = 'arremesso' | 'disparo' | 'fogo'
export type ArmaTipoDano = 'corte' | 'impacto' | 'perfuracao' | 'balistico' | 'fogo'
export type ArmaAlcance = 'curto' | 'medio' | 'longo' | 'extremo'
export type ArmaCategoria = '0' | 'I' | 'II' | 'III' | 'IV'

export interface Arma {
  id: number
  slug: string
  nome: string
  descricao: string | null
  categoria: ArmaCategoria
  paranormal: boolean
  proficiencia: ArmaProficiencia
  tipoCombate: ArmaTipoCombate
  subtipo: ArmaSubtipo | null
  empunhadura: ArmaEmpunhadura
  danoUmaMao: string | null
  danoDuasMaos: string | null
  criticoMargem: number
  criticoMulti: number
  alcance: ArmaAlcance | null
  tipoDano: ArmaTipoDano
  agil: boolean
  automatica: boolean
  acoplavel: boolean
  espacos: number
  capacidade: number | null
  fonte: Fonte
}

export interface Poder {
  id: number
  slug: string
  nome: string
  tipo: PoderTipo
  requisitos: string[] | null
  descricao: string
  elemento: Elemento | null
  afinidade: string | null
  fonte: Fonte
}

// ——— Fichas de Personagem ———

export interface PericiaEntry {
  treinada: boolean
  bonus: number
}

export interface PoderFichaItem {
  nome: string
  descricao: string
}

export interface PoderParanormalItem {
  nome: string
  elemento: string
  descricao: string
}

export interface RitualFichaItem {
  nome: string
  descricao: string
}

export interface RituaisData {
  c1: RitualFichaItem[]
  c2: RitualFichaItem[]
  c3: RitualFichaItem[]
  c4: RitualFichaItem[]
}

export interface ArmaFichaItem {
  nome: string
  dano: string
  critico: string
  alcance: string
  tipo: string
  espacos: number
}

export interface EquipItem {
  nome: string
  descricao: string
  espacos: number
}

export interface FichaPersonagem {
  id: number
  userId: number
  nome: string | null
  classe: string | null
  trilha: string | null
  nex: number | null
  origem: string | null
  elemento: string | null
  afinidade: string | null
  agi: number
  forAttr: number
  intAttr: number
  pre: number
  vig: number
  pvMax: number
  peMax: number
  sanMax: number
  pvAtual: number | null
  peAtual: number | null
  sanAtual: number | null
  defesa: number
  fortitude: number
  reflexos: number
  vontade: number
  iniciativa: number
  deslocamento: string
  resistencias: string | null
  pericias: Record<string, PericiaEntry>
  poderesClasse: PoderFichaItem[]
  poderesParanormais: PoderParanormalItem[]
  rituais: RituaisData
  armas: ArmaFichaItem[]
  itens: EquipItem[]
  sanPerdida: number
  transtornos: string | null
  notas: string | null
  background: string | null
  shareToken: string | null
  isPublic: boolean
  createdAt: string
  updatedAt: string
}

export type FichaListItem = Pick<FichaPersonagem, 'id' | 'nome' | 'classe' | 'nex' | 'updatedAt'>
