'use client'

import { useConfirmacao } from '@/components/ConfirmDialog'
import { useId, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { clonarFicha } from '@/actions/fichas'
import type { CampanhaResumo } from '@/lib/types'
import { btnDanger, btnGhost, inputCls } from '@/components/ui-classes'
import { estadoDaFicha } from '@/lib/ficha-rules'
import FichaAvatarImg from '../FichaAvatarImg'
import { CortadorImagem } from '@/components/cortador-imagem'
import { EditorMarkdown } from '@/components/editor-markdown'
import { MarkdownText } from '@/components/markdown-text'
import { useAvatar } from '../AvatarContext'
import { useFicha } from '../FichaContext'

/** Limite da foto original: o corte gera uma imagem pequena para envio. */
const MAX_ORIGINAL_BYTES = 15 * 1024 * 1024
const TIPOS_ACEITOS = ['image/jpeg', 'image/png', 'image/webp']

interface Props {
  ehDono: boolean
  podeEditar: boolean
  campanhas: CampanhaResumo[]
}

async function mensagemDeErro(res: Response): Promise<string> {
  const corpo: unknown = await res.json().catch(() => null)
  if (corpo && typeof corpo === 'object' && 'message' in corpo) {
    const { message } = corpo as { message: unknown }
    if (typeof message === 'string') return message
  }
  return `Erro ${res.status}`
}

export default function AparenciaSection({ ehDono, podeEditar, campanhas }: Props) {
  const { pedir, dialogo } = useConfirmacao()
  const { ficha, update } = useFicha()
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  // O bloco é montado em duas posições (uma escondida por CSS); o id do campo de arquivo não pode repetir.
  const uploadId = useId()

  const { temAvatar, versao, setTemAvatar } = useAvatar()
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [destino, setDestino] = useState('')
  const [paraCortar, setParaCortar] = useState<File | null>(null)

  const campanhaAtual = campanhas.find((c) => c.id === ficha.campanhaId) ?? null

  function escolher(arquivo: File) {
    setErro(null)
    // Permite escolher o mesmo arquivo de novo depois de cancelar.
    if (inputRef.current) inputRef.current.value = ''
    if (!TIPOS_ACEITOS.includes(arquivo.type)) return setErro('Use uma imagem JPEG, PNG ou WebP.')
    if (arquivo.size > MAX_ORIGINAL_BYTES) return setErro('A imagem passa de 15 MB.')
    setParaCortar(arquivo)
  }

  async function enviar(arquivo: File) {
    setParaCortar(null)
    setErro(null)
    const form = new FormData()
    form.append('file', arquivo)

    setOcupado(true)
    try {
      const res = await fetch(`/api/fichas/${ficha.id}/avatar`, { method: 'PUT', body: form })
      if (!res.ok) return setErro(await mensagemDeErro(res))
      setTemAvatar(true)
    } catch {
      setErro('Falha de conexão ao enviar a imagem.')
    } finally {
      setOcupado(false)
    }
  }

  async function remover() {
    setErro(null)
    setOcupado(true)
    try {
      const res = await fetch(`/api/fichas/${ficha.id}/avatar`, { method: 'DELETE' })
      if (!res.ok) return setErro(await mensagemDeErro(res))
      setTemAvatar(false)
    } catch {
      setErro('Falha de conexão ao remover a imagem.')
    } finally {
      setOcupado(false)
    }
  }

  async function copiarParaCampanha() {
    if (!destino) return
    setErro(null)
    setOcupado(true)
    const res = await clonarFicha(ficha.id, Number(destino))
    setOcupado(false)
    if (!res.ok) return setErro(res.error)
    router.push(`/fichas/${res.data.id}`)
  }

  return (
    <section className="space-y-4">
      {paraCortar && <CortadorImagem arquivo={paraCortar} onCancelar={() => setParaCortar(null)} onConcluir={(f) => void enviar(f)} />}
      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="flex shrink-0 flex-col items-start gap-2">
          {podeEditar ? (
            // A própria imagem é o botão de enviar: clicar nela abre o seletor de arquivo.
            <div className="group relative">
              <FichaAvatarImg fichaId={ficha.id} temAvatar={temAvatar} nome={ficha.nome} size={128} version={versao} estado={estadoDaFicha(ficha)} />
              <input
                ref={inputRef}
                type="file"
                accept={TIPOS_ACEITOS.join(',')}
                className="peer sr-only"
                id={uploadId}
                disabled={ocupado}
                onChange={(e) => {
                  const arquivo = e.target.files?.[0]
                  if (arquivo) escolher(arquivo)
                }}
              />
              <label
                htmlFor={uploadId}
                title={temAvatar ? 'Trocar imagem' : 'Enviar imagem'}
                className={`absolute inset-0 flex cursor-pointer items-end justify-center rounded bg-black/55 pb-2 text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 peer-focus-visible:opacity-100 peer-focus-visible:ring-2 peer-focus-visible:ring-ring ${
                  ocupado ? 'pointer-events-none !opacity-100' : ''
                }`}
              >
                {ocupado ? 'Enviando…' : temAvatar ? 'Trocar imagem' : 'Enviar imagem'}
              </label>
              {/* Dica sempre visível (telas de toque não têm hover). */}
              {!ocupado && (
                <span aria-hidden="true" className="pointer-events-none absolute bottom-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white">
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                    <circle cx="12" cy="13" r="3.5" />
                  </svg>
                </span>
              )}
            </div>
          ) : (
            <FichaAvatarImg fichaId={ficha.id} temAvatar={temAvatar} nome={ficha.nome} size={128} version={versao} estado={estadoDaFicha(ficha)} />
          )}
          {podeEditar && temAvatar && (
            <button type="button" disabled={ocupado} onClick={() => pedir({ titulo: 'Remover a imagem do personagem?', confirmar: 'Remover', perigo: true, aoConfirmar: () => void remover() })} className={`${btnDanger} text-xs`}>
              Remover
            </button>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase leading-none tracking-wider text-muted-foreground">Aparência</span>
          {podeEditar ? (
            <EditorMarkdown
              rotulo="Aparência"
              valor={ficha.aparenciaTexto ?? ''}
              onChange={(v) => update({ aparenciaTexto: v })}
              maxLength={5000}
              dica="Descrição física do personagem. É o que os outros jogadores da campanha enxergam."
              className="min-h-48 flex-1"
            />
          ) : (
            <MarkdownText text={ficha.aparenciaTexto ?? ''} quebras />
          )}
        </div>
      </div>

      {erro && (
        <p role="alert" className="rounded border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {erro}
        </p>
      )}

      <div className="space-y-3 border-t border-border pt-3 text-sm">
        <p className="text-muted-foreground">
          {campanhaAtual ? (
            <>
              Ficha da campanha{' '}
              <Link href={`/campanhas/${campanhaAtual.id}`} className="text-primary hover:underline">
                {campanhaAtual.nome}
              </Link>
              .
            </>
          ) : ficha.campanhaId ? (
            <>
              Ficha da{' '}
              <Link href={`/campanhas/${ficha.campanhaId}`} className="text-primary hover:underline">
                campanha
              </Link>
              .
            </>
          ) : (
            'Ficha avulsa, sem campanha.'
          )}
        </p>

        {ehDono && ficha.campanhaId !== null && (
          <label className="flex items-start gap-2 text-foreground">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={ficha.mestrePodeEditar}
              onChange={(e) => update({ mestrePodeEditar: e.target.checked })}
            />
            <span>
              Permitir que o mestre da campanha edite esta ficha
              <span className="block text-xs text-muted-foreground">
                O mestre sempre pode ler a ficha. Desmarcado, ele não consegue alterar nada.
              </span>
            </span>
          </label>
        )}

        {ehDono && campanhas.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={destino}
              onChange={(e) => setDestino(e.target.value)}
              className={inputCls}
              aria-label="Campanha de destino"
            >
              <option value="">Copiar para a campanha…</option>
              {campanhas
                .filter((c) => c.id !== ficha.campanhaId)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
            </select>
            <button type="button" disabled={ocupado || !destino} onClick={copiarParaCampanha} className={btnGhost}>
              Copiar
            </button>
          </div>
        )}
      </div>
      {dialogo}
    </section>
  )
}
