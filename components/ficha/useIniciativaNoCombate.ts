import { useRef, useState } from 'react'
import { rolarIniciativa } from '@/actions/combates'
import { combateDaFicha } from '@/lib/combate-da-ficha'
import { idDaIniciativa, iniciativasVistas, marcarIniciativas } from '@/lib/iniciativas-vistas'
import { useCondicoes } from './CondicoesContext'
import { useFicha } from './FichaContext'
import { useRoll } from './RollContext'

/**
 * Enquanto o combate espera a iniciativa da ficha, quem rola é o servidor, e o resultado já entra na ordem.
 * Depois disso, rolar Iniciativa volta a ser um teste comum: só o mestre troca o lugar no combate.
 */
export function useIniciativaNoCombate() {
  const { ficha } = useFicha()
  const { combate, receberDoCombate } = useCondicoes()
  const { registrarPericia } = useRoll()
  const [erro, setErro] = useState<string | null>(null)
  const rolando = useRef(false)

  const { vaga, turno } = combate
  const pendente = vaga !== null && turno !== null && turno.semIniciativa
  const jaRolada = vaga !== null && turno !== null && !turno.semIniciativa

  async function rolar(nome: string, penalidade: number) {
    if (!vaga || rolando.current) return
    rolando.current = true
    setErro(null)
    const r = await rolarIniciativa(vaga.campanhaId, vaga.combateId, vaga.participanteId, { penalidade, soSeFaltar: true }).catch(() => null)
    rolando.current = false
    if (!r) return setErro('Sem conexão: a iniciativa não foi rolada.')
    if (!r.ok) return setErro(r.error)

    const { combate: atual, rolagem } = r.data
    receberDoCombate(combateDaFicha([atual], vaga.campanhaId, ficha.id))
    const em = atual.participantes.find((p) => p.id === vaga.participanteId)?.rolagemIniciativa?.em
    const id = em ? idDaIniciativa(atual.id, vaga.participanteId, em) : null
    // A consulta periódica pode ter chegado antes e já posto esta rolagem no histórico.
    if (id && iniciativasVistas(ficha.id).includes(id)) return
    if (id) marcarIniciativas(ficha.id, [id])
    registrarPericia({ tipo: 'pericia', nome, ...rolagem }, { transmitir: true })
  }

  return { pendente, jaRolada, rolar, erro }
}
