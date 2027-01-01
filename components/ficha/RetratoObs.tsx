'use client'

/** Link do retrato para colocar no OBS como fonte de navegador. Só o dono vê este botão. */

import { useState } from 'react'
import { MonitorPlay } from 'lucide-react'
import { criarRetrato, revogarRetrato } from '@/actions/fichas'
import { linkDoRetratoCriado } from '@/lib/rolagem-obs'
import { TEMAS_DE_RETRATO, type TemaDeRetrato } from '@/lib/retrato-temas'

export default function RetratoObs({ fichaId, className, rotulo }: { fichaId: number; className: string; rotulo?: string }) {
  const [aberto, setAberto] = useState(false)
  const [base, setBase] = useState<string | null>(null)
  const [tema, setTema] = useState<TemaDeRetrato>('floresta')
  const [aviso, setAviso] = useState('')

  async function copiar(texto: string) {
    try {
      await navigator.clipboard.writeText(texto)
      setAviso('Link copiado.')
    } catch {
      setAviso('Selecione o link e copie.')
    }
  }

  const linkDe = (url: string, t: TemaDeRetrato) => `${url}?tema=${t}`
  const link = base ? linkDe(base, tema) : null

  function escolher(t: TemaDeRetrato) {
    setTema(t)
    if (base) void copiar(linkDe(base, t))
  }

  async function alternar() {
    if (aberto) return setAberto(false)
    setAberto(true)
    setAviso('Gerando o link…')
    const r = await criarRetrato(fichaId)
    if (!r.ok) return setAviso(r.error)
    linkDoRetratoCriado(fichaId)
    const url = `${window.location.origin}/retrato/${r.data.retratoToken}`
    setBase(url)
    await copiar(linkDe(url, tema))
  }

  async function revogar() {
    if (!(await revogarRetrato(fichaId))) return setAviso('Não foi possível desativar o link.')
    setBase(null)
    setAviso('Link desativado. Abra de novo para gerar outro.')
  }

  return (
    <div className="relative">
      <button type="button" onClick={alternar} aria-expanded={aberto} aria-label="Retrato para o OBS" title="Retrato para o OBS" className={`${className} ${aberto ? 'text-primary' : ''}`}>
        <MonitorPlay className="h-5 w-5" aria-hidden="true" />
        {rotulo}
      </button>
      {aberto && (
        <div className="absolute right-0 top-full z-40 mt-1 w-80 space-y-2 rounded-md border border-border bg-card p-3 text-left shadow-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-foreground dark:text-slate-100">Retrato para o OBS</p>
          {link && (
            <>
              <div className="grid grid-cols-3 gap-1" role="group" aria-label="Visual do retrato">
                {(Object.keys(TEMAS_DE_RETRATO) as TemaDeRetrato[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => escolher(t)}
                    aria-pressed={tema === t}
                    className={`min-h-8 rounded border px-1 text-xs font-bold leading-tight ${tema === t ? 'border-primary bg-primary/15 text-foreground' : 'border-border text-muted-foreground hover:bg-accent'}`}
                  >
                    {TEMAS_DE_RETRATO[t].nome}
                  </button>
                ))}
              </div>
              <input readOnly value={link} onFocus={(e) => e.currentTarget.select()} aria-label="Link do retrato" className="w-full rounded border border-border bg-background px-2 py-1 text-xs text-foreground" />
              <p className="text-xs text-foreground dark:text-slate-100">No OBS: Fontes → Navegador → cole o link (largura {TEMAS_DE_RETRATO[tema].largura}, altura {TEMAS_DE_RETRATO[tema].altura}). Quem tiver o link vê foto, nome, PV, Sanidade e PE.</p>
              <a href={link} target="_blank" rel="noreferrer" className="block text-center text-xs font-bold text-primary hover:underline">
                Ver o retrato
              </a>
              <div className="flex gap-2">
                <button type="button" onClick={() => copiar(link)} className="min-h-8 flex-1 rounded bg-primary text-xs font-bold text-primary-foreground hover:opacity-90">
                  Copiar
                </button>
                <button type="button" onClick={revogar} className="min-h-8 flex-1 rounded border border-border text-xs font-bold text-foreground hover:bg-accent">
                  Desativar link
                </button>
              </div>
            </>
          )}
          <p role="status" className="text-xs text-muted-foreground">{aviso}</p>
        </div>
      )}
    </div>
  )
}
