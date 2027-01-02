'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ExternalLink, X } from 'lucide-react'
import { btnGhost } from '@/components/ui-classes'
import { rotaDaConsulta, type Consulta } from '@/lib/consulta'

// Os cartões do acervo só entram no pacote quando alguém consulta.
const FichaDaConsulta = dynamic(() => import('@/components/ficha-da-consulta').then((m) => m.FichaDaConsulta), {
  loading: () => <p className="text-sm text-muted-foreground">Carregando...</p>,
})

/**
 * Resultado da busca por cima da tela atual. Quem abre põe um lugar no histórico (`pushState`):
 * assim o voltar do celular fecha o painel, não a ficha.
 */
export function PainelDeConsulta({ nome, href, onFechar }: { nome: string; href: string; onFechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const botaoFechar = useRef<HTMLButtonElement>(null)
  const [consulta, setConsulta] = useState<Consulta | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const fechar = useRef(onFechar)
  fechar.current = onFechar

  const carregar = useCallback(async () => {
    const rota = rotaDaConsulta(href)
    setErro(null)
    try {
      const res = rota ? await fetch(rota) : null
      if (res?.status === 401) return setErro('Sua sessão acabou. Entre de novo para consultar.')
      if (!res?.ok) throw new Error(`${rota} retornou ${res?.status}`)
      setConsulta((await res.json()) as Consulta)
    } catch (err) {
      console.error('[PainelDeConsulta] falha ao carregar:', err)
      setErro('Não foi possível carregar.')
    }
  }, [href])

  useEffect(() => void carregar(), [carregar])

  useEffect(() => {
    const el = ref.current
    if (el && !el.open) el.showModal()
    // O navegador focaria o primeiro link, que sai da tela.
    botaoFechar.current?.focus()
    const voltou = () => fechar.current()
    window.addEventListener('popstate', voltou)
    return () => window.removeEventListener('popstate', voltou)
  }, [])

  return createPortal(
    <dialog
      ref={ref}
      // O voltar tira o lugar do histórico e é ele que fecha de vez.
      onClose={() => window.history.back()}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close()
      }}
      aria-label={nome}
      className="ml-auto mr-0 mt-auto mb-0 h-[92dvh] max-h-none w-full max-w-none flex-col overflow-hidden rounded-t-lg border border-border bg-background text-foreground backdrop:bg-black/60 open:flex sm:my-0 sm:h-dvh sm:w-[min(44rem,80vw)] sm:rounded-none"
    >
      <header className="flex items-center gap-2 border-b border-border bg-card py-1 pl-4 pr-1">
        <p className="min-w-0 flex-1 truncate text-sm font-semibold">{nome}</p>
        <a href={href} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-1.5 rounded px-2 text-xs font-medium text-primary hover:underline focus-visible:-outline-offset-2">
          <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
          Abrir no acervo
        </a>
        <button
          ref={botaoFechar}
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Fechar consulta"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:-outline-offset-2"
        >
          <X aria-hidden="true" className="h-5 w-5" />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4">
        {erro ? (
          <div role="alert" className="flex flex-col items-start gap-3 text-sm">
            {erro}
            <button type="button" className={btnGhost} onClick={() => void carregar()}>
              Tentar novamente
            </button>
          </div>
        ) : consulta ? (
          <FichaDaConsulta consulta={consulta} />
        ) : (
          <p role="status" className="text-sm text-muted-foreground">Carregando...</p>
        )}
      </div>
    </dialog>,
    document.body,
  )
}
