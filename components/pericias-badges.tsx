import { ATRIBUTO_NOME, PERICIAS, type Atributo, type PericiaInfo } from '@/lib/ficha-rules'
import { cn } from '@/lib/utils'

export const CORES_ATRIBUTO: Record<Atributo, string> = {
  agi: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  for: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
  int: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  pre: 'bg-purple-500/15 text-purple-700 dark:text-purple-300',
  vig: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
}

/** Perícia no começo do trecho ("Profissão (cozinheiro)" é Profissão). */
export const periciaDe = (trecho: string): PericiaInfo | undefined =>
  PERICIAS.find((p) => trecho.trim().toLowerCase().startsWith(p.nome.toLowerCase()))

// Os dados trazem frases ("Acrobacia e Atletismo."); separa em perícias individuais.
// Só perícias reais entram no filtro; texto livre ("à escolha do mestre", "mais uma"…) é descartado.
export function periciasDaFrase(frases: string[] | null): string[] {
  const achadas = (frases ?? [])
    .filter((t) => !/elemento do ritual/i.test(t))
    .flatMap((t) => t.replace(/\([^)]*\)/g, '').split(/\s*(?:,|\be\b)\s*/))
    .map((p) => periciaDe(p)?.nome)
    .filter((p): p is string => !!p)
  return [...new Set(achadas)]
}

// Separa em vírgula, "e" e "ou" (que fica como texto), sem cortar o que está entre parênteses.
const SEPARADORES = /(?:\s*,\s*|\s+e\s+|\s+(?=ou\s)|(?<=\sou)\s+)(?![^(]*\))/

/** A frase em badges coloridas pelo atributo-base; o que não é perícia ("ou", "à escolha…") continua como texto. */
export function PericiasBadges({ frases }: { frases: string[] | null }) {
  if (!frases?.length) return <>—</>
  const frase = frases.join(', ')
  const trechos = frase.replace(/\.\s*$/, '').split(SEPARADORES).filter(Boolean)

  return (
    <span title={frase} className="flex flex-wrap items-center gap-1">
      {trechos.map((t, i) => {
        const p = periciaDe(t)
        if (!p) return <span key={i}>{t}</span>
        return (
          <span key={i} title={`${p.nome} · ${ATRIBUTO_NOME[p.atributo]}`} className={cn('whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-medium', CORES_ATRIBUTO[p.atributo])}>
            {t}
          </span>
        )
      })}
    </span>
  )
}
