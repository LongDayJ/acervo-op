'use client'

import { useState } from 'react'
import type { EstadoFicha } from '@/lib/ficha-rules'

/** Efeito visual por condição: machucado, morrendo (PV 0) e enlouquecendo (SAN 0). */
const EFEITO_ESTADO: Record<EstadoFicha, string> = {
  normal: '',
  machucado: 'ring-2 ring-amber-500',
  morrendo: 'ring-2 ring-red-600 grayscale',
  enlouquecendo: 'ring-2 ring-purple-500 hue-rotate-60 saturate-150',
}

interface Props {
  fichaId: number
  temAvatar: boolean
  nome: string | null
  size?: number
  /** Mude para forcar o navegador a buscar de novo (apos upload). */
  version?: number
  estado?: EstadoFicha
}

/** Avatar da ficha via proxy autenticado, com a inicial do nome como fallback. */
export default function FichaAvatarImg({ fichaId, temAvatar, nome, size = 96, version = 0, estado = 'normal' }: Props) {
  const [falhou, setFalhou] = useState(false)
  const efeito = EFEITO_ESTADO[estado]
  const inicial = (nome ?? '?').trim().charAt(0).toUpperCase() || '?'

  if (!temAvatar || falhou) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`flex shrink-0 items-center justify-center rounded-lg bg-muted text-xl font-semibold text-muted-foreground ${efeito}`}
        aria-hidden="true"
      >
        {inicial}
      </div>
    )
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- imagem autenticada via proxy, sem otimizador
    <img
      key={version}
      src={`/api/fichas/${fichaId}/avatar?v=${version}`}
      alt={`Avatar de ${nome ?? 'personagem'}`}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`shrink-0 rounded-lg object-cover transition-all ${efeito}`}
      onError={() => setFalhou(true)}
      // Imagem do SSR pode falhar antes da hidratação, quando o onError ainda não existe.
      ref={(img) => { if (img?.complete && img.naturalWidth === 0) setFalhou(true) }}
    />
  )
}
