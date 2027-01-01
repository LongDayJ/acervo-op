'use client'

import { useActionState, useEffect, useState, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { X } from 'lucide-react'
import { loginAction } from '@/app/login/actions'
import { cn } from '@/lib/utils'

interface LoginModalProps {
  open: boolean
  onClose: () => void
}

function ModalContent({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const [state, action, pending] = useActionState(loginAction, null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)

  // <dialog> nativo: prende o foco, fecha no Esc e devolve o foco a quem abriu.
  useEffect(() => {
    const el = dialogRef.current
    if (el && !el.open) el.showModal()
    emailRef.current?.focus()
  }, [])

  // Fecha e refresca a sessão após login com sucesso
  useEffect(() => {
    if (state && 'success' in state) {
      router.refresh()
      dialogRef.current?.close()
    }
  }, [state, router])

  const errorMsg = state && 'error' in state ? state.error : null

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        // clique no fundo escurecido fecha
        if (e.target === dialogRef.current) dialogRef.current?.close()
      }}
      aria-labelledby="login-titulo"
      className="m-auto w-[min(24rem,calc(100vw-2rem))] rounded-xl border border-border bg-card p-0 text-foreground shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      {/* Header do modal */}
      <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-border/50">
        <div>
          <h2 id="login-titulo" className="text-[15px] font-semibold text-foreground tracking-tight">
            Entrar
          </h2>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Acesse sua conta para continuar
          </p>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="-mr-2 flex items-center justify-center w-10 h-10 rounded-md
            text-muted-foreground hover:text-foreground hover:bg-accent
            transition-colors"
          aria-label="Fechar"
        >
          <X aria-hidden="true" className="w-4 h-4" />
        </button>
      </div>

      {/* Formulário */}
      <form action={action} className="px-6 py-5 space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="modal-email" className="text-xs font-medium text-foreground/80">
            E-mail
          </label>
          <input
            ref={emailRef}
            id="modal-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className={cn(
              'w-full h-9 px-3 rounded-md text-sm transition-colors',
              'bg-background/60 border border-border text-foreground',
              'placeholder:text-muted-foreground/50',
              'focus:outline-none focus:ring-1 focus:ring-primary/60 focus:border-primary/60'
            )}
            placeholder="seu@email.com"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="modal-password" className="text-xs font-medium text-foreground/80">
            Senha
          </label>
          <input
            id="modal-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className={cn(
              'w-full h-9 px-3 rounded-md text-sm transition-colors',
              'bg-background/60 border border-border text-foreground',
              'placeholder:text-muted-foreground/50',
              'focus:outline-none focus:ring-1 focus:ring-primary/60 focus:border-primary/60'
            )}
            placeholder="••••••••"
          />
        </div>

        {errorMsg && (
          <p role="alert" className="text-xs text-destructive bg-destructive/10 border border-destructive/50 rounded px-3 py-2">
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full h-9 rounded-md bg-primary text-sm font-medium text-primary-foreground
            hover:bg-primary/90 active:bg-primary/80 disabled:opacity-50
            transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          {pending ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </dialog>
  )
}

export function LoginModal({ open, onClose }: LoginModalProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted || !open) return null

  return createPortal(<ModalContent onClose={onClose} />, document.body)
}
