'use client'

import { Bold, Heading2, Italic, List, type LucideIcon } from 'lucide-react'
import { useRef, useState } from 'react'
import { MarkdownText } from '@/components/markdown-text'
import { cn } from '@/lib/utils'

interface Props {
  valor: string
  onChange: (valor: string) => void
  rotulo: string
  dica?: string
  maxLength: number
  className?: string
}

/**
 * Caixa de texto com barra de formatação e prévia, no mesmo Markdown que o MarkdownText entende.
 * Com largura sobrando (container a partir de 48rem) a prévia fica ao lado; senão, em abas.
 */
export function EditorMarkdown({ valor, onChange, rotulo, dica, maxLength, className }: Props) {
  const campo = useRef<HTMLTextAreaElement>(null)
  const [previa, setPrevia] = useState(false)

  /** Troca o trecho [inicio, fim) e deixa selecionado o que interessa continuar editando. */
  function trocar(inicio: number, fim: number, texto: string, selecao: [number, number]) {
    const novo = valor.slice(0, inicio) + texto + valor.slice(fim)
    if (novo.length > maxLength) return
    onChange(novo)
    // A seleção só pode voltar depois que o React gravar o novo valor.
    requestAnimationFrame(() => {
      campo.current?.focus()
      campo.current?.setSelectionRange(...selecao)
    })
  }

  function envolver(marca: string) {
    const el = campo.current
    if (!el) return
    const { selectionStart: i, selectionEnd: f } = el
    const trecho = valor.slice(i, f) || 'texto'
    trocar(i, f, `${marca}${trecho}${marca}`, [i + marca.length, i + marca.length + trecho.length])
  }

  function prefixarLinhas(prefixo: string) {
    const el = campo.current
    if (!el) return
    const inicio = valor.lastIndexOf('\n', el.selectionStart - 1) + 1
    const depois = valor.indexOf('\n', el.selectionEnd)
    const fim = depois === -1 ? valor.length : depois
    const linhas = valor.slice(inicio, fim).split('\n')
    // Clicar de novo tira o prefixo.
    const tirar = linhas.every((l) => l.startsWith(prefixo))
    const texto = linhas.map((l) => (tirar ? l.slice(prefixo.length) : prefixo + l)).join('\n')
    trocar(inicio, fim, texto, [inicio + texto.length, inicio + texto.length])
  }

  const botoes: { nome: string; Icone: LucideIcon; acao: () => void }[] = [
    { nome: 'Negrito (Ctrl+B)', Icone: Bold, acao: () => envolver('**') },
    { nome: 'Itálico (Ctrl+I)', Icone: Italic, acao: () => envolver('*') },
    { nome: 'Título', Icone: Heading2, acao: () => prefixarLinhas('## ') },
    { nome: 'Lista', Icone: List, acao: () => prefixarLinhas('- ') },
  ]

  return (
    <div className={cn('@container flex min-h-64 flex-col overflow-hidden rounded border border-border bg-background focus-within:border-primary', className)}>
      <div className="flex flex-wrap items-center gap-1 border-b border-border px-2 py-1.5">
        {botoes.map(({ nome, Icone, acao }) => (
          <button key={nome} type="button" onClick={() => {
            setPrevia(false)
            acao()
          }} title={nome} aria-label={nome} className="flex h-8 w-8 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Icone aria-hidden="true" className="h-4 w-4" />
          </button>
        ))}
        <div className="ml-auto flex gap-1 @3xl:hidden">
          {[false, true].map((modo) => (
            <button key={String(modo)} type="button" aria-pressed={previa === modo} onClick={() => setPrevia(modo)} className={cn('rounded px-3 py-1 text-xs font-medium', previa === modo ? 'bg-primary/15 text-primary-forte' : 'text-muted-foreground hover:bg-accent')}>
              {modo ? 'Prévia' : 'Escrever'}
            </button>
          ))}
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col @3xl:flex-row">
        <textarea
          ref={campo}
          value={valor}
          maxLength={maxLength}
          aria-label={rotulo}
          placeholder={dica}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (!(e.ctrlKey || e.metaKey)) return
            const tecla = e.key.toLowerCase()
            if (tecla !== 'b' && tecla !== 'i') return
            e.preventDefault()
            envolver(tecla === 'b' ? '**' : '*')
          }}
          className={cn('w-full min-w-0 flex-1 resize-none bg-transparent px-3 py-2 text-base leading-relaxed text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring', previa && 'hidden @3xl:block')}
        />
        <section aria-label="Prévia" className={cn('relative min-h-0 min-w-0 flex-1 @3xl:block @3xl:border-l @3xl:border-border', !previa && 'hidden')}>
          {/* Fora do fluxo quando ao lado: texto longo rola aqui sem esticar a caixa. */}
          <div className="h-full overflow-y-auto px-3 py-2 @3xl:absolute @3xl:inset-0">
            <p aria-hidden="true" className="mb-1 hidden text-xs font-semibold uppercase tracking-wide text-muted-foreground @3xl:block">
              Prévia
            </p>
            {valor.trim() ? <MarkdownText text={valor} quebras /> : <p className="text-sm text-muted-foreground">Nada para mostrar ainda.</p>}
          </div>
        </section>
      </div>
    </div>
  )
}
