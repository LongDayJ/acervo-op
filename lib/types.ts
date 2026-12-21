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
  /** Legado: true equivale a grau 1. Mantido em sincronia com `grau`. */
  treinada: boolean
  /** 0 destreinado, 1 treinado (+5), 2 veterano (+10), 3 expert (+15). */
  grau?: 0 | 1 | 2 | 3
  /** Outros bônus, somados ao do grau. */
  bonus: number
  /** Atributo-base alterado para esta ficha; ausente = o atributo padrão da perícia. */
  atributo?: 'agi' | 'for' | 'int' | 'pre' | 'vig'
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
  /** Contagem de munição (regra opcional): ataques que a arma faz antes de recarregar. */
  capacidade?: number
  /** Munição na arma agora. Ausente significa carregada (igual à capacidade). */
  municao?: number
}

/** Arma do catálogo do site já no formato dos campos de ataque da ficha. */
export interface ArmaCatalogo {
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
  /** Total, mantido em sincronia: 10 + AGI + defesaEquip + defesaOutros. */
  defesa: number
  defesaEquip: number
  defesaOutros: number
  protecao: string | null
  proficiencias: string | null
  /** Regras opcionais em uso nesta ficha. */
  regraNexExperiencia: boolean
  regraMunicao: boolean
  /** Sanidade vira Pontos de Determinação (ocupam peMax/peAtual). */
  regraSemSanidade: boolean
  /** Evolução por patentes (também usa Pontos de Determinação). */
  regraPatente: boolean
  prestigio: number
  /** Nível de experiência (1 a 20): vale no lugar do NEX com a regra NEX & Experiência. */
  nivelExperiencia: number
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
  aparenciaTexto: string | null
  campanhaId: number | null
  fichaOrigemId: number | null
  mestrePodeEditar: boolean
  /** Ausentes quando quem le nao e o dono. */
  shareToken?: string | null
  isPublic?: boolean
  createdAt: string
  updatedAt: string
}

export type FichaListItem = Pick<FichaPersonagem, 'id' | 'nome' | 'classe' | 'nex' | 'campanhaId' | 'updatedAt'>

// ——— Campanhas ———

export type PapelCampanha = 'mestre' | 'jogador'

export interface CampanhaResumo {
  id: number
  nome: string
  descricao: string | null
  papel: PapelCampanha
  totalJogadores: number
  createdAt: string
}

export interface MembroCampanha {
  userId: number
  nome: string
  joinedAt: string
}

export interface CampanhaDetalhe {
  id: number
  nome: string
  descricao: string | null
  papel: PapelCampanha
  mestre: { id: number; nome: string }
  membros: MembroCampanha[]
  /** So o mestre recebe. null = convites desligados. */
  codigoConvite?: string | null
  createdAt: string
}

/** Item da lista de fichas de uma campanha. classe, nex e mestrePodeEditar so vem para o mestre. */
export interface FichaCampanhaItem {
  id: number
  nome: string | null
  aparenciaTexto: string | null
  donoId: number
  donoNome: string
  temAvatar: boolean
  classe?: string | null
  nex?: number | null
  mestrePodeEditar?: boolean
}

// ——— Resposta de GET /fichas/:id ———

export type FichaCompleta = FichaPersonagem & {
  visao: 'completa'
  ehDono: boolean
  podeEditar: boolean
  temAvatar: boolean
  /** Nome do jogador dono da ficha. */
  donoNome: string | null
}

/** Colega de campanha: so nome e aparencia. */
export interface FichaReduzida {
  visao: 'reduzida'
  id: number
  nome: string | null
  aparenciaTexto: string | null
  donoId: number
  ehDono: false
  podeEditar: false
  temAvatar: boolean
}

export type FichaVisao = FichaCompleta | FichaReduzida
