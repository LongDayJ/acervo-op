'use client'

import { startTransition, useActionState, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Circle, Loader2 } from 'lucide-react'
import { changePasswordAction } from '@/app/change-password/actions'
import { btnPrimary, inputCls } from '@/components/ui-classes'
import { TAMANHO_MINIMO, avaliarSenha } from '@/lib/senha'
import { cn } from '@/lib/utils'

const COR_NIVEL = ['', 'bg-red-500', 'bg-amber-500', 'bg-lime-500', 'bg-green-500']

/** `pedirAtual` é falso só na troca obrigatória do primeiro acesso; a API valida de novo. */
export function TrocaSenhaForm({ pedirAtual }: { pedirAtual: boolean }) {
  const router = useRouter()
  const [state, action, pending] = useActionState(changePasswordAction, null)
  const [senha, setSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const forca = avaliarSenha(senha)
  const diferentes = confirmacao.length > 0 && confirmacao !== senha

  useEffect(() => {
    if (state && 'success' in state) router.push('/?changed=1')
  }, [state, router])

  return (
    // onSubmit em vez de action: o React não limpa os campos quando a API devolve erro.
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const dados = new FormData(e.currentTarget)
        startTransition(() => action(dados))
      }}
      className="space-y-4"
    >
      {pedirAtual && (
        <div className="space-y-1.5">
          <label htmlFor="currentPassword" className="text-xs font-medium text-foreground/80">Senha atual</label>
          <input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required className={`${inputCls} w-full`} />
        </div>
      )}

      <div className="space-y-1.5">
        <label htmlFor="newPassword" className="text-xs font-medium text-foreground/80">Nova senha</label>
        <input id="newPassword" name="newPassword" type="password" autoComplete="new-password" required minLength={TAMANHO_MINIMO} value={senha} onChange={(e) => setSenha(e.target.value)} aria-describedby="forca-senha" placeholder={`Mínimo ${TAMANHO_MINIMO} caracteres`} className={`${inputCls} w-full`} />
        <div aria-hidden="true" className="grid grid-cols-4 gap-1">
          {[1, 2, 3, 4].map((n) => (
            <span key={n} className={cn('h-1.5 rounded-full transition-colors', n <= forca.nivel ? COR_NIVEL[forca.nivel] : 'bg-muted-foreground/20')} />
          ))}
        </div>
        <div id="forca-senha" aria-live="polite" className="min-h-4 text-xs text-muted-foreground">
          {forca.nivel > 0 && (
            <p>
              Força: <span className="font-semibold text-foreground">{forca.rotulo}</span>
            </p>
          )}

        </div>
        <ul aria-label="Requisitos da senha" className="grid gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
          {forca.requisitos.map((r) => (
            <li key={r.texto} className={cn('flex items-center gap-2', r.ok ? 'text-foreground' : 'text-muted-foreground')}>
              {r.ok ? <Check aria-hidden="true" className="h-3.5 w-3.5 text-green-500" /> : <Circle aria-hidden="true" className="h-3.5 w-3.5" />}
              {r.texto}
              {r.obrigatorio && ' (obrigatório)'}
              <span className="sr-only">{r.ok ? ': atendido' : ': pendente'}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="confirm" className="text-xs font-medium text-foreground/80">Confirmar senha</label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" required value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} aria-invalid={diferentes} placeholder="Repita a senha" className={`${inputCls} w-full`} />
        {diferentes && <p className="text-xs text-destructive">As senhas não coincidem.</p>}
      </div>

      {state && 'error' in state && (
        <p role="alert" className="rounded border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">{state.error}</p>
      )}

      <button type="submit" disabled={pending} className={`${btnPrimary} w-full justify-center gap-2`}>
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        {pending ? 'Salvando…' : 'Salvar nova senha'}
      </button>
      <p className="text-center text-xs text-muted-foreground">Após salvar, você será desconectado e fará login novamente.</p>
    </form>
  )
}
