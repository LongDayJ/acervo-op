'use client'

import { useEffect, useRef, useState } from 'react'
import Dado3D from '@/components/ficha/Dado3D'
import type { RolagemDoRetrato } from '@/lib/retrato'

const DURACAO_MS = 1100
const TEMPO_NA_TELA_MS = 6000
/** Com outra rolagem esperando, a atual sai mais cedo. */
const TEMPO_COM_FILA_MS = 2500

/** O d20 de cada teste rola sobre a foto, um de cada vez; embaixo, o bônus e o total. Some sozinho. */
export default function RolagemNoRetrato({ rolagens }: { rolagens: RolagemDoRetrato[] | undefined }) {
  // As que já existiam ao abrir a página não são repetidas.
  const vistas = useRef(new Set(rolagens?.map((r) => r.id)))
  const [fila, setFila] = useState<RolagemDoRetrato[]>([])
  const [parada, setParada] = useState<string | null>(null)
  const inicio = useRef(0)

  useEffect(() => {
    const novas = rolagens?.filter((r) => !vistas.current.has(r.id)) ?? []
    if (novas.length === 0) return
    novas.forEach((r) => vistas.current.add(r.id))
    setFila((f) => [...f, ...novas])
  }, [rolagens])

  const atual = fila.at(0)
  const id = atual?.id
  const temProxima = fila.length > 1

  useEffect(() => {
    if (!id) return
    inicio.current = performance.now()
    const parar = setTimeout(() => setParada(id), DURACAO_MS)
    return () => clearTimeout(parar)
  }, [id])

  useEffect(() => {
    if (!id) return
    const passou = performance.now() - inicio.current
    const falta = Math.max(0, (temProxima ? TEMPO_COM_FILA_MS : TEMPO_NA_TELA_MS) - passou)
    const sumir = setTimeout(() => setFila((f) => f.slice(1)), falta)
    return () => clearTimeout(sumir)
  }, [id, temProxima])

  if (!atual) return null
  const { dado, bonus } = atual
  const rolando = parada !== atual.id
  const critico = rolando ? null : dado === 20 ? 'text-emerald-600' : dado === 1 ? 'text-red-600' : null

  return (
    <div className="flex h-full w-full flex-col items-center justify-center">
      <Dado3D key={atual.id} numero={dado} rolando={rolando} duracaoMs={DURACAO_MS} tamanho={220} className={`border-white ${critico ?? 'text-sky-600'}`} />
      <p className={`rounded-full bg-black/75 whitespace-nowrap px-6 py-1 text-[40px] leading-tight font-bold tabular-nums text-white ${rolando ? 'invisible' : ''}`}>
        {bonus < 0 ? '−' : '+'}
        {Math.abs(bonus)} = {dado + bonus}
      </p>
    </div>
  )
}
