'use client'

import { useEffect } from 'react'
import { repetirComAbaVisivel } from '@/lib/repetir-com-aba-visivel'
import type { RolagemIniciativa } from '@/lib/types'
import { buscarCombates, combateDaFicha, SEM_COMBATE, type CombateDaFicha } from '@/lib/combate-da-ficha'
import { idDaIniciativa, iniciativasVistas, marcarIniciativas } from '@/lib/iniciativas-vistas'
import { useFicha } from './FichaContext'
import { useRoll } from './RollContext'

const INTERVALO_MS = 5_000
/** Sem combate ativo na campanha, só um pedido a cada dois. A folga cobre o atraso do timer. */
const INTERVALO_SEM_COMBATE_MS = 2 * INTERVALO_MS - 1_000

interface Props {
  onCombate: (combate: CombateDaFicha) => void
}

/**
 * Traz do combate da campanha as condições, a vez e o PV da ficha e, para o histórico, as iniciativas roladas.
 * Cada rolagem entra uma unica vez (marcada no localStorage pelo combate, participante e momento).
 */
export default function IniciativaSync({ onCombate }: Props) {
  const { ficha, receber } = useFicha()
  const { registrarPericia } = useRoll()
  const fichaId = ficha.id
  const campanhaId = ficha.campanhaId

  useEffect(() => {
    if (campanhaId === null) return onCombate(SEM_COMBATE)
    let vivo = true
    /** Último pedido respondido sem combate ativo; zero = há combate, ou ainda não se sabe. */
    let semCombateEm = 0

    async function sincronizar() {
      // Rota de leitura, e nao server action: actions saem uma por vez e atrasariam o salvamento da ficha.
      const pedidoEm = Date.now()
      if (pedidoEm - semCombateEm < INTERVALO_SEM_COMBATE_MS) return
      const combates = await buscarCombates(campanhaId!)
      if (!vivo || !combates) return
      semCombateEm = combates.some((c) => c.ativo) ? 0 : pedidoEm
      const daFicha = combateDaFicha(combates, campanhaId!, fichaId)
      onCombate(daFicha)
      // O mestre dá dano pelo combate, e ele cai direto na ficha.
      if (daFicha.pvAtual !== null) receber({ pvAtual: daFicha.pvAtual, morrendo: daFicha.morrendo, turnosMorrendo: daFicha.turnosMorrendo }, pedidoEm)
      const vistas = iniciativasVistas(fichaId)
      const novas: { id: string; hora: string; r: RolagemIniciativa & { em: string } }[] = []
      for (const c of combates) {
        for (const p of c.participantes) {
          const rol = p.rolagemIniciativa
          if (p.fichaId !== fichaId || !rol) continue
          const id = idDaIniciativa(c.id, p.id, rol.em)
          if (vistas.includes(id)) continue
          novas.push({ id, hora: new Date(rol.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }), r: rol })
        }
      }
      if (novas.length === 0) return
      novas.sort((a, b) => a.r.em.localeCompare(b.r.em))
      for (const n of novas) {
        registrarPericia(
          { tipo: 'pericia', nome: 'Iniciativa', dados: n.r.dados, modo: n.r.modo, escolhido: n.r.escolhido, bonus: n.r.bonus, total: n.r.total },
          { hora: n.hora },
        )
      }
      marcarIniciativas(fichaId, novas.map((n) => n.id))
    }

    void sincronizar()
    const parar = repetirComAbaVisivel(() => void sincronizar(), INTERVALO_MS)
    return () => {
      vivo = false
      parar()
    }
  }, [fichaId, campanhaId, registrarPericia, onCombate, receber])

  return null
}
