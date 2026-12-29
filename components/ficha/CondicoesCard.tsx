'use client'

import { useEffect, useState } from 'react'
import { inputCls } from '../ui-classes'

// Sugestões para digitar mais rápido; o campo aceita qualquer texto (efeitos de itens, rituais etc.).
const SUGESTOES = [
  'Abalado', 'Agarrado', 'Alquebrado', 'Apavorado', 'Atordoado', 'Caído', 'Cego', 'Confuso', 'Debilitado',
  'Desprevenido', 'Doente', 'Em chamas', 'Enjoado', 'Enredado', 'Envenenado', 'Esmorecido', 'Exausto',
  'Fascinado', 'Fatigado', 'Fraco', 'Frustrado', 'Imóvel', 'Indefeso', 'Lento', 'Ofuscado', 'Paralisado',
  'Pasmo', 'Petrificado', 'Sangrando', 'Surdo', 'Surpreendido', 'Vulnerável',
]

const MAX_CONDICOES = 30
const MAX_TEXTO = 40

/**
 * Condições e efeitos ativos. Ficam só neste navegador, por ficha (como os modificadores),
 * porque são estados de cena e não fazem parte do personagem salvo.
 */
export default function CondicoesCard({ fichaId }: { fichaId: number }) {
  const chave = `ficha-condicoes-${fichaId}`
  const [lista, setLista] = useState<string[]>([])
  const [texto, setTexto] = useState('')
  const [carregado, setCarregado] = useState(false)

  useEffect(() => {
    try {
      const bruto = localStorage.getItem(chave)
      const dados: unknown = bruto ? JSON.parse(bruto) : []
      if (Array.isArray(dados)) {
        setLista(dados.filter((d): d is string => typeof d === 'string').slice(0, MAX_CONDICOES))
      }
    } catch {
      /* armazenamento indisponível ou JSON inválido: começa vazio */
    }
    setCarregado(true)
  }, [chave])

  useEffect(() => {
    if (!carregado) return
    try {
      localStorage.setItem(chave, JSON.stringify(lista))
    } catch {
      /* ignore */
    }
  }, [lista, carregado, chave])

  function adicionar(e: React.FormEvent) {
    e.preventDefault()
    const nome = texto.trim().slice(0, MAX_TEXTO)
    if (!nome) return
    setTexto('')
    setLista((atual) =>
      atual.length >= MAX_CONDICOES || atual.some((c) => c.toLowerCase() === nome.toLowerCase()) ? atual : [...atual, nome],
    )
  }

  return (
    <section className="space-y-2" aria-label="Condições e efeitos">
      <h3 className="text-xs font-bold uppercase tracking-wider text-foreground dark:text-slate-100">Condições e efeitos</h3>
      {lista.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {lista.map((c) => (
            <li key={c} className="flex items-center gap-1 border border-border bg-muted px-2 py-0.5 text-xs text-foreground">
              {c}
              <button
                type="button"
                onClick={() => setLista((atual) => atual.filter((x) => x !== c))}
                aria-label={`Remover condição ${c}`}
                className="flex h-5 w-5 items-center justify-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={adicionar} className="flex gap-2">
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          list="sugestoes-condicoes"
          maxLength={MAX_TEXTO}
          placeholder="Adicionar condição…"
          aria-label="Nova condição ou efeito"
          className={`${inputCls} min-w-0 flex-1`}
        />
        <datalist id="sugestoes-condicoes">
          {SUGESTOES.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <button
          type="submit"
          className="min-h-10 shrink-0 border border-border px-3 text-sm text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          +
        </button>
      </form>
    </section>
  )
}
