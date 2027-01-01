'use client'

import { useEffect, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { btnGhost } from '@/components/ui-classes'

interface Props {
  error: Error & { digest?: string }
  reset: () => void
}

export default function GlobalError({ error, reset }: Props) {
  const router = useRouter()
  const [tentando, start] = useTransition()

  useEffect(() => {
    console.error('[GlobalError]', error)
  }, [error])

  // Em produção o Next troca error.message por um texto genérico em inglês: aqui o texto é sempre nosso.
  return (
    <main className="flex flex-col items-center justify-center h-[60vh] gap-4 px-4 text-center">
      <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center">
        <svg aria-hidden="true" className="w-5 h-5 text-destructive" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      </div>
      <div role="alert" className="space-y-1">
        <h1 className="text-sm font-medium text-foreground">Algo deu errado</h1>
        <p className="text-xs text-muted-foreground max-w-xs">
          Não foi possível abrir esta página. Aguarde um instante e tente de novo.
        </p>
        {error.digest && <p className="text-[11px] text-muted-foreground">Código do erro: {error.digest}</p>}
      </div>
      <button
        type="button"
        disabled={tentando}
        // reset sozinho só redesenha o que já veio: o refresh busca a página de novo no servidor.
        onClick={() => start(() => { router.refresh(); reset() })}
        className={btnGhost}
      >
        {tentando ? 'Tentando…' : 'Tentar novamente'}
      </button>
    </main>
  )
}
