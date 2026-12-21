'use client'

import { useFicha } from '../FichaContext'
import CampoTexto from '../CampoTexto'

/** Transtornos mentais. A barra de Sanidade fica na coluna esquerda (RecursosCard). */
export default function SanSection() {
  const { ficha, update } = useFicha()

  return (
    <CampoTexto
      rotulo="Transtornos"
      valor={ficha.transtornos ?? ''}
      onChange={(v) => update({ transtornos: v || null })}
      linhas={4}
      dica="Liste os transtornos do personagem…"
    />
  )
}
