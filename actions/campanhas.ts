'use server'

import { apiRequest, type ActionResult } from '@/lib/api'
import type { CampanhaResumo, RegrasCampanha, ResumoFicha } from '@/lib/types'

export async function criarCampanha(
  nome: string,
  descricao?: string,
): Promise<ActionResult<{ id: number; nome: string }>> {
  return apiRequest('/campanhas', 'POST', { nome, descricao: descricao || undefined })
}

export async function entrarCampanha(codigo: string): Promise<ActionResult<{ id: number; nome: string }>> {
  return apiRequest('/campanhas/entrar', 'POST', { codigo })
}

export async function atualizarCampanha(
  id: number,
  data: { nome?: string; descricao?: string; regras?: RegrasCampanha | null },
): Promise<ActionResult<CampanhaResumo>> {
  return apiRequest(`/campanhas/${id}`, 'PATCH', data)
}

export async function excluirCampanha(id: number): Promise<ActionResult> {
  return apiRequest(`/campanhas/${id}`, 'DELETE')
}

export async function gerarCodigoConvite(id: number): Promise<ActionResult<{ codigoConvite: string }>> {
  return apiRequest(`/campanhas/${id}/codigo`, 'POST')
}

export async function desligarCodigoConvite(id: number): Promise<ActionResult> {
  return apiRequest(`/campanhas/${id}/codigo`, 'DELETE')
}

export async function sairDaCampanha(id: number, fichas: 'manter' | 'excluir'): Promise<ActionResult> {
  return apiRequest(`/campanhas/${id}/sair`, 'POST', { fichas })
}

export async function transferirMestria(id: number, userId: number): Promise<ActionResult> {
  return apiRequest(`/campanhas/${id}/transferir`, 'POST', { userId })
}

export async function removerMembro(id: number, userId: number): Promise<ActionResult> {
  return apiRequest(`/campanhas/${id}/membros/${userId}`, 'DELETE')
}

/** Estado do grupo (PV, PE, SAN, defesa). Só o mestre da campanha recebe. */
export async function resumoDoGrupo(id: number): Promise<ActionResult<ResumoFicha[]>> {
  return apiRequest(`/fichas/campanha/${id}/resumo`)
}
