/** Regras de consulta do Escudo do Mestre, resumidas. Fontes: livro básico e Sobrevivendo ao Horror. */

export interface TabelaDeRegra {
  id: string
  titulo: string
  /** Só quando não é do livro básico. */
  fonte?: string
  colunas: readonly string[]
  linhas: ReadonlyArray<readonly string[]>
  notas?: readonly string[]
}

const SAH = 'Sobrevivendo ao Horror'

/** As que são tabela simples. Ações, ataque e objetos têm formato próprio, abaixo. */
export const TABELAS: readonly TabelaDeRegra[] = [
  {
    id: 'dificuldades',
    titulo: 'Dificuldades',
    colunas: ['Tarefa', 'DT', 'Exemplo'],
    linhas: [
      ['Fácil', '5', 'Ouvir uma conversa atrás da porta (Percepção)'],
      ['Média', '10', 'Subir um barranco (Atletismo)'],
      ['Difícil', '15', 'Acampar no campo (Sobrevivência)'],
      ['Muito difícil', '20', 'Estancar um sangramento fatal (Medicina)'],
      ['Formidável', '25', 'Invadir um servidor do governo (Tecnologia)'],
      ['Heroica', '30', 'Decifrar um pergaminho com ritual ancestral (Ocultismo)'],
      ['Quase impossível', '35', 'Convencer quem não gosta de você a lutar por você (Diplomacia)'],
    ],
    notas: ['Tarefa fácil costuma passar sem teste.'],
  },
  {
    id: 'ferimentos',
    titulo: 'Morrendo, enlouquecendo e dano massivo',
    colunas: ['Estado', 'Quando', 'O que acontece'],
    linhas: [
      ['Machucado', 'Metade dos PV ou menos', 'Sem penalidade; serve de requisito para habilidades.'],
      ['Morrendo', '0 PV', 'Inconsciente e morrendo. Morre ao iniciar 3 turnos assim na mesma cena, seguidos ou não. Encerra com Medicina DT 20. Curar 1 PV acorda, mas não encerra o morrendo.'],
      ['Dano massivo', 'Metade dos PV totais ou mais de uma vez, sem chegar a 0', 'Fortitude DT 15, +2 a cada 10 de dano. Falhou: 0 PV.'],
      ['Dano não letal', 'Desarmado e certas armas', 'Conta para ficar inconsciente, não para morrendo. É curado primeiro. Trocar letal por não letal: −5 no ataque.'],
      ['Perturbado', 'Menos da metade da SAN', 'Na primeira vez na cena, um efeito de insanidade, só de interpretação.'],
      ['Enlouquecendo', '0 de SAN', 'Fica insano ao iniciar 3 turnos assim na mesma cena, seguidos ou não. Encerra com Diplomacia DT 20 ou curando 1 de SAN.'],
    ],
  },
  {
    id: 'estendidos',
    titulo: 'Testes estendidos',
    colunas: ['Complexidade', 'Sucessos', 'Exemplo'],
    linhas: [
      ['Baixa', '3', 'Escalar um morro (Atletismo)'],
      ['Média', '5', 'Fazer uma cirurgia (Medicina)'],
      ['Alta', '7', 'Difamar um político (Enganação)'],
    ],
    notas: [
      'Três falhas antes de completar os sucessos: falha total.',
      'Em grupo, cada um testa uma vez por rodada, e sucessos e falhas se somam.',
      'Aberto: os jogadores escolhem as perícias, sem repetir. Para dificultar, a DT sobe 2 a cada teste.',
    ],
  },
  {
    id: 'medo',
    titulo: 'Efeitos de medo',
    fonte: SAH,
    colunas: ['2d10', 'Efeito', 'O que acontece'],
    linhas: [
      ['2', 'Encorajamento', 'Recupera 1 de SAN a cada 5% de NEX e ganha +1d20 em um teste até o fim da cena.'],
      ['3', 'Surto de adrenalina', '+5 em ataque e dano até o fim da cena. Fazer algo que não seja agredir exige Vontade DT 20, ou perde a ação.'],
      ['4', 'Hesitação', 'Atordoado por 1 rodada.'],
      ['5', 'Fraqueza', 'Fraco.'],
      ['6', 'Lapso', 'Memórias de mais de uma hora ficam confusas. Frustrado.'],
      ['7', 'Ansiedade', 'Falha no próximo teste. Uma ação padrão gasta com algo inútil livra disso.'],
      ['8', 'Desorientação', 'Desprevenido.'],
      ['9', 'Desespero', 'Falha em todo teste de Vontade.'],
      ['10', 'Histeria', '1d4 rodadas rindo ou chorando, com −1d20 em todos os testes.'],
      ['11', 'Abalo', 'Abalado.'],
      ['12', 'Alucinação', 'Vê e ouve o que não existe. Em todo teste, se o maior d20 for ímpar, falha.'],
      ['13', 'Susto', 'Apavorado.'],
      ['14', 'Confusão', 'Confuso.'],
      ['15', 'Paralisia', 'Paralisado por 1d4 rodadas, depois abalado.'],
      ['16', 'Pavor', 'Gasta todas as ações fugindo; concentração tem 50% de falha. Sem saída, fica encolhido sem agir. Fugindo, volta a agir abalado.'],
      ['17', 'Desmaio', 'Inconsciente.'],
      ['18', 'Trauma', 'Paralisado como no 15. Role 1d6: de 1 a 5, perde 1 ponto de um atributo para sempre.'],
      ['19', 'Loucura', 'Enlouquecendo.'],
      ['20+', 'Choque sistêmico', '0 PV e morrendo.'],
    ],
    notas: [
      'Role ao chegar a 0 de SAN por dano mental e a cada dano mental sofrido com 0 de SAN.',
      'Some +1 por efeito de medo já sofrido na cena. Repetiu um efeito que já tem: fica com o próximo da tabela.',
      'Dura até recuperar 1 de SAN, salvo quando o efeito diz outra coisa.',
    ],
  },
]

export type GrupoDeAcao = 'padrao' | 'manobra' | 'movimento' | 'completa' | 'reacao' | 'livre'

export interface Acao {
  nome: string
  /** Rótulo do quadro, quando o nome não cabe. */
  curto?: string
  grupo: GrupoDeAcao
  texto: string
}

export const GRUPOS_DE_ACAO: Record<GrupoDeAcao, { titulo: string; nota?: string }> = {
  padrao: { titulo: 'Padrão' },
  manobra: { titulo: 'Manobra (padrão)', nota: 'Manobra: teste de ataque corpo a corpo oposto, sempre com Luta para quem resiste. Empate, rola de novo.' },
  movimento: { titulo: 'Movimento' },
  completa: { titulo: 'Completa' },
  reacao: { titulo: 'Reação, uma por rodada', nota: 'Bloqueio, esquiva e contra-ataque: só um deles por rodada. Bloqueio e esquiva se anunciam antes da rolagem.' },
  livre: { titulo: 'Livre' },
}

export const ACOES_POR_TURNO = 'Por turno: uma padrão e uma de movimento, ou duas de movimento, ou uma completa. Livres e reações à parte.'

export const ACOES: readonly Acao[] = [
  { nome: 'Agredir', grupo: 'padrao', texto: 'Um ataque. À distância, até o dobro do alcance com −5; contra alvo em corpo a corpo, −1d20.' },
  { nome: 'Agarrar', grupo: 'manobra', texto: 'Desarmado. O alvo fica desprevenido e imóvel, com −1d20 para atacar e só armas leves. Solta-se com ação padrão e novo teste.' },
  { nome: 'Derrubar', grupo: 'manobra', texto: 'Deixa o alvo caído. Vencendo por 5 ou mais, também empurra 1 quadrado.' },
  { nome: 'Desarmar', grupo: 'manobra', texto: 'Derruba um item da mão do alvo. Vencendo por 5 ou mais, o item vai 1 quadrado para longe.' },
  { nome: 'Empurrar', grupo: 'manobra', texto: '1,5 m, mais 1,5 m a cada 5 de diferença. Com ação de movimento, avança junto.' },
  { nome: 'Quebrar', grupo: 'manobra', texto: 'Atinge um item que o alvo segura.' },
  { nome: 'Atropelar', grupo: 'manobra', texto: 'Passa pelo espaço do alvo. Se ele resistir, manobra oposta; vencendo, ele cai. Livre durante investida.' },
  { nome: 'Conjurar ritual', grupo: 'padrao', texto: 'Na maioria dos rituais. Execução longa gasta uma ação completa por rodada.' },
  { nome: 'Fintar', grupo: 'padrao', texto: 'Enganação contra Reflexos, alcance curto. O alvo fica desprevenido contra seu próximo ataque, até o fim do seu próximo turno.' },
  { nome: 'Preparar', grupo: 'padrao', texto: 'Diga a ação e o gatilho. Acontece como reação, e sua iniciativa passa para logo acima de onde agiu.' },
  { nome: 'Movimentar-se', grupo: 'movimento', texto: 'Percorre o deslocamento (em geral 9 m). Terreno difícil e diagonal custam o dobro.' },
  { nome: 'Levantar-se', grupo: 'movimento', texto: 'Sai do chão, da cama ou da cadeira.' },
  { nome: 'Sacar ou guardar', grupo: 'movimento', texto: 'Um item.' },
  { nome: 'Manipular item', grupo: 'movimento', texto: 'Pegar da mochila, abrir porta, jogar algo para alguém.' },
  { nome: 'Mirar', grupo: 'movimento', texto: 'Treinado em Pontaria. Anula o −1d20 por alvo em corpo a corpo até o fim do próximo turno.' },
  { nome: 'Investida', grupo: 'completa', texto: 'Até o dobro do deslocamento em linha reta e um ataque corpo a corpo com +1d20. −5 na Defesa até o próximo turno.' },
  { nome: 'Golpe de misericórdia', grupo: 'completa', texto: 'Crítico automático em adjacente indefeso. Chance de morte: 25% se importante, 75% se secundário.' },
  { nome: 'Corrida', grupo: 'completa', texto: 'Vai além do deslocamento, com Atletismo.' },
  { nome: 'Falar, largar item, jogar-se no chão', curto: 'Falar ou largar', grupo: 'livre', texto: 'Só no próprio turno. O mestre pode limitar.' },
  { nome: 'Atrasar', grupo: 'livre', texto: 'Age mais tarde e fica com a nova iniciativa pelo resto do combate.' },
  { nome: 'Bloqueio', grupo: 'reacao', texto: 'Treinado em Fortitude, contra corpo a corpo: RD igual ao bônus de Fortitude.' },
  { nome: 'Esquiva', grupo: 'reacao', texto: 'Treinado em Reflexos: soma o bônus de Reflexos na Defesa contra aquele ataque.' },
  { nome: 'Contra-ataque', grupo: 'reacao', texto: 'Treinado em Luta, quando erram um corpo a corpo em você: ataca de volta.' },
]

interface Situacao {
  nome: string
  /** O número sai em destaque; o texto diz a que ele se aplica. */
  efeitos: ReadonlyArray<{ numero?: string; texto?: string }>
  /** Condições que trazem o mesmo efeito. */
  tambem?: string
}

export interface BlocoDeSituacoes {
  titulo: string
  sobre: string
  situacoes: readonly Situacao[]
  nota?: string
}

/** Tabela de situações especiais somada ao que as condições dizem (Livro Base, Apêndice). */
export const SITUACOES_NO_ATAQUE: readonly BlocoDeSituacoes[] = [
  {
    titulo: 'Quem ataca está',
    sobre: 'No teste de ataque',
    situacoes: [
      { nome: 'Caído', efeitos: [{ numero: '−2d20', texto: 'corpo a corpo' }] },
      { nome: 'Agarrado', efeitos: [{ numero: '−1d20', texto: 'só com arma leve' }] },
      { nome: 'Enredado', efeitos: [{ numero: '−1d20' }] },
      { nome: 'Ofuscado', efeitos: [{ numero: '−1d20' }] },
      { nome: 'Cego', efeitos: [{ numero: '−2d20' }, { numero: '50%', texto: 'de falha' }] },
      { nome: 'Posição elevada', efeitos: [{ numero: '+1d20' }] },
      { nome: 'Flanqueando', efeitos: [{ numero: '+1d20', texto: 'só corpo a corpo' }] },
      { nome: 'Invisível', efeitos: [{ numero: '+2d20', texto: 'menos contra alvo cego' }] },
    ],
    nota: 'Abalado, apavorado, fraco, debilitado, fatigado e exausto também tiram dados do teste.',
  },
  {
    titulo: 'O alvo está',
    sobre: 'Na Defesa dele',
    situacoes: [
      { nome: 'Caído', efeitos: [{ numero: '−5', texto: 'corpo a corpo' }, { numero: '+5', texto: 'à distância' }] },
      { nome: 'Vulnerável', efeitos: [{ numero: '−2' }], tambem: 'enredado, fatigado, exausto' },
      { nome: 'Desprevenido', efeitos: [{ numero: '−5' }], tambem: 'cego, agarrado, atordoado, surpreendido' },
      { nome: 'Indefeso', efeitos: [{ numero: '−10' }], tambem: 'paralisado, inconsciente, petrificado' },
    ],
    nota: 'Não somam entre si: vale a pior.',
  },
  {
    titulo: 'O alvo tem',
    sobre: 'Proteção',
    situacoes: [
      { nome: 'Camuflagem leve', efeitos: [{ numero: '20%', texto: 'de falha: 1 ou 2 no d10' }] },
      { nome: 'Camuflagem total', efeitos: [{ numero: '50%', texto: 'de falha: 1 a 5 no d10' }] },
      { nome: 'Cobertura leve', efeitos: [{ numero: '+5', texto: 'na Defesa' }] },
      { nome: 'Cobertura total', efeitos: [{ texto: 'Não pode ser atacado' }] },
    ],
  },
]

export interface Objeto {
  nome: string
  defesa: number
  rd: number
  pv: number
}

export const OBJETOS: readonly Objeto[] = [
  { nome: 'Folha de papel', defesa: 15, rd: 0, pv: 1 },
  { nome: 'Corda', defesa: 15, rd: 0, pv: 2 },
  { nome: 'Algemas', defesa: 15, rd: 10, pv: 2 },
  { nome: 'Cadeira', defesa: 12, rd: 5, pv: 5 },
  { nome: 'Caixote', defesa: 10, rd: 5, pv: 10 },
  { nome: 'Porta de madeira', defesa: 8, rd: 5, pv: 20 },
  { nome: 'Porta de metal', defesa: 8, rd: 8, pv: 50 },
  { nome: 'Portão de grades', defesa: 8, rd: 10, pv: 50 },
  { nome: 'Carro', defesa: 5, rd: 10, pv: 100 },
  { nome: 'Ônibus', defesa: 5, rd: 20, pv: 300 },
  { nome: 'Cabana de madeira', defesa: 0, rd: 5, pv: 900 },
]

/** PV por tamanho e material; o livro não dá Defesa às armas. */
export const ARMAS = [
  { nome: 'Leve', madeira: 2, metal: 5 },
  { nome: 'Uma mão', madeira: 5, metal: 10 },
  { nome: 'Duas mãos', madeira: 10, metal: 20 },
] as const

export const RD_DA_ARMA = { madeira: 5, metal: 10 } as const

/** Todas em formato de tabela, para a busca do site. */
export const REGRAS_RAPIDAS: readonly TabelaDeRegra[] = [
  ...TABELAS,
  {
    id: 'acoes',
    titulo: 'Ações do turno',
    colunas: ['Ação', 'Tipo', 'O que faz'],
    linhas: ACOES.map((a) => [a.nome, GRUPOS_DE_ACAO[a.grupo].titulo, a.texto]),
    notas: [ACOES_POR_TURNO, ...Object.values(GRUPOS_DE_ACAO).flatMap((g) => g.nota ?? [])],
  },
  {
    id: 'situacoes',
    titulo: 'Situações no ataque',
    colunas: ['Situação', 'Quem', 'Efeito'],
    linhas: SITUACOES_NO_ATAQUE.flatMap((b) =>
      b.situacoes.map((s) => [
        s.nome,
        b.titulo,
        s.efeitos.map((e) => [e.numero, e.texto].filter(Boolean).join(' ')).join('; ') + (s.tambem ? ` (também ${s.tambem})` : ''),
      ]),
    ),
    notas: SITUACOES_NO_ATAQUE.flatMap((b) => b.nota ?? []),
  },
  {
    id: 'objetos',
    titulo: 'Quebrar objetos',
    colunas: ['Objeto', 'Defesa', 'RD', 'PV'],
    linhas: [
      ...OBJETOS.map((o) => [o.nome, String(o.defesa), String(o.rd), String(o.pv)]),
      ...ARMAS.flatMap((a) => [
        [`Arma ${a.nome.toLowerCase()}, de madeira`, '—', String(RD_DA_ARMA.madeira), String(a.madeira)],
        [`Arma ${a.nome.toLowerCase()}, de metal`, '—', String(RD_DA_ARMA.metal), String(a.metal)],
      ]),
    ],
    notas: ['Em movimento: +5 na Defesa. Item na mão de alguém: use a manobra quebrar.'],
  },
]
