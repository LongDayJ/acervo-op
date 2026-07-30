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
