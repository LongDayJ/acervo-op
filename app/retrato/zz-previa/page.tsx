'use client'
import { GiBreakingChain, GiChainedHeart, GiImprisoned, GiKnot, GiLasso, GiManacles, GiSpiderWeb, GiTentacurl, GiVineWhip, GiBarbedCoil } from 'react-icons/gi'

const OPCOES = [
  ['Atual', GiChainedHeart],
  ['1', GiKnot],
  ['2', GiLasso],
  ['3', GiBreakingChain],
  ['4', GiManacles],
  ['5', GiImprisoned],
  ['6', GiBarbedCoil],
  ['7', GiSpiderWeb],
  ['8', GiVineWhip],
  ['9', GiTentacurl],
] as const

export default function Previa() {
  return (
    <div className="grid grid-cols-5 gap-3 p-4" style={{ maxWidth: 620 }}>
      {OPCOES.map(([n, I]) => (
        <div key={n} className="flex flex-col items-center gap-2 rounded border border-red-900 bg-red-950 p-3 text-rose-400">
          <I className="h-14 w-14" />
          <I className="h-8 w-8" />
          <span className="text-sm font-bold text-foreground">{n}</span>
        </div>
      ))}
    </div>
  )
}
