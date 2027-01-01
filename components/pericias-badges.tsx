import { ATRIBUTO_NOME, PERICIAS, type Atributo, type PericiaInfo } from '@/lib/ficha-rules'
import { cn } from '@/lib/utils'

const ATRIBUTO_EXTENSO: Record<Atributo, string> = { agi: 'Agilidade', for: 'Força', int: 'Intelecto', pre: 'Presença', vig: 'Vigor' }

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

/** A frase com a sigla do atributo-base ao lado de cada perícia; o que não é perícia ("ou", "à escolha…") fica como veio. */
export function PericiasTexto({ frases, semSigla = false }: { frases: string[] | null; semSigla?: boolean }) {
  if (!frases?.length) return <>—</>
  const frase = frases.join(', ')
  const trechos = frase.replace(/\.\s*$/, '').split(SEPARADORES).filter(Boolean)

  return (
    <span title={frase} className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
      {trechos.map((t, i) => {
        const p = periciaDe(t)
        const proximo = trechos[i + 1]
        const virgula = proximo !== undefined && t !== 'ou' && !/^ou\b/.test(proximo)
        return (
          <span key={i} className={cn(p && 'whitespace-nowrap')}>
            {t}
            {p && !semSigla && <>{' '}<abbr title={ATRIBUTO_EXTENSO[p.atributo]} className="text-[11px] font-semibold text-muted-foreground no-underline">{ATRIBUTO_NOME[p.atributo]}</abbr></>}
            {virgula && ','}
          </span>
        )
      })}
    </span>
  )
}
