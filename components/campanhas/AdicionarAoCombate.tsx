'use client'

import { useState } from 'react'
import { listarAmeacas } from '@/actions/ameacas'
import type { NovoParticipante } from '@/actions/combates'
import BuscaComSugestoes from '@/components/ficha/BuscaComSugestoes'
import { btnGhost, btnPrimary, cardCls, inputCls } from '@/components/ui-classes'
import { comQueda } from '@/lib/sem-conexao'
import type { AmeacaResumo, FichaCampanhaItem } from '@/lib/types'

type Origem = 'acervo' | 'manual'

const MAX_COPIAS = 10
const MAX_SUGESTOES = 40

/** Campo vazio ou inválido = undefined; fora da faixa, vai para a ponta mais próxima. */
function numero(texto: string, min: number, max: number): number | undefined {
  const n = Math.trunc(Number(texto))
  return texto.trim() === '' || !Number.isFinite(n) ? undefined : Math.max(min, Math.min(max, n))
}

const semAcento = (texto: string) => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

interface Props {
  /** Fichas da campanha que ainda não estão no combate. */
  agentesDeFora: FichaCampanhaItem[]
  ocupado: boolean
  /** Devolve false quando o servidor recusou. */
  onAdicionar: (novo: NovoParticipante) => Promise<boolean>
}

export default function AdicionarAoCombate({ agentesDeFora, ocupado, onAdicionar }: Props) {
  const [origem, setOrigem] = useState<Origem>('acervo')
  const [ameacas, setAmeacas] = useState<AmeacaResumo[] | null>(null)
  const [erroAcervo, setErroAcervo] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(false)
  const [busca, setBusca] = useState('')
  const [ameaca, setAmeaca] = useState<AmeacaResumo | null>(null)
  const [nome, setNome] = useState('')
  const [iniciativa, setIniciativa] = useState('')
  const [pv, setPv] = useState('10')
  const [defesa, setDefesa] = useState('')
  const [quantidade, setQuantidade] = useState('1')
  const [oculto, setOculto] = useState(false)
  const [agente, setAgente] = useState('')

  /** O acervo só é baixado quando o mestre vai usar o campo. */
  async function carregarAcervo() {
    if (ameacas || carregando) return
    setCarregando(true)
    const r = await comQueda(listarAmeacas())
    setCarregando(false)
    if (!r.ok) return setErroAcervo(r.error)
    setErroAcervo(null)
    setAmeacas(r.data)
  }

  const termo = semAcento(busca.trim())
  const sugestoes = (ameacas ?? [])
    .filter((a) => semAcento(a.nome).includes(termo))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    .slice(0, MAX_SUGESTOES)
    .map((a) => ({ id: a.id, titulo: a.nome, detalhe: `VD ${a.vd ?? '—'} · PV ${a.pv ?? '—'} · Defesa ${a.defesa ?? '—'}` }))

  const pronto = origem === 'acervo' ? ameaca !== null : nome.trim() !== ''
  const agenteValido = agentesDeFora.some((f) => String(f.id) === agente)

  async function adicionarInimigo(e: React.FormEvent) {
    e.preventDefault()
    const comum = { iniciativa: numero(iniciativa, -99, 999), quantidade: numero(quantidade, 1, MAX_COPIAS) ?? 1, oculto }
    let novo: NovoParticipante
    if (origem === 'acervo') {
      if (!ameaca) return
      novo = { ...comum, ameacaSlug: ameaca.slug }
    } else {
      if (!nome.trim()) return
      novo = { ...comum, nome: nome.trim(), pvMax: numero(pv, 0, 99999) ?? 0, defesa: numero(defesa, 0, 999) }
    }
    if (!(await onAdicionar(novo))) return
    setBusca('')
    setAmeaca(null)
    setNome('')
    setIniciativa('')
    setQuantidade('1')
  }

  async function adicionarAgente() {
    if (agenteValido && (await onAdicionar({ fichaId: Number(agente) }))) setAgente('')
  }

  return (
    <div className={`${cardCls} space-y-3`}>
      <form onSubmit={adicionarInimigo} className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="mr-auto text-sm font-semibold text-foreground">Adicionar inimigo</h3>
          {(['acervo', 'manual'] as const).map((o) => (
            <button
              key={o}
              type="button"
              aria-pressed={origem === o}
              onClick={() => setOrigem(o)}
              className={`min-h-9 max-sm:min-h-11 rounded border px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                origem === o ? 'border-primary bg-primary/15 text-foreground' : 'border-border text-muted-foreground hover:bg-accent'
              }`}
            >
              {o === 'acervo' ? 'Do acervo' : 'Escrever'}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-end gap-2">
          {origem === 'acervo' ? (
            <div className="min-w-0 flex-[2_1_14rem]" onFocus={() => void carregarAcervo()}>
              <BuscaComSugestoes
                rotulo="Buscar ameaça"
                valor={busca}
                abreVazio
                sugestoes={sugestoes}
                onMudar={(v) => {
                  setBusca(v)
                  setAmeaca(null)
                  void carregarAcervo()
                }}
                onEscolher={(id) => {
                  const escolhida = ameacas?.find((a) => a.id === id) ?? null
                  setAmeaca(escolhida)
                  setBusca(escolhida?.nome ?? '')
                }}
              />
            </div>
          ) : (
            <>
              <label className="min-w-0 flex-[2_1_10rem] text-xs text-muted-foreground">
                Nome
                <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={100} className={`${inputCls} mt-1 w-full`} />
              </label>
              <label className="w-20 text-xs text-muted-foreground">
                PV
                <input type="number" min={0} value={pv} onChange={(e) => setPv(e.target.value)} className={`${inputCls} mt-1 w-full`} />
              </label>
              <label className="w-20 text-xs text-muted-foreground">
                Defesa
                <input type="number" min={0} value={defesa} onChange={(e) => setDefesa(e.target.value)} className={`${inputCls} mt-1 w-full`} />
              </label>
            </>
          )}
          <label className="w-24 text-xs text-muted-foreground">
            Iniciativa
            <input
              type="number"
              value={iniciativa}
              onChange={(e) => setIniciativa(e.target.value)}
              placeholder={origem === 'acervo' ? 'Rolar' : '0'}
              className={`${inputCls} mt-1 w-full`}
            />
          </label>
          <label className="w-24 text-xs text-muted-foreground">
            Quantidade
            <input type="number" min={1} max={MAX_COPIAS} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} className={`${inputCls} mt-1 w-full`} />
          </label>
          <label className="flex min-h-10 items-center gap-2 text-sm text-foreground">
            <input type="checkbox" checked={oculto} onChange={(e) => setOculto(e.target.checked)} />
            Oculto
          </label>
          <button type="submit" disabled={!pronto || ocupado} className={btnPrimary}>
            Adicionar
          </button>
        </div>
        {origem === 'acervo' && ameaca && (
          <p className="text-xs text-muted-foreground">
            PV {ameaca.pv ?? '—'} · Defesa {ameaca.defesa ?? '—'} · VD {ameaca.vd ?? '—'}. Sem iniciativa, o site rola por ela.
          </p>
        )}
        {origem === 'acervo' && !ameaca && (carregando || (ameacas && termo && sugestoes.length === 0)) && (
          <p role="status" className="text-xs text-muted-foreground">
            {carregando ? 'Carregando as ameaças…' : `Nenhuma ameaça com “${busca.trim()}”. Em “Escrever” você cria o inimigo à mão.`}
          </p>
        )}
        {erroAcervo && <p role="alert" className="text-xs text-destructive">{erroAcervo}</p>}
      </form>

      {agentesDeFora.length > 0 && (
        <div className="flex flex-wrap items-end gap-2 border-t border-border pt-3">
          <label className="min-w-0 flex-1 text-xs text-muted-foreground">
            Agente fora do combate
            <select value={agenteValido ? agente : ''} onChange={(e) => setAgente(e.target.value)} className={`${inputCls} mt-1 w-full`}>
              <option value="">Escolha…</option>
              {agentesDeFora.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nome?.trim() || 'Sem nome'}
                </option>
              ))}
            </select>
          </label>
          <button type="button" disabled={!agenteValido || ocupado} onClick={() => void adicionarAgente()} className={btnGhost}>
            Adicionar agente
          </button>
        </div>
      )}
    </div>
  )
}
