import type { Atributos } from '@/lib/criacao'

/** Rascunho da criação de ficha, guardado no navegador. A imagem do avatar não entra. */
export interface RascunhoCriacao {
  passo: number
  nome: string
  classeSlug: string | null
  origemSlug: string | null
  atributos: Atributos
  escolhasClasse: Record<number, string>
  extrasOrigem: string[]
  livres: string[]
  nex: number
  regraSeparada: boolean
  exposicao: number
  trilhaSlug: string | null
  poderesSel: string[]
  extrasGrau: Record<string, number>
  rituaisSel: string[]
  elementosArma: string[]
  aparencia: string
}

/** Mude ao alterar o formato: rascunhos antigos passam a ser ignorados. */
const VERSAO = 1

export const chaveDoRascunho = (usuarioId: number, campanhaId: number | null): string =>
  `rascunho-ficha:${usuarioId}:${campanhaId ?? 'avulsa'}`

const ehObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const ehTexto = (v: unknown): v is string => typeof v === 'string'
const ehTextoOuNulo = (v: unknown): v is string | null => v === null || ehTexto(v)
const ehNumero = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const ehLista = (v: unknown): v is string[] => Array.isArray(v) && v.every(ehTexto)
const ehMapa = <T>(v: unknown, item: (x: unknown) => x is T): v is Record<string, T> => ehObjeto(v) && Object.values(v).every(item)

function ehRascunho(v: unknown): v is RascunhoCriacao {
  return (
    ehObjeto(v) &&
    [v.passo, v.nex, v.exposicao].every(ehNumero) &&
    [v.nome, v.aparencia].every(ehTexto) &&
    [v.classeSlug, v.origemSlug, v.trilhaSlug].every(ehTextoOuNulo) &&
    [v.extrasOrigem, v.livres, v.poderesSel, v.rituaisSel, v.elementosArma].every(ehLista) &&
    typeof v.regraSeparada === 'boolean' &&
    ehMapa(v.atributos, ehNumero) &&
    ['agi', 'for', 'int', 'pre', 'vig'].every((k) => k in (v.atributos as Record<string, unknown>)) &&
    ehMapa(v.escolhasClasse, ehTexto) &&
    ehMapa(v.extrasGrau, ehNumero)
  )
}

// O armazenamento pode estar bloqueado ou cheio: o rascunho é só uma ajuda, nunca derruba a tela.
export function lerRascunho(chave: string): RascunhoCriacao | null {
  try {
    const salvo: unknown = JSON.parse(window.localStorage.getItem(chave) ?? 'null')
    return ehObjeto(salvo) && salvo.versao === VERSAO && ehRascunho(salvo.dados) ? salvo.dados : null
  } catch {
    return null
  }
}

export function salvarRascunho(chave: string, dados: RascunhoCriacao): void {
  try {
    window.localStorage.setItem(chave, JSON.stringify({ versao: VERSAO, dados }))
  } catch {
    // sem espaço ou sem permissão
  }
}

export function apagarRascunho(chave: string): void {
  try {
    window.localStorage.removeItem(chave)
  } catch {
    // sem permissão
  }
}
