import { inputCls } from '@/components/ui-classes'

interface Props {
  rotulo: string
  valor: string
  onChange: (valor: string) => void
  linhas?: number
  dica?: string
  maxLength?: number
  desabilitado?: boolean
  className?: string
}

/** Campo de texto longo da ficha: rótulo em caixa alta em cima e caixa de texto igual em todas as abas. */
export default function CampoTexto({ rotulo, valor, onChange, linhas = 4, dica, maxLength, desabilitado, className = '' }: Props) {
  return (
    <label className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <span className="text-[11px] font-semibold uppercase leading-none tracking-wider text-foreground dark:text-slate-100">{rotulo}</span>
      <textarea
        rows={linhas}
        maxLength={maxLength}
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        placeholder={dica}
        disabled={desabilitado}
        className={`${inputCls} w-full resize-y`}
      />
    </label>
  )
}
