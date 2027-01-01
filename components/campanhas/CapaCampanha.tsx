'use client'

import { useRef, useState } from 'react'
import { btnDanger, btnGhost } from '@/components/ui-classes'

/** Capa pequena ao lado do nome da campanha. Sem capa, não ocupa espaço; em tela estreita não aparece nem é baixada. */
export function CapaBanner({ campanhaId, temCapa, versao }: { campanhaId: number; temCapa: boolean; versao: number }) {
  const [falhou, setFalhou] = useState(false)
  if (!temCapa || falhou) return null
  return (
    // eslint-disable-next-line @next/next/no-img-element -- imagem autenticada via proxy, sem otimizador
    <img
      key={versao}
      src={`/api/campanhas/${campanhaId}/capa?v=${versao}`}
      alt=""
      width={1200}
      height={400}
      loading="lazy"
      className="aspect-[3/1] w-48 shrink-0 rounded border border-border object-cover max-lg:hidden"
      onError={() => setFalhou(true)}
    />
  )
}

interface EditorProps {
  campanhaId: number
  temCapa: boolean
  onMudou: (temCapa: boolean) => void
}

/** Enviar, trocar ou remover a capa (só o mestre vê este bloco). */
export function CapaEditor({ campanhaId, temCapa, onMudou }: EditorProps) {
  const input = useRef<HTMLInputElement>(null)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function enviar(file: File) {
    setErro(null)
    setOcupado(true)
    try {
      const form = new FormData()
      form.append('file', file)
      const res = await fetch(`/api/campanhas/${campanhaId}/capa`, { method: 'PUT', body: form })
      if (!res.ok) {
        const body: unknown = await res.json().catch(() => null)
        const msg = body && typeof body === 'object' && 'message' in body ? String((body as { message: unknown }).message) : `Erro ${res.status}`
        setErro(msg)
        return
      }
      onMudou(true)
    } catch {
      setErro('Servidor indisponível')
    } finally {
      setOcupado(false)
      if (input.current) input.current.value = ''
    }
  }

  async function remover() {
    setErro(null)
    setOcupado(true)
    try {
      const res = await fetch(`/api/campanhas/${campanhaId}/capa`, { method: 'DELETE' })
      if (!res.ok) {
        setErro(`Erro ${res.status}`)
        return
      }
      onMudou(false)
    } catch {
      setErro('Servidor indisponível')
    } finally {
      setOcupado(false)
    }
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">JPEG, PNG ou WebP, até 3 MB. A imagem é recortada na proporção 3:1.</p>
      <div className="flex flex-wrap gap-2">
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          aria-label="Arquivo da capa"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void enviar(file)
          }}
        />
        <button type="button" disabled={ocupado} className={btnGhost} onClick={() => input.current?.click()}>
          {ocupado ? 'Enviando…' : temCapa ? 'Trocar capa' : 'Enviar capa'}
        </button>
        {temCapa && (
          <button type="button" disabled={ocupado} className={btnDanger} onClick={remover}>
            Remover capa
          </button>
        )}
      </div>
      {erro && <p role="alert" className="text-xs text-destructive">{erro}</p>}
    </div>
  )
}
