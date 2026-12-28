'use server'

import { apiRequest, type ActionResult } from '@/lib/api'
import type { Combate, ParticipanteCombate, RolagemIniciativa } from '@/lib/types'

export async function listarCombates(campanhaId: number): Promise<ActionResult<Combate[]>> {
  return apiRequest(`/campanhas/${campanhaId}/combates`)
}

export async function criarCombate(
  campanhaId: number,
  nome: string,
  incluirAgentes: boolean,
): Promise<ActionResult<Combate>> {
  return apiRequest(`/campanhas/${campanhaId}/combates`, 'POST', { nome, incluirAgentes })
}

export async function atualizarCombate(
  campanhaId: number,
  id: number,
  patch: { nome?: string; rodada?: number; turnoAtual?: number; ativo?: boolean; participantes?: ParticipanteCombate[] },
): Promise<ActionResult<Combate>> {
  // pvOculto e rolagemIniciativa nao sao enviados (o servidor rejeita campos desconhecidos e guarda a rolagem).
  const participantes = patch.participantes?.map(({ pvOculto: _oculto, rolagemIniciativa: _rolagem, ...p }) => p)
  return apiRequest(`/campanhas/${campanhaId}/combates/${id}`, 'PATCH', { ...patch, ...(participantes ? { participantes } : {}) })
}

export async function excluirCombate(campanhaId: number, id: number): Promise<ActionResult> {
  return apiRequest(`/campanhas/${campanhaId}/combates/${id}`, 'DELETE')
}

/** O servidor rola (1d20 por ponto de Agilidade + bonus de Iniciativa da ficha) e grava no combate. */
export async function rolarIniciativa(
  campanhaId: number,
  combateId: number,
  participanteId: string,
): Promise<ActionResult<{ combate: Combate; rolagem: RolagemIniciativa }>> {
  return apiRequest(`/campanhas/${campanhaId}/combates/${combateId}/participantes/${encodeURIComponent(participanteId)}/iniciativa`, 'POST')
}
