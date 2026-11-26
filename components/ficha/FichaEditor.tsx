'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { deleteFicha, shareFicha, unshareFicha } from '@/actions/fichas'
import type { FichaPersonagem } from '@/lib/types'
import { FichaProvider, useFicha } from './FichaContext'
import HeaderSection from './sections/HeaderSection'
import StatsSection from './sections/StatsSection'
import PericiaSection from './sections/PericiaSection'
import PoderesSection from './sections/PoderesSection'
import RituaisSection from './sections/RituaisSection'
import EquipSection from './sections/EquipSection'
import SanSection from './sections/SanSection'

type Tab = 'stats' | 'pericias' | 'poderes' | 'rituais' | 'equip' | 'san'

const TABS: { key: Tab; label: string }[] = [
  { key: 'stats', label: 'Atributos' },
  { key: 'pericias', label: 'Perícias' },
  { key: 'poderes', label: 'Poderes' },
  { key: 'rituais', label: 'Rituais' },
  { key: 'equip', label: 'Equipamento' },
  { key: 'san', label: 'SAN' },
]

function SaveBadge() {
  const { saveStatus } = useFicha()
  const map = {
    idle: null,
    saving: <span className="text-xs text-zinc-500">Salvando…</span>,
    saved: <span className="text-xs text-green-600">Salvo</span>,
    error: <span className="text-xs text-red-500">Erro ao salvar</span>,
  }
  return map[saveStatus]
}

function EditorInner() {
  const { ficha } = useFicha()
  const [tab, setTab] = useState<Tab>('stats')
  const [shareUrl, setShareUrl] = useState<string | null>(
    ficha.shareToken ? `${window.location.origin}/fichas/public/${ficha.shareToken}` : null,
  )
  const router = useRouter()

  async function handleShare() {
    const { shareToken } = await shareFicha(ficha.id)
    setShareUrl(`${window.location.origin}/fichas/public/${shareToken}`)
  }

  async function handleUnshare() {
    await unshareFicha(ficha.id)
    setShareUrl(null)
  }

  async function handleDelete() {
    if (!confirm('Excluir esta ficha permanentemente?')) return
    await deleteFicha(ficha.id)
    router.push('/fichas')
    router.refresh()
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-6">
      {/* Toolbar */}
      <div className="mb-4 flex items-center justify-between gap-4">
        <SaveBadge />
        <div className="flex items-center gap-2">
          {shareUrl ? (
            <>
              <input
                readOnly
                value={shareUrl}
                className="w-72 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs"
                onClick={(e) => (e.target as HTMLInputElement).select()}
              />
              <button
                onClick={handleUnshare}
                className="rounded border border-zinc-700 px-2 py-1 text-xs hover:bg-zinc-800"
              >
                Descompartilhar
              </button>
            </>
          ) : (
            <button
              onClick={handleShare}
              className="rounded border border-zinc-700 px-2 py-1 text-xs hover:bg-zinc-800"
            >
              Compartilhar
            </button>
          )}
          <button
            onClick={() => window.print()}
            className="rounded border border-zinc-700 px-2 py-1 text-xs hover:bg-zinc-800"
          >
            Imprimir
          </button>
          <button
            onClick={handleDelete}
            className="rounded border border-red-900 px-2 py-1 text-xs text-red-400 hover:bg-red-950"
          >
            Excluir
          </button>
        </div>
      </div>

      <HeaderSection />

      {/* Tabs */}
      <div className="mt-6 border-b border-zinc-800">
        <div className="flex gap-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-2 text-sm font-medium transition-colors ${
                tab === t.key
                  ? 'border-b-2 border-zinc-300 text-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        {tab === 'stats' && <StatsSection />}
        {tab === 'pericias' && <PericiaSection />}
        {tab === 'poderes' && <PoderesSection />}
        {tab === 'rituais' && <RituaisSection />}
        {tab === 'equip' && <EquipSection />}
        {tab === 'san' && <SanSection />}
      </div>
    </main>
  )
}

export default function FichaEditor({ initialFicha }: { initialFicha: FichaPersonagem }) {
  return (
    <FichaProvider initialFicha={initialFicha}>
      <EditorInner />
    </FichaProvider>
  )
}
