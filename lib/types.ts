import type { ResultadoFormula, ResultadoPericia } from './dice'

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
  /** Variantes com simbolo cadastrado ('' = padrao; senao o elemento). */
  simbolos?: { variante: string }[]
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
  /** Custo em PE confirmado pelo jogador. Ausente = ainda não confirmou; zero = não custa nada. */
  custo?: number
}

export interface PoderParanormalItem {
  nome: string
  elemento: string
  descricao: string
  /** Custo em PE confirmado pelo jogador. Ausente = ainda não confirmou; zero = não custa nada. */
  custo?: number
  /** Sanidade máxima que transcender por ele custou; volta se o poder sair. */
  sanidade?: number
  /** Escolhido pela segunda vez, com afinidade: o efeito já está na descrição. */
  comAfinidade?: boolean
  /** Afinidade que despertou com ele; sai da ficha se o poder sair. */
  afinidadeDespertada?: string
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
  /** Arma do inventário usada neste ataque: traz as modificações dela. */
  itemId?: string
  /** Nome do livro (ou o dado a um ataque criado à mão): é por ele que a ficha reconhece a arma. */
  nome: string
  /** Nome dado pelo jogador, só para mostrar. */
  apelido?: string
  dano: string
  critico: string
  alcance: string
  tipo: string
  espacos: number
  /** Contagem de munição (regra opcional): ataques que a arma faz antes de recarregar. */
  capacidade?: number
  /** Munição na arma agora. Ausente significa carregada (igual à capacidade). */
  municao?: number
  /** Perícia do teste de ataque. Ausente = Luta (corpo a corpo) ou Pontaria (à distância), pelo alcance. */
  pericia?: string
  /** Bônus extra no teste de ataque. */
  bonusAtaque?: number
  /** Atributo somado ao dano. Ausente = nenhum. */
  atributoDano?: 'agi' | 'for' | 'int' | 'pre' | 'vig'
  /** Categoria do livro; conta no limite da patente. Ausente em armas antigas ou criadas à mão. */
  categoria?: CategoriaItem
}

/** Arma do catálogo do site já no formato dos campos de ataque da ficha. */
export interface ArmaCatalogo {
  nome: string
  dano: string
  critico: string
  alcance: string
  tipo: string
  espacos: number
  /** Perícia do ataque sugerida pelo livro (Luta ou Pontaria). */
  pericia?: string
  /** Atributo somado ao dano pelo livro. */
  atributoDano?: 'agi' | 'for'
  categoria: CategoriaItem
  /** Munição máxima cadastrada na arma. Ausente se não usa munição. */
  capacidade?: number
}

export type CategoriaItem = '0' | 'I' | 'II' | 'III' | 'IV'

/** Modificação ou maldição aplicada a um item; guarda o que é preciso para calcular a categoria. */
export interface ModificacaoItem {
  nome: string
  efeito: string
  maldicao: boolean
  /** Aumento de categoria da modificação (maldições seguem a regra própria). */
  incremento: number
}

export interface EquipItem {
  /** Identifica a arma para o ataque que a usa. */
  id?: string
  /** A categoria efetiva é a do item mais o que as modificações somam. */
  modificacoes?: ModificacaoItem[]
  /** Nome do livro: é por ele que a ficha reconhece o item. */
  nome: string
  /** Nome dado pelo jogador, só para mostrar. */
  apelido?: string
  descricao: string
  espacos: number
  /** Ausente em itens antigos (= 0). */
  categoria?: CategoriaItem
  /** Grupo do livro (acessórios, itens operacionais...). Vem do catálogo. */
  tipo?: string
  /** Desmarcado: proteção não soma e o ataque da arma fica escondido. Ausente = equipado. */
  equipado?: boolean
  /** Arma: balas que ficaram no pente quando o ataque saiu; voltam quando ele é recriado. */
  municao?: number
  /** Proteção: bônus na Defesa que vem do catálogo. */
  defesa?: number
  /** Pacote de munição: ataques que restam (contagem de munição). Ausente = cheio. */
  tiros?: number
  /** Pacote de munição: cenas que restam (sem a contagem). Ausente = cheio. */
  cenas?: number
}

/** Quantos itens de cada categoria o agente pode carregar. */
export interface LimiteItens {
  i: number
  ii: number
  iii: number
  iv: number
}

/** Item do catálogo (GET /itens). */
export interface ItemCatalogoApi {
  id: number
  slug: string
  nome: string
  descricao: string | null
  tipo: string
  categoria: CategoriaItem
  espacos: number
  paranormal: boolean
  /** Item amaldiçoado: Sangue, Morte, Conhecimento, Energia ou Medo. null = sem elemento ou varia. */
  elemento: string | null
  fonte: { id: number; nome: string; abreviacao: string | null } | null
}

export interface FichaPersonagem {
  id: number
  /** Vai no endereço da página, no lugar do id. */
  codigo: string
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
  /** Curar PV não encerra: só estabilizar. */
  morrendo: boolean
  /** Turnos iniciados morrendo na cena; com 3, morre. */
  turnosMorrendo: number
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
  /** No crítico, os dados originais valem o máximo. */
  regraCriticoBrutal: boolean
  /** Sanidade vira Pontos de Determinação (ocupam peMax/peAtual). */
  regraSemSanidade: boolean
  /** Evolução por patentes (também usa Pontos de Determinação). */
  regraPatente: boolean
  prestigio: number
  /** Desligada, o jogador escolhe a patente e os pontos de prestígio ficam travados. */
  patenteAutomatica: boolean
  /** Nível de experiência (1 a 20): vale no lugar do NEX com a regra NEX & Experiência. */
  nivelExperiencia: number
  /** Estágio do Sobrevivente (1 a 5). */
  estagio: number
  /** Níveis que o mestre já liberou e o jogador ainda não subiu. Só vale em campanha. */
  subidasLiberadas: number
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
  limiteItens: LimiteItens
  /** Texto livre: Baixo, Médio, Alto, Ilimitado. */
  limiteCredito: string | null
  sanPerdida: number
  /** Sanidade perdida para sempre. Já está descontada de `sanMax`. */
  sanPermanente?: number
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

export type FichaListItem = Pick<
  FichaPersonagem,
  | 'id' | 'codigo' | 'nome' | 'classe' | 'nex' | 'campanhaId' | 'updatedAt' | 'origem' | 'trilha'
  | 'pvMax' | 'pvAtual' | 'peMax' | 'peAtual' | 'sanMax' | 'sanPerdida' | 'regraSemSanidade' | 'regraPatente'
> & { temAvatar: boolean }

// ——— Campanhas ———

export type PapelCampanha = 'mestre' | 'jogador'

/** Regras opcionais que a campanha impõe a todas as suas fichas. */
export interface RegrasCampanha {
  semSanidade: boolean
  patente: boolean
  nexExperiencia: boolean
  municao: boolean
  /** Ausente em campanhas salvas antes da regra: vale desligada. */
  criticoBrutal?: boolean
}

export interface CampanhaResumo {
  id: number
  /** Vai no endereço da página, no lugar do id. */
  codigo: string
  nome: string
  descricao: string | null
  /** null = a campanha não padroniza as regras das fichas. */
  regras: RegrasCampanha | null
  papel: PapelCampanha
  totalJogadores: number
  temCapa: boolean
  createdAt: string
  updatedAt: string
}

export interface MembroCampanha {
  userId: number
  nome: string
  joinedAt: string
}

export interface CampanhaDetalhe {
  id: number
  codigo: string
  nome: string
  descricao: string | null
  papel: PapelCampanha
  mestre: { id: number; nome: string }
  membros: MembroCampanha[]
  regras: RegrasCampanha | null
  temCapa: boolean
  /** So o mestre recebe. null = convites desligados. */
  codigoConvite?: string | null
  createdAt: string
}

/** Item da lista de fichas de uma campanha. classe, nex e mestrePodeEditar so vem para o mestre. */
export interface FichaCampanhaItem {
  id: number
  codigo: string
  nome: string | null
  aparenciaTexto: string | null
  donoId: number
  donoNome: string
  temAvatar: boolean
  classe?: string | null
  nex?: number | null
  mestrePodeEditar?: boolean
}

/** Rolagem feita na ficha, guardada para o mestre. */
export interface RolagemDaCampanha {
  id: number
  fichaId: number
  fichaNome: string | null
  /** Feita pelo mestre na ficha de um jogador. */
  peloMestre: boolean
  resultado: ResultadoPericia | ResultadoFormula
  createdAt: string
}

// ——— Resposta de GET /fichas/:id ———

export type FichaCompleta = FichaPersonagem & {
  visao: 'completa'
  ehDono: boolean
  podeEditar: boolean
  temAvatar: boolean
  /** Sobe de nível sem esperar liberação: fora de campanha, ou quem abriu é o mestre dela. */
  subidaLivre: boolean
  /** Nome do jogador dono da ficha. */
  donoNome: string | null
}

/** Colega de campanha: so nome e aparencia. */
export interface FichaReduzida {
  visao: 'reduzida'
  id: number
  codigo: string
  nome: string | null
  aparenciaTexto: string | null
  donoId: number
  ehDono: false
  podeEditar: false
  temAvatar: boolean
}

export type FichaVisao = FichaCompleta | FichaReduzida


// ——— Combates ———

export interface ParticipanteCombate {
  id: string
  nome: string
  tipo: 'agente' | 'inimigo'
  fichaId?: number
  /** Ameaça do acervo de onde o inimigo veio. */
  ameacaSlug?: string
  /** Inimigo que os jogadores ainda não veem. */
  oculto?: boolean
  iniciativa: number
  /** Agente que ainda não rolou: o 0 da iniciativa não é resultado. */
  semIniciativa?: boolean
  /** Atrasou a vez ou tem ação preparada. O texto dos inimigos só vai para o mestre. */
  espera?: { tipo: 'atrasar' | 'preparar'; texto?: string }
  /** Não age na 1ª rodada e fica desprevenido nela; depois, não vale mais. */
  surpreendido?: boolean
  pvAtual: number
  pvMax: number
  /** Só agentes: vêm da ficha. */
  morrendo?: boolean
  turnosMorrendo?: number
  defesa?: number
  /** Marcadas pelo mestre. */
  condicoes: string[]
  /** Rodadas que faltam para cada condição do mestre com prazo; ela sai sozinha. Jogador não recebe a dos inimigos. */
  duracoes?: Record<string, number>
  /** Marcadas pelo jogador na ficha; só mudam pela rota própria. */
  condicoesJogador?: string[]
  notas?: string
  /** Última rolagem de iniciativa (feita pelo servidor); alimenta o histórico da ficha. */
  rolagemIniciativa?: RolagemIniciativa & { em: string }
  /** Jogador não recebe PV, defesa nem notas dos inimigos. */
  pvOculto?: boolean
}

export interface RolagemIniciativa {
  dados: number[]
  modo: 'maior' | 'menor'
  escolhido: number
  bonus: number
  total: number
}

export interface Combate {
  id: number
  campanhaId: number
  nome: string
  rodada: number
  /** Índice do participante que está agindo, na ordem de iniciativa. −1 para o jogador quando é um inimigo oculto. */
  turnoAtual: number
  ativo: boolean
  /** false = em preparação: ninguém age ainda. */
  iniciado: boolean
  participantes: ParticipanteCombate[]
  createdAt: string
  updatedAt: string
}

// ——— Condições (catálogo) e resumo do grupo ———

export interface CondicaoCatalogo {
  id: number
  slug: string
  nome: string
  descricao: string
  tipo: string | null
  fonte: { id: number; nome: string; abreviacao: string | null } | null
}

/** Estado de um agente da campanha (só o mestre recebe). pvAtual null = vida cheia. */
export interface ResumoFicha {
  id: number
  codigo: string
  nome: string | null
  classe: string | null
  nex: number | null
  donoNome: string
  temAvatar: boolean
  pvAtual: number | null
  pvMax: number
  peAtual: number | null
  peMax: number
  sanAtual: number
  sanMax: number
  /** Sanidade vira Pontos de Determinação (ficam em peAtual/peMax). */
  regraSemSanidade: boolean
  /** A regra de patentes também usa PD. */
  regraPatente: boolean
  defesa: number
  morrendo: boolean
  turnosMorrendo: number
  subidasLiberadas: number
}

// ——— Proteções e modificações (catálogo) ———

export interface ProtecaoCatalogo {
  id: number
  slug: string
  nome: string
  descricao: string | null
  defesa: number
  categoria: CategoriaItem
  espacos: number
  /** leve | pesada (escudo conta como pesada). */
  proficiencia: string
  paranormal: boolean
  fonte: { id: number; nome: string; abreviacao: string | null } | null
}

export type AplicaA =
  | 'arma_corpo_a_corpo'
  | 'arma_disparo'
  | 'arma_fogo'
  | 'municao'
  | 'protecao_leve'
  | 'protecao_pesada'
  | 'acessorio'
  | 'camera_aura'

export interface ModificacaoCatalogo {
  id: number
  slug: string
  nome: string
  descricao: string
  efeito: string | null
  aplicaA: AplicaA[]
  incrementoCategoria: number
  paranormal: boolean
  /** Maldição: melhoria de um elemento (a primeira aumenta a categoria em II, as seguintes em I). */
  maldicao: boolean
  elemento: string | null
  fonte: { id: number; nome: string; abreviacao: string | null } | null
}

// ——— Ameaças (catálogo) ———

export interface AtaqueAmeaca {
  nome: string
  tipo: string
  detalhe: string | null
  teste: string
  dano: string
  critico: string | null
}

export interface AcaoAmeaca {
  custo: string
  nome: string
  ataques: AtaqueAmeaca[]
  texto: string
}

/** Item da listagem (GET /ameacas): sem habilidades, ações e descrição. */
export interface AmeacaResumo {
  id: number
  slug: string
  nome: string
  categoria: 'Paranormal' | 'Realidade'
  elemento: string | null
  vd: number | null
  tamanho: string | null
  tipoSer: string | null
  descritores: string[]
  /** Há arte da ameaça (GET /api/ameacas/:slug/imagem). */
  temImagem: boolean
  defesa: number | null
  pv: number | null
  pvMachucado: number | null
  deslocamento: string | null
  fonte: Fonte | null
}

/** Ficha completa (GET /ameacas/:slug). Testes vêm como "3d20+10": 3 dados d20, fica o maior, soma o bônus. */
export interface Ameaca extends AmeacaResumo {
  descricao: string | null
  sentidos: { percepcao: string | null; iniciativa: string | null; extra: string | null }
  salvaguardas: { fortitude: string | null; reflexos: string | null; vontade: string | null }
  atributos: { agi: number | null; for: number | null; int: number | null; pre: number | null; vig: number | null } | null
  pericias: { nome: string; valor: string }[]
  resistencias: string | null
  vulnerabilidades: string | null
  imunidades: string | null
  habilidades: { nome: string; texto: string }[]
  acoes: AcaoAmeaca[]
  pagina: number | null
}
