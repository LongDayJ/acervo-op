'use client'

export default function BotaoImprimir() {
  return (
    <button type="button" onClick={() => window.print()} className="min-h-8 rounded border border-border px-3 py-1.5 text-sm hover:bg-accent print:hidden">
      Imprimir
    </button>
  )
}
