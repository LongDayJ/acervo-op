'use client'

import { useEffect } from 'react'
import { repetirComAbaVisivel } from '@/lib/repetir-com-aba-visivel'
import type { Combate, RolagemIniciativa } from '@/lib/types'
import { combateDaFicha, SEM_COMBATE, type CombateDaFicha } from '@/lib/combate-da-ficha'
import { useFicha } from './FichaContext'
import { useRoll } from './RollContext'

const INTERVALO_MS = 10_000

interface Props {
  onCombate: (combate: CombateDaFicha) => void
}

/**
 * Traz do combate da campanha as condições da ficha e, para o histórico, as iniciativas roladas.
 * Cada rolagem entra uma unica vez (marcada no localStorage pelo combate, participante e momento).
 */
export default function IniciativaSync({ onCombate }: Props) {
  const { ficha } = useFicha()
  const { registrarPericia } = useRoll()
  const fichaId = ficha.id
  const campanhaId = ficha.campanhaId

  useEffect(() => {
    if (campanhaId === null) return onCombate(SEM_COMBATE)
    let vivo = true
    const chave = `ficha:${fichaId}:iniciativas-vistas`

    function lerVistas(): string[] {
      try {
        const bruto: unknown = JSON.parse(localStorage.getItem(chave) ?? '[]')
        return Array.isArray(bruto) ? bruto.filter((v): v is string => typeof v === 'string') : []
      } catch {
        return []
      }
    }

    async function sincronizar() {
      // Rota de leitura, e nao server action: actions saem uma por vez e atrasariam o salvamento da ficha.
      const res = await fetch(`/api/campanhas/${campanhaId}/combates`, { cache: 'no-store' }).catch(() => null)
      if (!res?.ok) return
      const combates = (await res.json()) as Combate[]
      if (!vivo) return
      onCombate(combateDaFicha(combates, campanhaId!, fichaId))
      const vistas = lerVistas()
      const novas: { id: string; hora: string; r: RolagemIniciativa & { em: string } }[] = []
      for (const c of combates) {
        for (const p of c.participantes) {
          const rol = p.rolagemIniciativa
          if (p.fichaId !== fichaId || !rol) continue
          const id = `${c.id}:${p.id}:${rol.em}`
          if (vistas.includes(id)) continue
          novas.push({ id, hora: new Date(rol.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }), r: rol })
        }
      }
      if (novas.length === 0) return
      novas.sort((a, b) => a.r.em.localeCompare(b.r.em))
      for (const n of novas) {
        registrarPericia(
          { tipo: 'pericia', nome: 'Iniciativa', dados: n.r.dados, modo: n.r.modo, escolhido: n.r.escolhido, bonus: n.r.bonus, total: n.r.total },
          n.hora,
        )
      }
      try {
        localStorage.setItem(chave, JSON.stringify([...vistas, ...novas.map((n) => n.id)].slice(-50)))
      } catch {
        /* sem armazenamento: aceita repetir na proxima abertura */
      }
    }

    void sincronizar()
    const parar = repetirComAbaVisivel(() => void sincronizar(), INTERVALO_MS)
    return () => {
      vivo = false
      parar()
    }
  }, [fichaId, campanhaId, registrarPericia, onCombate])

  return null
}
