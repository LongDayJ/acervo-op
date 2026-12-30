'use client'

import { useEffect, useState } from 'react'
import type { Retrato } from '@/lib/retrato'
import type { TemaDeRetrato } from '@/lib/retrato-temas'
import { Campanha } from './campanhas'
import RolagemNoRetrato from './RolagemNoRetrato'

const INTERVALO_MS = 3_000

/** A página é só o retrato, com fundo transparente: some com o cabeçalho e o menu do site. */
const SO_O_RETRATO = `
  html, body { background: transparent !important; color-scheme: normal !important; overflow: hidden; }
  body > *:not(#retrato):not(script) { display: none !important; }
`

export default function RetratoAoVivo({ token, inicial, tema }: { token: string; inicial: Retrato; tema: TemaDeRetrato }) {
  // Nulo quando o link é revogado: a transmissão fica sem nada na tela.
  const [retrato, setRetrato] = useState<Retrato | null>(inicial)

  useEffect(() => {
    let vivo = true
    let espera: ReturnType<typeof setTimeout>

    // Um pedido por vez: servidor lento não acumula requisições.
    async function atualizar() {
      const res = await fetch(`/api/retrato/${token}`, { cache: 'no-store' }).catch(() => null)
      if (!vivo) return
      if (res?.status === 404) setRetrato(null)
      else if (res?.ok) setRetrato((await res.json()) as Retrato)
      // Falha passageira mantém os últimos valores.
      if (vivo) espera = setTimeout(atualizar, INTERVALO_MS)
    }

    espera = setTimeout(atualizar, INTERVALO_MS)
    return () => {
      vivo = false
      clearTimeout(espera)
    }
  }, [token])

  return (
    <main id="retrato">
      <style>{SO_O_RETRATO}</style>
      {retrato && (
        <Campanha
          campanha={tema}
          retrato={retrato}
          foto={retrato.temAvatar ? `/api/retrato/${token}/avatar` : null}
          naFoto={<RolagemNoRetrato rolagem={retrato.rolagem ?? null} />}
        />
      )}
    </main>
  )
}
