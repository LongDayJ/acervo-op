'use server'

import { apiRequest, type ActionResult } from '@/lib/api'
import type { ResultadoFormula, ResultadoPericia } from '@/lib/dice'
import type { CampanhaResumo, RegrasCampanha, ResumoFicha } from '@/lib/types'

export async function criarCampanha(
  nome: string,
  descricao?: string,
): Promise<ActionResult<{ id: number; codigo: string; nome: string }>> {
  return apiRequest('/campanhas', 'POST', { nome, descricao: descricao || undefined })
}

export async function entrarCampanha(codigo: string): Promise<ActionResult<{ id: number; codigo: string; nome: string }>> {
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

/** O mestre libera (1) ou recolhe (-1) uma subida de nível das fichas. */
export async function mudarSubidas(id: number, fichaIds: number[], variacao: 1 | -1): Promise<ActionResult> {
  return apiRequest(`/fichas/campanha/${id}/subidas`, 'POST', { fichaIds, variacao })
}

/** Estado do grupo (PV, PE, SAN, defesa). Só o mestre da campanha recebe. */
export async function resumoDoGrupo(id: number): Promise<ActionResult<ResumoFicha[]>> {
  return apiRequest(`/fichas/campanha/${id}/resumo`)
}

const MAX_TITULO = 200

/** Guarda na campanha uma rolagem feita na ficha. O total não vai: a API soma os dados. */
export async function registrarRolagem(campanhaId: number, fichaId: number, r: ResultadoPericia | ResultadoFormula): Promise<ActionResult> {
  const { dados, bonus } = r
  return apiRequest(
    `/campanhas/${campanhaId}/rolagens`,
    'POST',
    r.tipo === 'pericia'
      ? { fichaId, tipo: r.tipo, titulo: r.nome.slice(0, MAX_TITULO), modo: r.modo, dados, bonus }
      : { fichaId, tipo: r.tipo, titulo: r.rotulo?.slice(0, MAX_TITULO) || undefined, formula: r.formula, dados, mantidos: r.mantidos, bonus },
  )
}
