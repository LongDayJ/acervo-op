/** Iniciativas do combate que já entraram no histórico desta ficha, neste navegador. */
const MAX_VISTAS = 50
const chave = (fichaId: number) => `ficha:${fichaId}:iniciativas-vistas`

/** `em` é o momento da rolagem: rolar de novo gera outro id. */
export const idDaIniciativa = (combateId: number, participanteId: string, em: string) => `${combateId}:${participanteId}:${em}`

export function iniciativasVistas(fichaId: number): string[] {
  try {
    const bruto: unknown = JSON.parse(localStorage.getItem(chave(fichaId)) ?? '[]')
    return Array.isArray(bruto) ? bruto.filter((v): v is string => typeof v === 'string') : []
  } catch {
    return []
  }
}

export function marcarIniciativas(fichaId: number, ids: string[]): void {
  try {
    localStorage.setItem(chave(fichaId), JSON.stringify([...iniciativasVistas(fichaId), ...ids].slice(-MAX_VISTAS)))
  } catch {
    /* sem armazenamento: aceita repetir na próxima abertura */
  }
}
