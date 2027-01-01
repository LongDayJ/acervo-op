import { getAmeacas, getArmas, getItens, getModificacoes, getOrigens, getPoderes, getProtecoes, getRituais, getTrilhas } from '@/lib/data'

export interface Totais {
  rituais: number
  poderes: number
  trilhas: number
  origens: number
  armas: number
  equipamentos: number
  modificacoes: number
  ameacas: number
  /** Um ritual de dois elementos conta nos dois. */
  rituaisPorElemento: Record<string, number>
}

const VALIDADE_MS = 10 * 60_000

let guardado: { em: number; totais: Promise<Totais> } | null = null

async function contar(): Promise<Totais> {
  const [rituais, poderes, trilhas, origens, armas, itens, protecoes, modificacoes, ameacas] = await Promise.all([
    getRituais(),
    getPoderes(),
    getTrilhas(),
    getOrigens(),
    getArmas(),
    getItens(),
    getProtecoes(),
    getModificacoes(),
    getAmeacas(),
  ])
  const rituaisPorElemento: Record<string, number> = {}
  for (const elemento of rituais.flatMap((r) => r.elementos)) rituaisPorElemento[elemento] = (rituaisPorElemento[elemento] ?? 0) + 1
  return {
    rituais: rituais.length,
    poderes: poderes.length,
    trilhas: trilhas.length,
    origens: origens.length,
    armas: armas.length,
    equipamentos: itens.length + protecoes.length,
    modificacoes: modificacoes.length,
    ameacas: ameacas.length,
    rituaisPorElemento,
  }
}

/**
 * Quantos registros há em cada parte do acervo; nulo se a API falhar. Exige sessão.
 * O acervo é o mesmo para todos e muda pouco: a contagem fica na memória do servidor por alguns minutos.
 */
export async function getTotais(): Promise<Totais | null> {
  if (!guardado || Date.now() - guardado.em > VALIDADE_MS) guardado = { em: Date.now(), totais: contar() }
  const atual = guardado
  try {
    return await atual.totais
  } catch (err) {
    // Falha não fica guardada: a próxima visita tenta de novo.
    if (guardado === atual) guardado = null
    console.error('[totais] falha ao contar o acervo:', err)
    return null
  }
}
