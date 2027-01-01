/** Envio das rolagens ao retrato do OBS, sem chamar a API a cada teste quando a ficha não tem link criado. */

import { enviarRolagemAoRetrato } from '@/actions/fichas'

/** O link pode ter sido criado em outra aba: depois disto, a próxima rolagem confere de novo. */
const CONFERIR_DE_NOVO_MS = 60_000

/** Fichas sem link, com o momento em que a API avisou. */
const semLink = new Map<number, number>()

export async function transmitirRolagem(fichaId: number, dado: number, bonus: number): Promise<void> {
  const avisadoEm = semLink.get(fichaId)
  if (avisadoEm !== undefined && Date.now() - avisadoEm < CONFERIR_DE_NOVO_MS) return
  try {
    if (await enviarRolagemAoRetrato(fichaId, dado, bonus)) semLink.delete(fichaId)
    else semLink.set(fichaId, Date.now())
  } catch {
    // A transmissão nunca atrapalha a ficha.
  }
}

/** O dono acabou de criar o link: a próxima rolagem já é enviada. */
export function linkDoRetratoCriado(fichaId: number): void {
  semLink.delete(fichaId)
}
