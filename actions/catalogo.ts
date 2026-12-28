'use server'

import { getItens, getPoderes, getRituais } from '@/lib/data'
import { descreverRitual } from '@/lib/criacao'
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
  /** Só itens: grupo, categoria (0 a IV) e espaços. */
  tipo?: string
  categoria?: string
  espacos?: number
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
      })),
    }
  } catch {
    return { ok: false, error: 'Não foi possível carregar o catálogo de poderes.' }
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
        }),
      })),
    }
  } catch {
    return { ok: false, error: 'Não foi possível carregar o catálogo de rituais.' }
  }
}

export async function catalogoItens(): Promise<ActionResult<ItemCatalogo[]>> {
  try {
    const itens = await getItens()
    return {
      ok: true,
      data: itens.map((i) => ({
        nome: i.nome,
        descricao: i.descricao ?? '',
        tipo: i.tipo,
        categoria: i.categoria,
        espacos: i.espacos,
        rotulo: `${i.tipo} · categoria ${i.categoria} · ${i.espacos} esp.`,
      })),
    }
  } catch {
    return { ok: false, error: 'Não foi possível carregar o catálogo de itens.' }
  }
}
