import { KeyRound } from 'lucide-react'
import { getSession } from '@/lib/session'
import { TrocaSenhaForm } from '@/components/troca-senha-form'
import { cardCls } from '@/components/ui-classes'

export const metadata = { title: 'Trocar senha' }

/** Usada na troca obrigatória do primeiro acesso; fora dela, a troca fica no perfil. */
export default async function ChangePasswordPage() {
  const session = await getSession()

  return (
    <main className="flex min-h-[60vh] items-center justify-center px-4">
      <section className={`${cardCls} w-full max-w-sm space-y-4`}>
        <div>
          <h1 className="flex items-center gap-2 text-[15px] font-semibold text-foreground">
            <KeyRound className="h-4 w-4 text-primary" /> Trocar senha
          </h1>
          <p className="text-xs text-muted-foreground">Defina uma nova senha para continuar acessando o sistema.</p>
        </div>
        <TrocaSenhaForm pedirAtual={!session?.mustChangePassword} />
      </section>
    </main>
  )
}
