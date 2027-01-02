'use server'

import { getItens, getProtecoes, getPoderes, getRituais, getArmas, getModificacoes, getTrilhas } from '@/lib/data'
import { armaParaFicha } from '@/lib/ficha-rules'
import { ALCANCE, EMPUNHADURA, PROFICIENCIA, SUBTIPO, TIPO_DANO } from '@/lib/arma-rotulos'
import type { AplicaA, ArmaCatalogo, ModificacaoCatalogo, Ritual } from '@/lib/types'
import { TIPO_PROTECAO } from '@/lib/protecao'
import { ELEMENTOS_DE_COMPONENTE, lerComponente } from '@/lib/componentes'
import { descreverRitual, resumirTrilha, type TrilhaResumo } from '@/lib/criacao'
import type { ActionResult } from '@/lib/api'

export interface ItemCatalogo {
  nome: string
  descricao: string
  /** Poder: tipo (Combatente, Geral...). Ritual: círculo como texto. */
  rotulo: string
  /** Só rituais. */
  circulo?: number
  /** Só poderes paranormais. */
  elemento?: string
  requisitos?: string[]
  /** Efeito de escolher o poder pela segunda vez. */
  afinidade?: string
  /** Ritual de mais de um elemento: o jogador escolhe um ao adicionar. */
  elementos?: string[]
  /** Só rituais: o que o cartão da ficha busca no acervo. Variantes do símbolo: '' = padrão; senão o elemento. */
  acervo?: { slug: string; variantes: string[]; modificacoes: NonNullable<Ritual['modificacoes']> }
  /** Só itens: grupo, categoria (0 a IV) e espaços. */
  tipo?: string
  categoria?: string
  espacos?: number
  /** Só armas: além do item no inventário, gera um ataque em Combate. */
  arma?: ArmaCatalogo
  /** Proteção: bônus na Defesa. */
  defesa?: number
  /** Atributos exibidos em grade no cartão (armas). */
  atributos?: { rotulo: string; valor: string }[]
  /** Critérios do seletor: nome do filtro → valor deste item (lista: o item aparece em cada um). */
  filtros?: Record<string, string | string[]>
  /** Texto mostrado no lugar de `descricao`, quando esta leva marcações que vão para a ficha. */
  resumo?: string
}

/** Catálogo do site para preencher "adicionar" nas abas da ficha. Carregado sob demanda. */
export async function catalogoPoderes(): Promise<ActionResult<ItemCatalogo[]>> {
  try {
    const poderes = await getPoderes()
    return {
      ok: true,
      data: poderes.map((p) => ({
        nome: p.nome,
        descricao: p.descricao,
        rotulo: p.tipo,
        elemento: p.elemento?.nome,
        requisitos: p.requisitos ?? undefined,
        afinidade: p.afinidade ?? undefined,
      })),
    }
  } catch {
    return { ok: false, error: 'Não foi possível carregar o catálogo de poderes.' }
  }
}

export async function catalogoTrilhas(): Promise<ActionResult<TrilhaResumo[]>> {
  try {
    return { ok: true, data: (await getTrilhas()).map(resumirTrilha) }
  } catch {
    return { ok: false, error: 'Não foi possível carregar as trilhas.' }
  }
}

export async function catalogoRituais(): Promise<ActionResult<ItemCatalogo[]>> {
  try {
    const rituais = await getRituais()
    return {
      ok: true,
      data: rituais.map((r) => ({
        nome: r.nome,
        circulo: r.circulo,
        rotulo: `${r.circulo}º círculo`,
        elemento: (r.elementos ?? []).join(' / ') || undefined,
        elementos: (r.elementos?.length ?? 0) > 1 ? r.elementos : undefined,
        acervo: { slug: r.slug, variantes: (r.simbolos ?? []).map((s) => s.variante), modificacoes: r.modificacoes ?? [] },
        filtros: { Elemento: r.elementos?.length ? r.elementos : 'Sem elemento' },
        resumo: r.descricao,
        atributos: [
          ['Execução', r.execucao],
          ['Alcance', r.alcance],
          ['Alvo', r.alvo],
          ['Área', r.area],
          ['Efeito', r.efeito],
          ['Duração', r.duracao],
          ['Resistência', r.resistencia],
        ].flatMap(([rotulo, valor]) => (rotulo && valor && valor !== '-' ? [{ rotulo, valor }] : [])),
        descricao: descreverRitual({
          slug: r.slug,
          nome: r.nome,
          circulo: r.circulo,
          elementos: r.elementos ?? [],
          execucao: r.execucao ?? null,
          alcance: r.alcance ?? null,
          area: r.area ?? null,
          alvo: r.alvo ?? null,
          efeito: r.efeito ?? null,
          duracao: r.duracao ?? null,
          resistencia: r.resistencia ?? null,
          descricao: r.descricao,
          fonte: null,
          modificacoes: [],
        }),
      })),
    }
  } catch {
    return { ok: false, error: 'Não foi possível carregar o catálogo de rituais.' }
  }
}

export async function catalogoItens(): Promise<ActionResult<ItemCatalogo[]>> {
  try {
    const [itens, armas, protecoes] = await Promise.all([getItens(), getArmas(), getProtecoes()])
    const deItens: ItemCatalogo[] = itens.map((i) => ({
      nome: i.nome,
      descricao: i.descricao ?? '',
      tipo: i.tipo,
      categoria: i.categoria,
      espacos: i.espacos,
      // Item amaldiçoado de um elemento: dá o fundo do cabeçalho no catálogo.
      ...(i.elemento ? { elemento: i.elemento } : {}),
      ...(lerComponente(i.nome)?.elemento === null ? { elementos: [...ELEMENTOS_DE_COMPONENTE] } : {}),
      rotulo: `${i.tipo} · categoria ${i.categoria} · ${i.espacos} esp.`,
      filtros: { Categoria: i.categoria, Espaços: String(i.espacos), ...(i.elemento ? { Elemento: i.elemento } : {}) },
    }))
    const deArmas: ItemCatalogo[] = armas.map((a) => {
      const arma = armaParaFicha(a)
      return {
        nome: a.nome,
        descricao: a.descricao ?? '',
        tipo: 'Armas',
        categoria: a.categoria,
        espacos: a.espacos,
        rotulo: ['Arma', PROFICIENCIA[a.proficiencia] ?? a.proficiencia, `categoria ${a.categoria}`, `${a.espacos} esp.`].join(' · '),
        atributos: [
          { rotulo: 'Dano', valor: [a.danoUmaMao, a.danoDuasMaos].filter(Boolean).join(' / ') || '—' },
          { rotulo: 'Crítico', valor: arma.critico },
          { rotulo: 'Tipo de dano', valor: TIPO_DANO[a.tipoDano] ?? a.tipoDano },
          { rotulo: 'Alcance', valor: a.alcance ? (ALCANCE[a.alcance] ?? a.alcance) : 'Adjacente' },
          { rotulo: 'Combate', valor: a.subtipo ? (SUBTIPO[a.subtipo] ?? a.subtipo) : a.tipoCombate === 'corpo_a_corpo' ? 'Corpo a corpo' : 'À distância' },
          { rotulo: 'Empunhadura', valor: EMPUNHADURA[a.empunhadura] ?? a.empunhadura },
          ...(a.capacidade ? [{ rotulo: 'Capacidade', valor: String(a.capacidade) }] : []),
          ...(a.agil || a.automatica || a.acoplavel
            ? [{ rotulo: 'Propriedades', valor: [a.agil && 'Ágil', a.automatica && 'Automática', a.acoplavel && 'Acoplável'].filter(Boolean).join(', ') }]
            : []),
        ],
        arma,
        filtros: {
          Proficiência: PROFICIENCIA[a.proficiencia] ?? a.proficiencia,
          Combate: a.subtipo ? (SUBTIPO[a.subtipo] ?? a.subtipo) : a.tipoCombate === 'corpo_a_corpo' ? 'Corpo a corpo' : 'À distância',
          'Tipo de dano': TIPO_DANO[a.tipoDano] ?? a.tipoDano,
          Empunhadura: EMPUNHADURA[a.empunhadura] ?? a.empunhadura,
          Categoria: a.categoria,
        },
      }
    })
    const deProtecoes: ItemCatalogo[] = protecoes.map((p) => ({
      nome: p.nome,
      descricao: p.descricao ?? '',
      tipo: TIPO_PROTECAO,
      categoria: p.categoria,
      espacos: Number(p.espacos),
      defesa: p.defesa,
      rotulo: `Proteção · categoria ${p.categoria} · ${Number(p.espacos)} esp.`,
      atributos: [{ rotulo: 'Defesa', valor: `+${p.defesa}` }],
      filtros: { Categoria: p.categoria, Espaços: String(Number(p.espacos)) },
    }))
    return { ok: true, data: [...deItens, ...deArmas, ...deProtecoes] }
  } catch {
    return { ok: false, error: 'Não foi possível carregar o catálogo de itens.' }
  }
}

export interface CatalogoModificacoes {
  modificacoes: ModificacaoCatalogo[]
  /** Nome da arma (minúsculo) → a que grupo de modificação ela pertence. */
  armas: Record<string, AplicaA>
}

export async function catalogoModificacoes(): Promise<ActionResult<CatalogoModificacoes>> {
  try {
    const [modificacoes, armas] = await Promise.all([getModificacoes(), getArmas()])
    const grupos: Record<string, AplicaA> = {}
    for (const a of armas) {
      grupos[a.nome.toLowerCase()] = a.tipoCombate === 'corpo_a_corpo' ? 'arma_corpo_a_corpo' : a.subtipo === 'fogo' ? 'arma_fogo' : 'arma_disparo'
    }
    return { ok: true, data: { modificacoes, armas: grupos } }
  } catch {
    return { ok: false, error: 'Não foi possível carregar as modificações.' }
  }
}
