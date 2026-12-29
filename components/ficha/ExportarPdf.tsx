'use client'

import { useState } from 'react'
import { useFicha } from './FichaContext'

export interface AvisoDeExportacao {
  erro: boolean
  texto: string
}

interface Props {
  jogador: string | null
  className: string
  rotulo?: string
  onAviso: (aviso: AvisoDeExportacao | null) => void
}

function baixar(bytes: Uint8Array, nome: string) {
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }))
  const link = document.createElement('a')
  link.href = url
  link.download = nome
  link.click()
  // Revogar na hora cancelaria o download em alguns navegadores.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

async function baixarModelo(): Promise<ArrayBuffer> {
  const res = await fetch('/modelo-ficha')
  // Sessão vencida: o middleware redireciona para o login e a resposta não é um PDF.
  if (!res.ok || !res.headers.get('content-type')?.includes('application/pdf')) {
    throw new Error('Não consegui baixar a ficha em branco. Entre de novo e tente outra vez.')
  }
  return res.arrayBuffer()
}

/** Baixa a ficha editável preenchida com os dados desta ficha. */
export default function ExportarPdf({ jogador, className, rotulo, onAviso }: Props) {
  const { ficha } = useFicha()
  const [gerando, setGerando] = useState(false)

  async function gerar() {
    onAviso(null)
    setGerando(true)
    try {
      // O pdf-lib só é baixado quando alguém exporta.
      const [{ preencherFichaPdf }, modelo] = await Promise.all([import('@/lib/exportar-pdf'), baixarModelo()])
      const { bytes, avisos } = await preencherFichaPdf(modelo, ficha, jogador)
      const nome = (ficha.nome ?? '').replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'sem nome'
      baixar(bytes, `Ficha - ${nome}.pdf`)
      onAviso({
        erro: false,
        texto: avisos.length ? `PDF gerado. Não couberam: ${avisos.join(', ')}.` : 'PDF gerado.',
      })
    } catch (error) {
      console.error('[ExportarPdf]', error instanceof Error ? error.message : String(error))
      onAviso({ erro: true, texto: error instanceof Error && error.message ? error.message : 'Não consegui gerar o PDF.' })
    } finally {
      setGerando(false)
    }
  }

  return (
    <button
      type="button"
      onClick={() => void gerar()}
      disabled={gerando}
      aria-busy={gerando}
      title="Imprimir: baixar a ficha preenchida em PDF"
      aria-label="Imprimir ficha"
      className={`${className} disabled:opacity-40`}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
        <rect x="6" y="14" width="12" height="8" />
      </svg>
      {rotulo}
    </button>
  )
}
