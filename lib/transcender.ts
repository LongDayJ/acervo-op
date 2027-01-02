/**
 * Transcender (Livro Básico, p. 114): ganhar um poder paranormal no lugar da Sanidade daquele aumento
 * de NEX. Aqui ficam as regras; a tela só mostra.
 */

import type { ItemCatalogo } from '@/actions/catalogo'
import { ELEMENTOS_DE_COMPONENTE, type ElementoDeComponente } from './componentes'
import { lerRitual } from './ritual-da-ficha'
import { sanidadePorNivel, usaDeterminacao } from './ficha-rules'
import type { FichaPersonagem, PoderParanormalItem, RituaisData } from './types'

const NEX_DA_AFINIDADE = 50
const APRENDER_RITUAL = 'Aprender Ritual'
const LACUNA = '<Elemento>'

const igual = (a: string, b: string): boolean => a.trim().localeCompare(b.trim(), 'pt-BR', { sensitivity: 'base' }) === 0

/** O ritual aprendido entra no nome: o poder pode ser escolhido várias vezes. */
const ehAprenderRitual = (nome: string): boolean => igual(nome.slice(0, APRENDER_RITUAL.length), APRENDER_RITUAL)

/**
 * Sanidade que o personagem deixa de receber. Zero sem Sanidade (SaH, p. 105: o que a regra não cita é
 * ignorado) e com NEX & Experiência (SaH, p. 98: Transcender deixa de afetar a Sanidade).
 */
export function custoDeTranscender(
  ficha: Pick<FichaPersonagem, 'classe' | 'regraSemSanidade' | 'regraPatente' | 'regraNexExperiencia' | 'sanMax'>,
): number {
  if (usaDeterminacao(ficha) || ficha.regraNexExperiencia) return 0
  return Math.min(sanidadePorNivel(ficha.classe), ficha.sanMax)
}

/** De NEX 50% em diante, a primeira vez que transcende dá a afinidade. */
export const ganhaAfinidade = (ficha: Pick<FichaPersonagem, 'nex' | 'afinidade'>): boolean =>
  !ficha.afinidade && (ficha.nex ?? 0) >= NEX_DA_AFINIDADE

/** Círculo mais alto que Aprender Ritual alcança. */
export function circuloDeAprender(nex: number | null): 1 | 2 | 3 {
  if ((nex ?? 0) >= 75) return 3
  return (nex ?? 0) >= 45 ? 2 : 1
}

export interface OpcaoDeTranscender {
  nome: string
  /** Nulo só em Aprender Ritual: vem do ritual escolhido. */
  elemento: string | null
  descricao: string
  requisitos: string[]
  afinidade: string | null
  /** Já tem o poder e pode pegá-lo de novo, pelo efeito de afinidade. */
  segunda: boolean
  /** Por que não pode escolher agora. */
  bloqueio: string | null
  pedeRitual: boolean
}

type Conferida = Pick<FichaPersonagem, 'poderesParanormais' | 'rituais' | 'afinidade' | 'intAttr'>

/** "Morte 2" pede dois outros poderes de Morte; "conjurar ritual de Sangue", um ritual dele na ficha. Outro texto fica com a mesa. */
function atende(ficha: Conferida, requisito: string): boolean {
  const poderes = /^(\S+) (\d+)$/.exec(requisito.trim())
  if (poderes) return ficha.poderesParanormais.filter((p) => igual(p.elemento, poderes[1])).length >= Number(poderes[2])
  const ritual = /^conjurar ritual de (\S+)$/i.exec(requisito.trim())
  if (!ritual) return true
  return Object.values(ficha.rituais as RituaisData)
    .flat()
    .some((r) => lerRitual(r.descricao ?? '').elementos.some((e) => igual(e, ritual[1])))
}

function conferir(ficha: Conferida, poder: Omit<OpcaoDeTranscender, 'segunda' | 'bloqueio'>): OpcaoDeTranscender {
  const livre = { ...poder, segunda: false, bloqueio: null }
  if (poder.pedeRitual) {
    // Livro: por este poder só se aprende um número de rituais igual ao Intelecto.
    const limite = Math.max(0, ficha.intAttr)
    const aprendidos = ficha.poderesParanormais.filter((p) => ehAprenderRitual(p.nome)).length
    return aprendidos < limite ? livre : { ...livre, bloqueio: `Limite de rituais aprendidos: ${limite} (Intelecto)` }
  }
  const naFicha = ficha.poderesParanormais.find((p) => igual(p.nome, poder.nome))
  if (naFicha) {
    if (naFicha.comAfinidade) return { ...livre, bloqueio: 'Já está na ficha, com afinidade' }
    if (!poder.afinidade) return { ...livre, bloqueio: 'Já está na ficha' }
    if (igual(ficha.afinidade ?? '', poder.elemento ?? '')) return { ...livre, segunda: true }
    return { ...livre, bloqueio: `Já está na ficha. De novo, só com afinidade com ${poder.elemento}` }
  }
  const faltam = poder.requisitos.filter((r) => !atende(ficha, r))
  return faltam.length > 0 ? { ...livre, bloqueio: `Falta o pré-requisito: ${faltam.join(', ')}` } : livre
}

/** Poderes paranormais do acervo, com o que dá para escolher primeiro. "Resistir a <Elemento>" vira um por elemento. */
export function opcoesDeTranscender(ficha: Conferida, acervo: readonly ItemCatalogo[]): OpcaoDeTranscender[] {
  return acervo
    .filter((i) => i.rotulo === 'Paranormal')
    .flatMap((i) => {
      const base = {
        nome: i.nome,
        elemento: i.elemento ?? null,
        descricao: i.descricao,
        requisitos: i.requisitos ?? [],
        afinidade: i.afinidade ?? null,
        pedeRitual: ehAprenderRitual(i.nome),
      }
      if (base.pedeRitual) return [{ ...base, elemento: null }]
      if (!i.nome.includes(LACUNA)) return [base]
      return ELEMENTOS_DE_COMPONENTE.map((e) => ({
        ...base,
        nome: i.nome.replace(LACUNA, e),
        elemento: e,
        descricao: i.descricao
          .replace(/^Escolha entre[^.]*\.\s*/, '')
          .replace('esse elemento', e)
          .replace('do elemento escolhido', `de ${e}`),
      }))
    })
    .map((p) => conferir(ficha, p))
    .sort((a, b) => Number(!!a.bloqueio) - Number(!!b.bloqueio) || a.nome.localeCompare(b.nome, 'pt-BR'))
}

export interface RitualAprendido {
  nome: string
  circulo: number
  elemento: string
  descricao: string
}

interface Escolha {
  opcao: OpcaoDeTranscender
  /** Obrigatório quando `opcao.pedeRitual`. */
  ritual: RitualAprendido | null
  /** Elemento da afinidade, quando `ganhaAfinidade`. */
  afinidade: ElementoDeComponente | null
}

const comMaiuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1)

/** O que muda na ficha ao transcender. */
export function patchDeTranscender(ficha: FichaPersonagem, { opcao, ritual, afinidade }: Escolha): Partial<FichaPersonagem> {
  const custo = custoDeTranscender(ficha)
  const pago = custo > 0 ? { sanidade: custo } : {}
  const desperta = afinidade && ganhaAfinidade(ficha) ? afinidade : null
  const despertada = desperta ? { afinidadeDespertada: desperta } : {}

  const poderesParanormais: PoderParanormalItem[] = opcao.segunda
    ? ficha.poderesParanormais.map((p) =>
        igual(p.nome, opcao.nome)
          ? {
              ...p,
              descricao: `${p.descricao}\n\nAfinidade: ${comMaiuscula(opcao.afinidade ?? '')}`,
              comAfinidade: true,
              ...(custo > 0 ? { sanidade: (p.sanidade ?? 0) + custo } : {}),
              ...despertada,
            }
          : p,
      )
    : [
        ...ficha.poderesParanormais,
        {
          nome: ritual ? `${APRENDER_RITUAL}: ${ritual.nome}` : opcao.nome,
          elemento: ritual?.elemento ?? opcao.elemento ?? '',
          descricao: opcao.descricao,
          ...pago,
          ...despertada,
        },
      ]

  const circulo = `c${ritual?.circulo}` as keyof RituaisData
  const sanMax = ficha.sanMax - custo
  return {
    poderesParanormais,
    ...(custo > 0 ? { sanMax, sanPerdida: Math.min(ficha.sanPerdida, sanMax) } : {}),
    ...(desperta ? { afinidade: desperta } : {}),
    ...(ritual ? { rituais: { ...ficha.rituais, [circulo]: [...ficha.rituais[circulo], { nome: ritual.nome, descricao: ritual.descricao }] } } : {}),
  }
}

/** Tira o poder, a afinidade que despertou com ele (se ainda for a da ficha) e devolve a Sanidade máxima que custou. */
export function patchDeRemover(ficha: FichaPersonagem, indice: number): Partial<FichaPersonagem> {
  const despertada = ficha.poderesParanormais[indice]?.afinidadeDespertada
  const devolvida = ficha.poderesParanormais[indice]?.sanidade ?? 0
  return {
    poderesParanormais: ficha.poderesParanormais.filter((_, i) => i !== indice),
    ...(devolvida > 0 ? { sanMax: ficha.sanMax + devolvida } : {}),
    ...(despertada && ficha.afinidade === despertada ? { afinidade: null } : {}),
  }
}
