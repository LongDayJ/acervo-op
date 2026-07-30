import type { Ritual, Origem, Poder, Elemento, Classe, Trilha, Arma } from '@/lib/types'

const API = process.env.API_URL ?? 'http://localhost:3001'

async function apiFetch<T>(path: string): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${API}${path}`, { cache: 'no-store' })
  } catch (err) {
    throw new Error(`API indisponivel em ${API}${path}: ${(err as Error).message}`)
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(`API ${res.status} ${path} - ${body?.detail ?? body?.message ?? 'sem detalhes'}`)
  }

  return res.json() as Promise<T>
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

const TIPO_ORDER = ['Combatente', 'Especialista', 'Ocultista', 'Paranormal', 'Geral']

export function getTipos(poderes: Poder[]): string[] {
  const set = new Set(poderes.map((p) => p.tipo))
  return Array.from(set).sort(
    (a, b) => TIPO_ORDER.indexOf(a) - TIPO_ORDER.indexOf(b),
  )
}
