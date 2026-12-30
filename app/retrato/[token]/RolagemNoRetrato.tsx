'use client'

import { useEffect, useRef, useState } from 'react'
import Dado3D from '@/components/ficha/Dado3D'
import type { Retrato } from '@/lib/retrato'

type Rolagem = NonNullable<Retrato['rolagem']>

const DURACAO_MS = 1100
const TEMPO_NA_TELA_MS = 6000

/** O d20 do último teste rola sobre a foto; embaixo, o bônus e o total. Some sozinho. */
export default function RolagemNoRetrato({ rolagem }: { rolagem: Rolagem | null }) {
  // A que já existia ao abrir a página não é repetida.
  const vista = useRef(rolagem?.id ?? null)
  const [atual, setAtual] = useState<{ rolagem: Rolagem; rolando: boolean } | null>(null)

  useEffect(() => {
    if (!rolagem || rolagem.id === vista.current) return
    vista.current = rolagem.id
    setAtual({ rolagem, rolando: true })
  }, [rolagem])

  // Depende só do id: a consulta seguinte, sem a rolagem, não interrompe a que está na tela.
  const id = atual?.rolagem.id
  useEffect(() => {
    if (!id) return
    const parar = setTimeout(() => setAtual((a) => a && { ...a, rolando: false }), DURACAO_MS)
    const sumir = setTimeout(() => setAtual(null), TEMPO_NA_TELA_MS)
    return () => {
      clearTimeout(parar)
      clearTimeout(sumir)
    }
  }, [id])

  if (!atual) return null
  const { dado, bonus } = atual.rolagem
  const critico = atual.rolando ? null : dado === 20 ? 'text-emerald-600' : dado === 1 ? 'text-red-600' : null

  return (
    <div className="flex h-full w-full flex-col items-center justify-center">
      <Dado3D numero={dado} rolando={atual.rolando} duracaoMs={DURACAO_MS} tamanho={220} className={`border-white ${critico ?? 'text-sky-600'}`} />
      <p className={`rounded-full bg-black/75 whitespace-nowrap px-6 py-1 text-[40px] leading-tight font-bold tabular-nums text-white ${atual.rolando ? 'invisible' : ''}`}>
        {bonus < 0 ? '−' : '+'}
        {Math.abs(bonus)} = {dado + bonus}
      </p>
    </div>
  )
}
