import { MarkdownText } from '@/components/markdown-text'
import Link from 'next/link'
import type { FichaReduzida } from '@/lib/types'
import { cardCls } from '@/components/ui-classes'
import FichaAvatarImg from './FichaAvatarImg'

/** O que um colega de campanha enxerga: nome e aparencia. Atributos e perícias nao saem da API. */
export default function FichaReduzidaView({ ficha }: { ficha: FichaReduzida }) {
  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <Link href="/campanhas" className="text-xs text-muted-foreground hover:text-foreground">
        ← Campanhas
      </Link>
      <div className={`${cardCls} mt-2 flex flex-col gap-4 sm:flex-row`}>
        <FichaAvatarImg fichaId={ficha.id} temAvatar={ficha.temAvatar} nome={ficha.nome} size={160} />
        <div className="min-w-0 space-y-2">
          <h1 className="text-2xl font-bold text-foreground">{ficha.nome ?? 'Sem nome'}</h1>
          {ficha.aparenciaTexto ? (
            <MarkdownText text={ficha.aparenciaTexto} quebras />
          ) : (
            <p className="text-sm text-muted-foreground">Sem descrição de aparência.</p>
          )}
          <p className="text-xs text-muted-foreground">
            Você vê apenas o nome e a aparência das fichas dos outros jogadores.
          </p>
        </div>
      </div>
    </main>
  )
}
