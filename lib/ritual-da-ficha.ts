/**
 * A ficha guarda o ritual como texto: "[Elemento] Execução: X · Alcance: Y — descrição".
 * Aqui o texto é separado em partes, e montado de volta depois de uma edição.
 */

export interface DadoDoRitual {
  rotulo: string
  valor: string
}

export interface RitualLido {
  elementos: string[]
  dados: DadoDoRitual[]
  descricao: string
}

export function lerRitual(texto: string): RitualLido {
  // Vale o primeiro "[...]"; repetições logo depois são descartadas.
  const [, elementos = '', resto = ''] = texto.match(/^(?:\[([^\]]*)\]\s*(?:\[[^\]]*\]\s*)*)?([\s\S]*)$/) ?? []
  const corte = resto.indexOf(' — ')
  const dados = corte < 0 ? [] : resto.slice(0, corte).split(' · ').map((p) => p.match(/^([^:]{3,20}): (.+)$/))
  const completo = dados.length > 0 && dados.every((d) => d !== null)
  return {
    elementos: elementos ? elementos.split(',').map((e) => e.trim()) : [],
    dados: completo ? dados.map((d) => ({ rotulo: d![1], valor: d![2] })) : [],
    descricao: completo ? resto.slice(corte + 3) : resto,
  }
}

/** Inverso de lerRitual. Os separadores são trocados dentro dos valores para o texto continuar legível por ela. */
export function montarDescricaoDoRitual({ elementos, dados, descricao }: RitualLido): string {
  const cabecalho = elementos.length > 0 ? `[${elementos.join(', ')}] ` : ''
  const campos = dados
    .filter((d) => d.valor.trim())
    .map((d) => `${d.rotulo}: ${d.valor.replaceAll(' · ', ', ').replaceAll(' — ', ' - ').trim()}`)
    .join(' · ')
  return `${cabecalho}${campos ? `${campos} — ` : ''}${descricao}`
}
