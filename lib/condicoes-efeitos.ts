/**
 * Efeitos numéricos das condições (Livro Base, Apêndice). Várias condições valem juntas, mas
 * efeitos iguais não se acumulam: vale só o mais severo. Condição sem número fica só no texto.
 */

export type AtributoDoTeste = 'agi' | 'for' | 'int' | 'pre' | 'vig'

export interface Teste {
  atributo: AtributoDoTeste
  /** Nome da perícia; ausente num teste de atributo puro. */
  pericia?: string
  /** Só em teste de ataque. */
  ataque?: 'corpo-a-corpo' | 'distancia'
}

export interface Penalidade {
  /** Quanto tira: dados, num teste; pontos, na Defesa. Zero = nada. */
  valor: number
  /** Condição que causa. */
  causa: string
}

export type Deslocamento = 'zero' | 'curto' | 'metade'

export interface Efeitos {
  defesa: Penalidade
  deslocamento: { tipo: Deslocamento; causa: string } | null
  dados: (teste: Teste) => Penalidade
  /** PE a mais em cada habilidade ou ritual. */
  custoPe: Penalidade
  /** Efeitos que a ficha não soma sozinha, para mostrar em texto. */
  avisos: string[]
}

type Alvo =
  | { em: 'testes' | 'pericias' | 'ataques' | 'ataques-corpo-a-corpo' }
  | { em: 'atributos'; atributos: AtributoDoTeste[] }
  | { em: 'pericia'; pericia: string }
  | { em: 'pericias-de'; atributos: AtributoDoTeste[] }

interface Regra {
  /** Outras condições que esta impõe. */
  inclui?: string[]
  defesa?: number
  deslocamento?: Deslocamento
  dados?: { menos: number; alvo: Alvo }[]
  custoPe?: number
  aviso?: string
}

const FISICOS: AtributoDoTeste[] = ['agi', 'for', 'vig']
const MENTAIS: AtributoDoTeste[] = ['int', 'pre']

const REGRAS: Record<string, Regra> = {
  abalado: { dados: [{ menos: 1, alvo: { em: 'testes' } }] },
  agarrado: { inclui: ['desprevenido', 'imovel'], dados: [{ menos: 1, alvo: { em: 'ataques' } }] },
  alquebrado: { custoPe: 1, aviso: 'Habilidades e rituais custam +1 PE' },
  apavorado: { dados: [{ menos: 2, alvo: { em: 'pericias' } }] },
  atordoado: { inclui: ['desprevenido'] },
  caido: {
    deslocamento: 'curto',
    dados: [{ menos: 2, alvo: { em: 'ataques-corpo-a-corpo' } }],
    aviso: 'Caído: Defesa −5 contra corpo a corpo e +5 contra ataques à distância',
  },
  cego: {
    inclui: ['desprevenido', 'lento'],
    dados: [{ menos: 2, alvo: { em: 'pericias-de', atributos: ['agi', 'for'] } }],
    aviso: 'Cego: não faz teste de Percepção para observar',
  },
  debilitado: { dados: [{ menos: 2, alvo: { em: 'atributos', atributos: FISICOS } }] },
  desprevenido: { defesa: 5, dados: [{ menos: 1, alvo: { em: 'pericia', pericia: 'Reflexos' } }] },
  enredado: { inclui: ['lento', 'vulneravel'], dados: [{ menos: 1, alvo: { em: 'ataques' } }] },
  esmorecido: { dados: [{ menos: 2, alvo: { em: 'atributos', atributos: MENTAIS } }] },
  exausto: { inclui: ['debilitado', 'lento', 'vulneravel'] },
  fascinado: { dados: [{ menos: 2, alvo: { em: 'pericia', pericia: 'Percepção' } }] },
  fatigado: { inclui: ['fraco', 'vulneravel'] },
  fraco: { dados: [{ menos: 1, alvo: { em: 'atributos', atributos: FISICOS } }] },
  frustrado: { dados: [{ menos: 1, alvo: { em: 'atributos', atributos: MENTAIS } }] },
  imovel: { deslocamento: 'zero' },
  inconsciente: { inclui: ['indefeso'] },
  indefeso: { inclui: ['desprevenido'], defesa: 10, aviso: 'Indefeso: falha automaticamente em testes de Reflexos' },
  lento: { deslocamento: 'metade' },
  ofuscado: {
    dados: [
      { menos: 1, alvo: { em: 'ataques' } },
      { menos: 1, alvo: { em: 'pericia', pericia: 'Percepção' } },
    ],
  },
  paralisado: { inclui: ['imovel', 'indefeso'] },
  petrificado: { inclui: ['inconsciente'], aviso: 'Petrificado: resistência a dano 10' },
  surdo: {
    dados: [{ menos: 2, alvo: { em: 'pericia', pericia: 'Iniciativa' } }],
    aviso: 'Surdo: não faz teste de Percepção para ouvir; condição ruim para rituais',
  },
  surpreendido: { inclui: ['desprevenido'] },
  vulneravel: { defesa: 2 },
}

const SEVERIDADE: Record<Deslocamento, number> = { zero: 3, curto: 2, metade: 1 }
const NENHUMA: Penalidade = { valor: 0, causa: '' }

const chave = (nome: string) => nome.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase()

/** Teste de Luta ou Pontaria é teste de ataque, venha da lista de perícias ou de uma arma. */
const ATAQUE_DA_PERICIA: Record<string, Teste['ataque']> = { Luta: 'corpo-a-corpo', Pontaria: 'distancia' }

function atinge(alvo: Alvo, teste: Teste): boolean {
  const t = { ...teste, ataque: teste.ataque ?? ATAQUE_DA_PERICIA[teste.pericia ?? ''] }
  switch (alvo.em) {
    case 'testes':
      return true
    case 'pericias':
      return t.pericia !== undefined
    case 'ataques':
      return t.ataque !== undefined
    case 'ataques-corpo-a-corpo':
      return t.ataque === 'corpo-a-corpo'
    case 'atributos':
      return alvo.atributos.includes(t.atributo)
    case 'pericia':
      return t.pericia === alvo.pericia
    case 'pericias-de':
      return t.pericia !== undefined && alvo.atributos.includes(t.atributo)
  }
}

export function calcularEfeitos(nomes: readonly string[]): Efeitos {
  // Expande as compostas, guardando o nome que o jogador vê como causa.
  const ativas = new Map<string, string>()
  const ativar = (id: string, causa: string) => {
    if (!Object.hasOwn(REGRAS, id) || ativas.has(id)) return
    ativas.set(id, causa)
    REGRAS[id].inclui?.forEach((outra) => ativar(outra, causa))
  }
  nomes.forEach((n) => ativar(chave(n), n.trim()))
  const lista = [...ativas].map(([id, causa]) => ({ regra: REGRAS[id], causa }))

  let defesa = NENHUMA
  let custoPe = NENHUMA
  let deslocamento: Efeitos['deslocamento'] = null
  for (const { regra, causa } of lista) {
    if (regra.defesa !== undefined && regra.defesa > defesa.valor) defesa = { valor: regra.defesa, causa }
    if (regra.custoPe !== undefined && regra.custoPe > custoPe.valor) custoPe = { valor: regra.custoPe, causa }
    if (regra.deslocamento && (!deslocamento || SEVERIDADE[regra.deslocamento] > SEVERIDADE[deslocamento.tipo])) {
      deslocamento = { tipo: regra.deslocamento, causa }
    }
  }

  return {
    defesa,
    deslocamento,
    custoPe,
    dados: (teste) => {
      let pior = NENHUMA
      for (const { regra, causa } of lista) {
        for (const d of regra.dados ?? []) {
          if (d.menos > pior.valor && atinge(d.alvo, teste)) pior = { valor: d.menos, causa }
        }
      }
      return pior
    },
    avisos: [...new Set(lista.flatMap(({ regra }) => regra.aviso ?? []))],
  }
}

/** As outras condições que esta impõe, em cadeia. Nomes sem acento e em minúsculas. */
export function condicoesJuntas(nome: string): string[] {
  const juntas = new Set<string>()
  const somar = (id: string) => {
    if (!Object.hasOwn(REGRAS, id)) return
    for (const outra of REGRAS[id].inclui ?? []) {
      if (juntas.has(outra)) continue
      juntas.add(outra)
      somar(outra)
    }
  }
  somar(chave(nome))
  // O −10 do indefeso já substitui o −5 do desprevenido.
  if (juntas.has('indefeso') || chave(nome) === 'indefeso') juntas.delete('desprevenido')
  return [...juntas]
}

export const SEM_EFEITOS: Efeitos = calcularEfeitos([])

/** Aplica ao texto do campo ("9m", "12 m / 8q"): só o primeiro valor em metros muda. */
export function deslocamentoComCondicao(texto: string, tipo: Deslocamento): string {
  return texto.replace(/(\d+(?:[.,]\d+)?)(?=\s*m)/i, (metros) => {
    const atual = Number(metros.replace(',', '.'))
    // "Metade" arredonda para baixo, em passos de 1,5 m.
    const novo = tipo === 'zero' ? 0 : tipo === 'curto' ? Math.min(atual, 1.5) : Math.floor(atual / 2 / 1.5) * 1.5
    return String(novo).replace('.', ',')
  })
}

/** Um teste de cada tipo que as regras distinguem, para achar o maior desconto de uma condição. */
const PROVAS: Teste[] = [
  { atributo: 'agi', pericia: 'Reflexos' },
  { atributo: 'agi', pericia: 'Iniciativa' },
  { atributo: 'agi', pericia: 'Pontaria' },
  { atributo: 'for', pericia: 'Luta' },
  { atributo: 'vig', pericia: 'Fortitude' },
  { atributo: 'int', pericia: 'Ocultismo' },
  { atributo: 'pre', pericia: 'Percepção' },
]

const ROTULO_DO_PASSO: Record<Deslocamento, string> = { zero: '0 m', curto: '1,5 m', metade: '½ desl.' }

/** Defesa, dados e deslocamento de uma condição, em poucas letras; null = não mexe naquele. */
export function colunasDaCondicao(nome: string): [string | null, string | null, string | null] {
  const e = calcularEfeitos([nome])
  const dados = Math.max(0, ...PROVAS.map((p) => e.dados(p).valor))
  return [
    e.defesa.valor ? `−${e.defesa.valor}` : null,
    dados ? `−${dados}d20` : null,
    e.deslocamento ? ROTULO_DO_PASSO[e.deslocamento.tipo] : null,
  ]
}

/** Os mesmos efeitos em etiquetas soltas; vazio = a condição não mexe em número. */
export function selosDaCondicao(nome: string): string[] {
  const [defesa, dados, passo] = colunasDaCondicao(nome)
  return [defesa && `Def ${defesa}`, dados, passo].filter((v): v is string => v !== null)
}

const PASSO_POR_EXTENSO: Record<Deslocamento, string> = { zero: 'deslocamento 0 m', curto: 'deslocamento 1,5 m', metade: 'deslocamento pela metade' }

/** Uma linha com o que está valendo agora; vazia = nada muda nos números. */
export function resumoDosEfeitos(e: Efeitos): string {
  const descontos = PROVAS.map((p) => e.dados(p).valor)
  const maior = Math.max(0, ...descontos)
  const todos = descontos.every((d) => d === maior)
  return [
    ...(e.defesa.valor ? [`Defesa −${e.defesa.valor}`] : []),
    ...(maior ? [`${todos ? 'testes' : 'alguns testes'} −${maior}d20`] : []),
    ...(e.deslocamento ? [PASSO_POR_EXTENSO[e.deslocamento.tipo]] : []),
  ].join(' · ')
}
