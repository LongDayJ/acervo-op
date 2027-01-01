'use server'

import { apiRequest, type ActionResult } from '@/lib/api'
import type { Combate, ParticipanteCombate, RolagemIniciativa } from '@/lib/types'

export async function criarCombate(
  campanhaId: number,
  nome: string,
  incluirAgentes: boolean,
): Promise<ActionResult<Combate>> {
  return apiRequest(`/campanhas/${campanhaId}/combates`, 'POST', { nome, incluirAgentes })
}

const rotaDoCombate = (campanhaId: number, id: number) => `/campanhas/${campanhaId}/combates/${id}`
const rotaDoParticipante = (campanhaId: number, id: number, participanteId: string) =>
  `${rotaDoCombate(campanhaId, id)}/participantes/${encodeURIComponent(participanteId)}`

export async function atualizarCombate(campanhaId: number, id: number, patch: { nome?: string; ativo?: boolean }): Promise<ActionResult<Combate>> {
  return apiRequest(rotaDoCombate(campanhaId, id), 'PATCH', patch)
}

export async function moverTurno(campanhaId: number, id: number, passo: 1 | -1): Promise<ActionResult<Combate>> {
  return apiRequest(`${rotaDoCombate(campanhaId, id)}/turno`, 'POST', { passo })
}

/** Fecha a preparação: a vez é da maior iniciativa. */
export async function comecarCombate(campanhaId: number, id: number): Promise<ActionResult<Combate>> {
  return apiRequest(`${rotaDoCombate(campanhaId, id)}/comecar`, 'POST')
}

/** Rola pelos agentes que ainda não rolaram; quem já tem resultado não muda. */
export async function rolarIniciativasQueFaltam(campanhaId: number, id: number): Promise<ActionResult<Combate>> {
  return apiRequest(`${rotaDoCombate(campanhaId, id)}/iniciativas`, 'POST')
}

/** Agente da campanha, ameaça do acervo (PV e defesa vêm dela) ou inimigo escrito à mão. */
export type NovoParticipante =
  | { fichaId: number }
  | { ameacaSlug: string; iniciativa?: number; quantidade: number; oculto: boolean }
  | { nome: string; iniciativa?: number; pvMax: number; defesa?: number; quantidade: number; oculto: boolean }

export async function adicionarParticipante(campanhaId: number, id: number, novo: NovoParticipante): Promise<ActionResult<Combate>> {
  return apiRequest(`${rotaDoCombate(campanhaId, id)}/participantes`, 'POST', novo)
}

export type MudancaDoParticipante = Partial<Pick<ParticipanteCombate, 'iniciativa' | 'condicoes' | 'notas' | 'oculto' | 'surpreendido'>> & {
  /** Prazo de uma das condições do mestre, a contar de agora; 0 = sem prazo. */
  duracao?: { condicao: string; rodadas: number }
}

export async function atualizarParticipante(campanhaId: number, id: number, participanteId: string, mudanca: MudancaDoParticipante): Promise<ActionResult<Combate>> {
  return apiRequest(rotaDoParticipante(campanhaId, id, participanteId), 'PATCH', mudanca)
}

/** Negativo = dano; positivo = cura. Em agente, muda a ficha. */
/** `morrendo: false` estabiliza o agente; `true` desfaz. */
export async function mudarPv(campanhaId: number, id: number, participanteId: string, variacao: number, morrendo?: boolean): Promise<ActionResult<Combate>> {
  return apiRequest(`${rotaDoParticipante(campanhaId, id, participanteId)}/pv`, 'POST', { variacao, morrendo })
}

export async function removerParticipante(campanhaId: number, id: number, participanteId: string): Promise<ActionResult<Combate>> {
  return apiRequest(rotaDoParticipante(campanhaId, id, participanteId), 'DELETE')
}

export async function marcarCondicao(
  campanhaId: number,
  combateId: number,
  participanteId: string,
  nome: string,
  marcada: boolean,
): Promise<ActionResult<Combate>> {
  return apiRequest(`/campanhas/${campanhaId}/combates/${combateId}/participantes/${encodeURIComponent(participanteId)}/condicoes`, 'PATCH', { nome, marcada })
}

export type AcaoDeEspera = 'atrasar' | 'preparar' | 'agir' | 'agirAgora' | 'cancelar'

/** Atrasar a vez ou preparar ação. O jogador, só com o próprio personagem; `agirAgora` é só do mestre. */
export async function esperarTurno(campanhaId: number, id: number, participanteId: string, acao: AcaoDeEspera, texto?: string): Promise<ActionResult<Combate>> {
  return apiRequest(`${rotaDoParticipante(campanhaId, id, participanteId)}/espera`, 'POST', { acao, texto })
}

export async function excluirCombate(campanhaId: number, id: number): Promise<ActionResult> {
  return apiRequest(`/campanhas/${campanhaId}/combates/${id}`, 'DELETE')
}

/** O servidor rola (1d20 por ponto de Agilidade + bonus de Iniciativa da ficha) e grava no combate. */
export async function rolarIniciativa(
  campanhaId: number,
  combateId: number,
  participanteId: string,
  /** Pela ficha: desconta as condições e não troca uma iniciativa que já existe. */
  opcoes: { penalidade?: number; soSeFaltar?: boolean } = {},
): Promise<ActionResult<{ combate: Combate; rolagem: RolagemIniciativa }>> {
  return apiRequest(`/campanhas/${campanhaId}/combates/${combateId}/participantes/${encodeURIComponent(participanteId)}/iniciativa`, 'POST', opcoes)
}
