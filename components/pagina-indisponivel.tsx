'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { btnGhost } from '@/components/ui-classes'

/** A página não conseguiu os dados: diz isso sem jargão e deixa tentar de novo no lugar. */
export function PaginaIndisponivel({ titulo }: { titulo: string }) {
  const router = useRouter()
  const [tentando, start] = useTransition()

  return (
    <main className="flex h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="text-sm font-medium text-foreground">{titulo}: página indisponível</h1>
      <p role="status" className="max-w-xs text-xs text-muted-foreground">
        {tentando ? 'Tentando de novo…' : 'Não foi possível carregar agora. Aguarde um instante e tente de novo.'}
      </p>
      <button type="button" disabled={tentando} onClick={() => start(() => router.refresh())} className={btnGhost}>
        Tentar novamente
      </button>
    </main>
  )
}
