import { btnGhost } from '@/components/ui-classes'

/** O mestre libera um nível para o jogador subir, ou recolhe o que ele ainda não usou. */
export default function LiberarNivel({ subidas, pending, onMudar }: { subidas: number; pending: boolean; onMudar: (variacao: 1 | -1) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" disabled={pending} onClick={() => onMudar(1)} className={btnGhost}>
        Liberar nível
      </button>
      {subidas > 0 && (
        <button type="button" disabled={pending} onClick={() => onMudar(-1)} className={btnGhost}>
          Recolher
        </button>
      )}
      <span role="status" className="text-sm text-muted-foreground">
        {subidas === 0 ? 'Nenhum liberado' : subidas === 1 ? '1 liberado' : `${subidas} liberados`}
      </span>
    </div>
  )
}
