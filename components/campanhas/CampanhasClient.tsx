'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { criarCampanha, entrarCampanha } from '@/actions/campanhas'
import { btnGhost, btnPrimary, cardCls, inputCls } from '@/components/ui-classes'

/** Aceita o codigo puro ou o link completo de convite. */
function extrairCodigo(valor: string): string {
  const texto = valor.trim()
  const match = texto.match(/\/convite\/([A-Za-z0-9_-]+)\/?$/)
  return match ? match[1] : texto
}

export default function CampanhasClient() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [nome, setNome] = useState('')
  const [descricao, setDescricao] = useState('')
  const [codigo, setCodigo] = useState('')
  const [erro, setErro] = useState<string | null>(null)

  function handleCriar(e: React.FormEvent) {
    e.preventDefault()
    setErro(null)
    startTransition(async () => {
      const res = await criarCampanha(nome.trim(), descricao.trim())
      if (!res.ok) return setErro(res.error)
      router.push(`/campanhas/${res.data.codigo}`)
    })
  }

  function handleEntrar(e: React.FormEvent) {
    e.preventDefault()
    setErro(null)
    startTransition(async () => {
      const res = await entrarCampanha(extrairCodigo(codigo))
      if (!res.ok) return setErro(res.error)
      router.push(`/campanhas/${res.data.codigo}`)
    })
  }

  return (
    <div className="space-y-3">
      {erro && (
        <p role="alert" className="rounded border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {erro}
        </p>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        <form onSubmit={handleCriar} className={`${cardCls} space-y-2`}>
          <h2 className="text-sm font-semibold text-foreground">Criar campanha</h2>
          <p className="text-xs text-muted-foreground">Quem cria vira o mestre.</p>
          <label className="block text-xs text-muted-foreground">
            Nome
            <input
              required
              maxLength={255}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Sobrevivendo ao Medo"
              className={`${inputCls} mt-1 w-full`}
            />
          </label>
          <label className="block text-xs text-muted-foreground">
            Descrição (opcional)
            <textarea
              maxLength={5000}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              rows={2}
              className={`${inputCls} mt-1 w-full resize-y`}
            />
          </label>
          <button type="submit" disabled={pending || !nome.trim()} className={btnPrimary}>
            {pending ? 'Criando…' : 'Criar campanha'}
          </button>
        </form>

        <form onSubmit={handleEntrar} className={`${cardCls} space-y-2`}>
          <h2 className="text-sm font-semibold text-foreground">Entrar com convite</h2>
          <p className="text-xs text-muted-foreground">Cole o código ou o link que o mestre enviou.</p>
          <label className="block text-xs text-muted-foreground">
            Código ou link
            <input
              required
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              placeholder="Cole aqui"
              autoComplete="off"
              className={`${inputCls} mt-1 w-full`}
            />
          </label>
          <button type="submit" disabled={pending || !codigo.trim()} className={btnGhost}>
            {pending ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  )
}
