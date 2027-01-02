'use client'

import { cn, comQuebras } from '@/lib/utils'

/**
 * Renderer Markdown minimalista — suporta **negrito**, *itálico*, "## título", listas com "- " e parágrafos.
 * Sem dependências externas e sem HTML cru: o texto do usuário nunca vira marcação.
 */
export function MarkdownText({ text, className, quebras }: { text: string; className?: string; quebras?: boolean }) {
  const paragraphs = comQuebras(text).split('\n\n')

  return (
    <div className={cn('space-y-2', className)}>
      {paragraphs.flatMap((para, i) =>
        emBlocos(para.trim()).map((bloco, j) => {
          const chave = `${i}-${j}`
          if (bloco.tipo === 'titulo') {
            return (
              <h4 key={chave} className="text-sm font-bold text-foreground dark:text-slate-100">
                <InlineMarkdown text={bloco.linhas[0]} />
              </h4>
            )
          }
          if (bloco.tipo === 'lista') {
            return (
              <ul key={chave} className="list-disc space-y-0.5 pl-5 text-[13px] leading-relaxed text-foreground/90 dark:text-slate-100">
                {bloco.linhas.map((linha, k) => (
                  <li key={k}>
                    <InlineMarkdown text={linha} />
                  </li>
                ))}
              </ul>
            )
          }
          return (
            <p key={chave} className={cn('text-[13px] leading-relaxed text-foreground/90 dark:text-slate-100', quebras && 'whitespace-pre-line')}>
              <InlineMarkdown text={bloco.linhas.join('\n')} />
            </p>
          )
        }),
      )}
    </div>
  )
}

interface Bloco {
  tipo: 'texto' | 'titulo' | 'lista'
  linhas: string[]
}

/** Agrupa as linhas de um parágrafo: itens de lista seguidos viram uma lista só. */
function emBlocos(paragrafo: string): Bloco[] {
  const blocos: Bloco[] = []
  for (const linha of paragrafo.split('\n')) {
    const titulo = /^#{1,6}\s+(.*)$/.exec(linha)
    const item = /^\s*-\s+(.*)$/.exec(linha)
    const tipo: Bloco['tipo'] = titulo ? 'titulo' : item ? 'lista' : 'texto'
    const conteudo = titulo?.[1] ?? item?.[1] ?? linha
    const ultimo = blocos[blocos.length - 1]
    if (ultimo && ultimo.tipo === tipo && tipo !== 'titulo') ultimo.linhas.push(conteudo)
    else blocos.push({ tipo, linhas: [conteudo] })
  }
  return blocos
}

function InlineMarkdown({ text }: { text: string }) {
  // Processa **negrito** e *itálico* em ordem
  const parts: React.ReactNode[] = []
  const regex = /(\*\*(.+?)\*\*|\*(.+?)\*)/g
  let last = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index))
    if (match[2]) {
      parts.push(<strong key={match.index} className="font-semibold text-foreground dark:text-slate-100">{match[2]}</strong>)
    } else if (match[3]) {
      parts.push(<em key={match.index} className="italic">{match[3]}</em>)
    }
    last = match.index + match[0].length
  }
  if (last < text.length) parts.push(text.slice(last))

  return <>{parts}</>
}
