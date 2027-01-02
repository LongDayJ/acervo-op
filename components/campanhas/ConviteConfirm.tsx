'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { entrarCampanha } from '@/actions/campanhas'
import { btnGhost, btnPrimary, cardCls } from '@/components/ui-classes'

/**
 * Entrar so acontece no clique: abrir o link (ou um preview dele) nao deve
 * adicionar o usuario a campanha sozinho.
 */
export default function ConviteConfirm({ codigo }: { codigo: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [erro, setErro] = useState<string | null>(null)

  function handleEntrar() {
    setErro(null)
    startTransition(async () => {
      const res = await entrarCampanha(codigo)
      if (!res.ok) return setErro(res.error)
      router.push(`/campanhas/${res.data.codigo}`)
    })
  }

  return (
    <div className={`${cardCls} space-y-3`}>
      <h1 className="text-xl font-bold text-foreground">Convite para uma campanha</h1>
      <p className="text-sm text-muted-foreground">
        Você recebeu um convite. Ao entrar, você passa a ver os participantes e pode levar suas fichas para a campanha.
      </p>

      {erro && (
        <p role="alert" className="rounded border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {erro}
        </p>
      )}

      <div className="flex gap-2">
        <button type="button" onClick={handleEntrar} disabled={pending} className={btnPrimary}>
          Entrar na campanha
        </button>
        <Link href="/campanhas" className={btnGhost}>
          Agora não
        </Link>
      </div>
    </div>
  )
}
