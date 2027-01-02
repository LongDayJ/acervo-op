import { cache } from 'react'
import { cookies } from 'next/headers'
import type { Ritual, Origem, Poder, Elemento, Classe, Trilha, Arma, ItemCatalogoApi, ProtecaoCatalogo, ModificacaoCatalogo, CondicaoCatalogo, AmeacaResumo, Ameaca, Combate, FichaListItem, FichaVisao, CampanhaResumo, CampanhaDetalhe, FichaCampanhaItem } from '@/lib/types'

const API = process.env.API_URL ?? 'http://localhost:3001'

/** A API sobe depois do front (e reinicia a cada mudança): em desenvolvimento, a leitura espera por ela. */
const ESPERA_DA_API_MS = process.env.NODE_ENV === 'development' ? 20_000 : 0
const INTERVALO_MS = 500

/** Só porta fechada. Outra falha pode ter chegado à API. */
const portaFechada = (err: unknown): boolean => ((err as Error).cause as { code?: string } | undefined)?.code === 'ECONNREFUSED'

async function buscar(url: string, init: RequestInit): Promise<Response> {
  const limite = Date.now() + ESPERA_DA_API_MS
  for (;;) {
    try {
      return await fetch(url, init)
    } catch (err) {
      if (!portaFechada(err) || Date.now() >= limite) throw err
      await new Promise((r) => setTimeout(r, INTERVALO_MS))
    }
  }
}

export async function apiFetchAuth<T>(path: string, method = 'GET', body?: object): Promise<T> {
  const cookieStore = await cookies()
  const jwt = cookieStore.get('jwt')?.value

  let res: Response
  try {
    res = await buscar(`${API}${path}`, {
      method,
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch (err) {
    throw new Error(`API indisponível em ${API}${path}: ${(err as Error).message}`)
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`API ${res.status} ${path}: ${text}`)
  }

  return res.json() as Promise<T>
}

export async function getFichas(): Promise<FichaListItem[]> {
  return apiFetchAuth<FichaListItem[]>('/fichas')
}

/**
 * Lê pelo trecho do endereço: o código, ou o número dos links antigos (a página troca pelo código).
 * Nulo quando não existe ou a pessoa não tem acesso; as outras falhas seguem para a tela de erro.
 */
async function buscarDoLink<T>(base: 'fichas' | 'campanhas', trecho: string): Promise<T | null> {
  const caminho = /^\d{1,9}$/.test(trecho) ? trecho : /^[A-Za-z2-9]{12}$/.test(trecho) ? `codigo/${trecho}` : null
  if (!caminho) return null
  try {
    return await apiFetchAuth<T>(`/${base}/${caminho}`)
  } catch (err) {
    if (/^API 40[34] /.test((err as Error).message)) return null
    throw err
  }
}

/** Uma busca só por pedido: o título da aba e a página usam a mesma. */
export const getFichaDoLink = cache((trecho: string) => buscarDoLink<FichaVisao>('fichas', trecho))

export async function getCampanhas(): Promise<CampanhaResumo[]> {
  return apiFetchAuth<CampanhaResumo[]>('/campanhas')
}

export const getCampanhaDoLink = cache((trecho: string) => buscarDoLink<CampanhaDetalhe>('campanhas', trecho))

export async function getFichasDaCampanha(campanhaId: number): Promise<FichaCampanhaItem[]> {
  return apiFetchAuth<FichaCampanhaItem[]>(`/fichas/campanha/${campanhaId}`)
}

async function apiFetch<T>(path: string): Promise<T> {
  return apiFetchAuth<T>(path)
}

export async function getRituais(): Promise<Ritual[]> {
  return apiFetch<Ritual[]>('/rituais')
}

export async function getOrigens(): Promise<Origem[]> {
  return apiFetch<Origem[]>('/origens')
}

export async function getPoderes(): Promise<Poder[]> {
  return apiFetch<Poder[]>('/poderes')
}

export async function getElementos(): Promise<Elemento[]> {
  return apiFetch<Elemento[]>('/elementos')
}

export function getCirculos(rituais: Ritual[]): string[] {
  const set = new Set(rituais.map((r) => String(r.circulo)))
  return Array.from(set).sort((a, b) => Number(a) - Number(b))
}

export function getElementosRituais(rituais: Ritual[]): string[] {
  const set = new Set(rituais.flatMap((r) => r.elementos))
  return Array.from(set).sort()
}

const CLASSE_ORDER = ['combatente', 'especialista', 'ocultista', 'sobrevivente']

export async function getClasses(): Promise<Classe[]> {
  const classes = await apiFetch<Classe[]>('/classes')
  return classes.sort(
    (a, b) => CLASSE_ORDER.indexOf(a.slug) - CLASSE_ORDER.indexOf(b.slug),
  )
}

export async function getTrilhas(): Promise<Trilha[]> {
  return apiFetch<Trilha[]>('/trilhas')
}

export async function getArmas(): Promise<Arma[]> {
  return apiFetch<Arma[]>('/armas')
}

export async function getItens(): Promise<ItemCatalogoApi[]> {
  return apiFetch<ItemCatalogoApi[]>('/itens')
}

export async function getProtecoes(): Promise<ProtecaoCatalogo[]> {
  return apiFetch<ProtecaoCatalogo[]>('/protecoes')
}

export async function getModificacoes(): Promise<ModificacaoCatalogo[]> {
  return apiFetch<ModificacaoCatalogo[]>('/modificacoes')
}

export async function getCondicoes(): Promise<CondicaoCatalogo[]> {
  return apiFetch<CondicaoCatalogo[]>('/condicoes')
}

export async function getCombates(campanhaId: number): Promise<Combate[]> {
  return apiFetchAuth<Combate[]>(`/campanhas/${campanhaId}/combates`)
}

const TIPO_ORDER = ['Combatente', 'Especialista', 'Ocultista', 'Paranormal', 'Geral']

export function getTipos(poderes: Poder[]): string[] {
  const set = new Set(poderes.map((p) => p.tipo))
  return Array.from(set).sort(
    (a, b) => TIPO_ORDER.indexOf(a) - TIPO_ORDER.indexOf(b),
  )
}

export async function getAmeacas(): Promise<AmeacaResumo[]> {
  return apiFetchAuth<AmeacaResumo[]>('/ameacas')
}

export async function getAmeaca(slug: string): Promise<Ameaca> {
  return apiFetchAuth<Ameaca>(`/ameacas/${encodeURIComponent(slug)}`)
}
