import type { Combate, ParticipanteCombate } from './types'

/** Condições que só o jogador marcou (as repetidas ficam com o mestre). */
export function soDoJogador(p: ParticipanteCombate): string[] {
  const doMestre = new Set(p.condicoes.map((c) => c.toLowerCase()))
  return (p.condicoesJogador ?? []).filter((c) => !doMestre.has(c.toLowerCase()))
}

export interface CombateDaFicha {
  /** Onde a ficha está no combate ativo; null = fora de combate. */
  vaga: { campanhaId: number; combateId: number; participanteId: string } | null
  /** Marcadas pelo mestre. */
  doMestre: string[]
  /** Marcadas pelo jogador (ou pelo mestre em nome dele), que ele pode tirar. */
  doJogador: string[]
}

export const SEM_COMBATE: CombateDaFicha = { vaga: null, doMestre: [], doJogador: [] }

export function combateDaFicha(combates: Combate[], campanhaId: number, fichaId: number): CombateDaFicha {
  // Há um combate ativo por campanha; duplicatas antigas ficam com o primeiro em que a ficha está.
  for (const c of combates) {
    if (!c.ativo) continue
    const p = c.participantes.find((x) => x.fichaId === fichaId)
    if (p) {
      return { vaga: { campanhaId, combateId: c.id, participanteId: p.id }, doMestre: p.condicoes, doJogador: p.condicoesJogador ?? [] }
    }
  }
  return SEM_COMBATE
}
