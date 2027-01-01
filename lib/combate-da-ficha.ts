import type { Combate, ParticipanteCombate } from './types'

/** Combates da campanha pela rota de leitura, que não disputa fila com as server actions. Nulo = falhou. */
export async function buscarCombates(campanhaId: number): Promise<Combate[] | null> {
  const res = await fetch(`/api/campanhas/${campanhaId}/combates`, { cache: 'no-store' }).catch(() => null)
  return res?.ok ? ((await res.json()) as Combate[]) : null
}

/** Surpreendido só na 1ª rodada, contando a preparação. */
export function estaSurpreendido(c: Combate, p: ParticipanteCombate): boolean {
  return c.rodada === 1 && p.surpreendido === true
}

/** O que o servidor vai responder ao passar ou voltar o turno, para a tela mudar na hora. Pula os surpreendidos. */
export function comTurnoMovido(c: Combate, passo: 1 | -1): Combate {
  const total = c.participantes.length
  if (total === 0) return c
  let turno = c.turnoAtual
  let rodada = c.rodada
  do {
    turno += passo
    if (turno >= total) {
      // Quem atrasou e não foi chamado age por último, antes de a rodada virar.
      const atrasado = c.participantes.find((p) => p.espera?.tipo === 'atrasar')
      if (atrasado) {
        const { espera: _espera, ...sem } = atrasado
        const outros = c.participantes.filter((p) => p.id !== atrasado.id)
        return { ...c, rodada, turnoAtual: total - 1, participantes: [...outros, { ...sem, iniciativa: outros.at(-1)?.iniciativa ?? sem.iniciativa }] }
      }
      turno = 0
      rodada += 1
    } else if (turno < 0) {
      if (rodada === 1) return c
      turno = total - 1
      rodada -= 1
    }
  } while (rodada === 1 && c.participantes[turno].surpreendido)
  // Chegou a vez: quem atrasava age, e a ação preparada que não foi usada se perde.
  const participantes = c.participantes.map((p, i) => (i === turno && p.espera && (passo === 1 || p.espera.tipo === 'atrasar') ? { ...p, espera: undefined } : p))
  return { ...c, turnoAtual: turno, rodada, participantes }
}

/** Quem age depois do turno atual. */
export function proximoNaVez(c: Combate): ParticipanteCombate | undefined {
  const depois = comTurnoMovido(c, 1)
  return depois.participantes[depois.turnoAtual]
}

/** Condições que só o jogador marcou (as repetidas ficam com o mestre). */
export function soDoJogador(p: ParticipanteCombate): string[] {
  const doMestre = new Set(p.condicoes.map((c) => c.toLowerCase()))
  return (p.condicoesJogador ?? []).filter((c) => !doMestre.has(c.toLowerCase()))
}

export interface TurnoDaFicha {
  /** false = em preparação. */
  iniciado: boolean
  rodada: number
  vez: 'minha' | 'proxima' | 'outra'
  /** Quem age agora; nulo = inimigo que o jogador não vê. */
  quem: string | null
  semIniciativa: boolean
  surpreendido: boolean
  espera: ParticipanteCombate['espera'] | null
}

function turnoDaFicha(c: Combate, p: ParticipanteCombate): TurnoDaFicha {
  const agindo = c.participantes[c.turnoAtual]
  const proximo = agindo && proximoNaVez(c)
  const vez = !c.iniciado ? 'outra' : agindo?.id === p.id ? 'minha' : proximo?.id === p.id ? 'proxima' : 'outra'
  return { iniciado: c.iniciado, rodada: c.rodada, vez, quem: agindo?.nome ?? null, semIniciativa: p.semIniciativa ?? false, surpreendido: estaSurpreendido(c, p), espera: p.espera ?? null }
}

export const textoDaDuracao = (rodadas: number): string => (rodadas === 1 ? 'falta 1 rodada' : `faltam ${rodadas} rodadas`)

/** "Abalado (Zumbi) e Cego (Ana)": o que venceu ao passar o turno. Nulo = nada. */
export function condicoesQueAcabaram(antes: Combate, depois: Combate): string | null {
  const acabaram = antes.participantes.flatMap((p) => {
    const agora = depois.participantes.find((x) => x.id === p.id)
    return agora ? Object.keys(p.duracoes ?? {}).filter((c) => !agora.condicoes.includes(c)).map((c) => `${c} (${p.nome})`) : []
  })
  return acabaram.length > 0 ? new Intl.ListFormat('pt-BR').format(acabaram) : null
}

export interface CombateDaFicha {
  /** Onde a ficha está no combate ativo; null = fora de combate. */
  vaga: { campanhaId: number; combateId: number; participanteId: string } | null
  /** Marcadas pelo mestre. */
  doMestre: string[]
  /** Rodadas que faltam nas do mestre que têm prazo. */
  duracoes: Record<string, number>
  /** Marcadas pelo jogador (ou pelo mestre em nome dele), que ele pode tirar. */
  doJogador: string[]
  /** PV da ficha no servidor, que o mestre pode ter mudado; nulo = fora de combate. */
  pvAtual: number | null
  morrendo: boolean
  turnosMorrendo: number
  /** Nulo = fora de combate. */
  turno: TurnoDaFicha | null
}

export const SEM_COMBATE: CombateDaFicha = { vaga: null, doMestre: [], duracoes: {}, doJogador: [], pvAtual: null, morrendo: false, turnosMorrendo: 0, turno: null }

export function combateDaFicha(combates: Combate[], campanhaId: number, fichaId: number): CombateDaFicha {
  // Há um combate ativo por campanha; duplicatas antigas ficam com o primeiro em que a ficha está.
  for (const c of combates) {
    if (!c.ativo) continue
    const p = c.participantes.find((x) => x.fichaId === fichaId)
    if (p) {
      // A regra dá a condição junto com a surpresa; ela sai sozinha quando a 1ª rodada termina.
      const desprevenido = c.iniciado && estaSurpreendido(c, p) && !p.condicoes.includes('Desprevenido')
      return { vaga: { campanhaId, combateId: c.id, participanteId: p.id }, doMestre: desprevenido ? [...p.condicoes, 'Desprevenido'] : p.condicoes, duracoes: p.duracoes ?? {}, doJogador: p.condicoesJogador ?? [], pvAtual: p.pvAtual, morrendo: p.morrendo ?? false, turnosMorrendo: p.turnosMorrendo ?? 0, turno: turnoDaFicha(c, p) }
    }
  }
  return SEM_COMBATE
}
