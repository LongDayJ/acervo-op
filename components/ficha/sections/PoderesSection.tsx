'use client'

import { combina } from '@/lib/busca'
import { useConfirmacao } from '@/components/ConfirmDialog'
import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, Plus } from 'lucide-react'
import { GiUpgrade } from '@/components/desenhos-comuns'
import { useDesfazer } from '../DesfazerContext'
import { useFicha } from '../FichaContext'
import { CabecalhoHabilidade } from '../HabilidadeVisual'
import { CorpoRitual, nomeDoRitual } from '../RitualVisual'
import SeletorCatalogo from '../SeletorCatalogo'
import RodapeDoCartao from '../RodapeDoCartao'
import JanelaDeTranscender from '../JanelaDeTranscender'
import Manifestacao, { type CenaDoElemento } from '../Manifestacao'
import UsarHabilidade from '../UsarHabilidade'
import EditorDeHabilidade, { type HabilidadeEditada } from '../EditorDeHabilidade'
import { catalogoPoderes, type ItemCatalogo } from '@/actions/catalogo'
import { CLASSES } from '@/lib/criacao'
import { usaDeterminacao } from '@/lib/ficha-rules'
import { semMarkdown } from '@/lib/utils'
import { custoDeTranscender, ganhaAfinidade, patchDeRemover } from '@/lib/transcender'

const igual = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

type Origem = 'classe' | 'paranormal'

interface Habilidade {
  origem: Origem
  /** Posição na lista de origem (poderesClasse ou poderesParanormais), para remover o certo. */
  indice: number
  nome: string
  descricao: string
  elemento: string
  custo?: number
  sanidade?: number
  comAfinidade?: boolean
}

const FILTROS_DE_TIPO: { valor: Origem | null; rotulo: string }[] = [
  { valor: null, rotulo: 'Todas' },
  { valor: 'classe', rotulo: 'Classe' },
  { valor: 'paranormal', rotulo: 'Paranormal' },
]

/**
 * Habilidades da ficha numa lista só (poderes de classe e paranormais), em cartões que abrem e fecham.
 * "Adicionar" abre o acervo do site; "Nova habilidade" cadastra uma à mão.
 */
export default function PoderesSection() {
  const { pedir, dialogo } = useConfirmacao()
  const { ficha, update, podeEditar } = useFicha()
  const { mudar } = useDesfazer()
  const [filtro, setFiltro] = useState('')
  const [acervo, setAcervo] = useState(false)
  const [nova, setNova] = useState(false)
  const [transcender, setTranscender] = useState(false)
  const [cena, setCena] = useState<CenaDoElemento | null>(null)
  const [aberto, setAberto] = useState<string | null>(null)
  /** Só o cartão aberto pode estar em edição. */
  const [editando, setEditando] = useState(false)
  const [tipo, setTipo] = useState<Origem | null>(null)

  const habilidades: Habilidade[] = useMemo(
    () => [
      ...ficha.poderesClasse.map((p, indice) => ({ origem: 'classe' as const, indice, nome: p.nome, descricao: p.descricao, elemento: '', custo: p.custo })),
      ...ficha.poderesParanormais.map((p, indice) => ({ origem: 'paranormal' as const, indice, nome: p.nome, descricao: p.descricao, elemento: p.elemento, custo: p.custo, sanidade: p.sanidade, comAfinidade: p.comAfinidade })),
    ],
    [ficha.poderesClasse, ficha.poderesParanormais],
  )

  // A ficha guarda só nome e descrição: de que classe é o poder vem do acervo, pelo nome.
  const [tipoNoAcervo, setTipoNoAcervo] = useState<Map<string, string>>(new Map())
  const temDeClasse = ficha.poderesClasse.length > 0

  useEffect(() => {
    if (!temDeClasse) return
    let vivo = true
    catalogoPoderes().then((r) => {
      if (vivo && r.ok) setTipoNoAcervo(new Map(r.data.map((p) => [p.nome.trim().toLowerCase(), p.rotulo])))
    })
    return () => {
      vivo = false
    }
  }, [temDeClasse])

  /** Habilidade inata (ex.: Empenho) leva o nome da classe; poder do acervo, o tipo dele. */
  function marcaDe(h: Habilidade): string {
    if (h.origem === 'paranormal') return 'Paranormal'
    const inatas = CLASSES.filter((cl) => cl.habilidades?.some((x) => igual(x.nome, h.nome)))
    const daFicha = inatas.find((cl) => igual(cl.nome, ficha.classe ?? ''))
    return (daFicha ?? inatas[0])?.nome ?? tipoNoAcervo.get(h.nome.trim().toLowerCase()) ?? 'Classe'
  }

  const custo = custoDeTranscender(ficha)
  const termo = filtro.trim()
  const visiveis = habilidades.filter((h) => (!tipo || h.origem === tipo) && (!termo || combina([h.nome, h.descricao], termo)))

  function adicionar(origem: Origem, nome: string, descricao: string, elemento = '') {
    if (origem === 'classe') update({ poderesClasse: [...ficha.poderesClasse, { nome, descricao }] })
    else update({ poderesParanormais: [...ficha.poderesParanormais, { nome, elemento, descricao }] })
  }

  /** O que mais muda na ficha ao remover, para avisar antes. */
  function avisoDeRemover(h: Habilidade): string | undefined {
    if (h.origem === 'classe') return undefined
    const avisos = [
      h.sanidade ? `Devolve ${h.sanidade} de Sanidade máxima.` : '',
      patchDeRemover(ficha, h.indice).afinidade === null ? `A afinidade com ${ficha.afinidade} sai junto.` : '',
    ]
    return avisos.filter(Boolean).join(' ') || undefined
  }

  function remover(h: Habilidade) {
    const texto = `Removeu ${h.nome}`
    if (h.origem === 'classe') mudar(texto, { poderesClasse: ficha.poderesClasse.filter((_, i) => i !== h.indice) })
    else mudar(texto, patchDeRemover(ficha, h.indice))
    setAberto(null)
  }

  function salvar(h: Habilidade, { elemento, ...editada }: HabilidadeEditada) {
    const { indice } = h
    if (h.origem === 'classe') update({ poderesClasse: ficha.poderesClasse.map((p, i) => (i === indice ? { ...p, ...editada } : p)) })
    else update({ poderesParanormais: ficha.poderesParanormais.map((p, i) => (i === indice ? { ...p, ...editada, elemento } : p)) })
    setEditando(false)
  }

  function enviarNova(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const nome = fd.get('nome')?.toString().trim()
    if (!nome) return
    const origem: Origem = fd.get('origem') === 'paranormal' ? 'paranormal' : 'classe'
    adicionar(origem, nome, fd.get('descricao')?.toString().trim() ?? '')
    e.currentTarget.reset()
    setNova(false)
  }

  const jaTem = (i: ItemCatalogo) =>
    ficha.poderesClasse.some((p) => igual(p.nome, i.nome)) || ficha.poderesParanormais.some((p) => igual(p.nome, i.nome))

  return (
    <section className="space-y-3" aria-label="Habilidades">
      <div className="flex items-end gap-2">
        <input
          type="search"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          placeholder="Filtrar habilidades"
          aria-label="Filtrar habilidades"
          className="min-h-9 min-w-0 flex-1 border-0 border-b border-muted-foreground/60 bg-transparent px-0 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
        />
        {podeEditar && <>
        <button
          type="button"
          onClick={() => setAcervo(true)}
          aria-haspopup="dialog"
          className="min-h-10 shrink-0 rounded bg-primary px-4 text-sm font-bold text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Adicionar
        </button>
        <button
          type="button"
          onClick={() => setNova((v) => !v)}
          aria-expanded={nova}
          aria-label="Nova habilidade"
          className="flex min-h-10 shrink-0 items-center gap-1 rounded border border-primary px-3 text-sm font-semibold text-foreground hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nova
        </button>
        </>}
      </div>

      {podeEditar && (
        <button
          type="button"
          onClick={() => setTranscender(true)}
          aria-haspopup="dialog"
          className="flex min-h-12 w-full items-center gap-3 rounded-lg border border-border bg-muted/40 px-3 py-2 text-left hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <GiUpgrade className="h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block text-sm font-bold text-foreground">Transcender</span>
            <span className="block text-xs text-muted-foreground">
              {[
                'Ganhe um poder paranormal',
                ganhaAfinidade(ficha) && 'e a sua afinidade',
                custo > 0 && `por ${custo} de Sanidade máxima`,
              ].filter(Boolean).join(' ')}
            </span>
          </span>
        </button>
      )}

      {habilidades.length > 0 && (
        <div role="group" aria-label="Filtrar por tipo" className="flex flex-wrap gap-1.5">
          {FILTROS_DE_TIPO.map((f) => (
            <button
              key={f.rotulo}
              type="button"
              aria-pressed={tipo === f.valor}
              onClick={() => setTipo(f.valor)}
              className={`h-8 max-sm:h-11 rounded-full border px-3 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                tipo === f.valor ? 'border-primary bg-primary/10 text-primary-forte' : 'border-border text-foreground hover:bg-accent dark:text-slate-100'
              }`}
            >
              {f.rotulo} <span className="font-normal tabular-nums">{habilidades.filter((h) => !f.valor || h.origem === f.valor).length}</span>
            </button>
          ))}
        </div>
      )}

      {nova && (
        <form onSubmit={enviarNova} className="space-y-2 rounded border border-border bg-muted/40 p-3">
          <input
            name="nome"
            required
            autoFocus
            maxLength={100}
            placeholder="Nome da habilidade"
            aria-label="Nome da habilidade"
            className="min-h-10 w-full rounded border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <textarea
            name="descricao"
            rows={3}
            maxLength={5000}
            placeholder="Descrição (opcional)"
            aria-label="Descrição da habilidade"
            className="w-full resize-y rounded border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <fieldset className="flex items-center gap-4 text-sm">
              <legend className="sr-only">Tipo da habilidade</legend>
              <label className="flex items-center gap-1.5">
                <input type="radio" name="origem" value="classe" defaultChecked className="accent-primary" /> Classe
              </label>
              <label className="flex items-center gap-1.5">
                <input type="radio" name="origem" value="paranormal" className="accent-primary" /> Paranormal
              </label>
            </fieldset>
            <div className="flex gap-2">
              <button type="button" onClick={() => setNova(false)} className="min-h-9 rounded border border-border px-3 text-sm hover:bg-accent">
                Cancelar
              </button>
              <button type="submit" className="min-h-9 rounded bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90">
                Salvar
              </button>
            </div>
          </div>
        </form>
      )}

      {habilidades.length === 0 && !nova && (
        <p className="text-sm text-muted-foreground">Nenhuma habilidade ainda.{podeEditar && ' Use "Adicionar" para escolher do acervo ou "Nova" para cadastrar uma.'}</p>
      )}
      {habilidades.length > 0 && visiveis.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma habilidade com esse filtro.</p>}

      <ul className="space-y-2">
        {visiveis.map((h) => {
          const chave = `${h.origem}-${h.indice}`
          const expandida = aberto === chave
          const alternar = () => {
            setAberto(expandida ? null : chave)
            setEditando(false)
          }
          return (
            // O nome entra na chave para o "usada" não passar à vizinha quando uma é removida.
            <li key={`${chave}-${h.nome}`} className="overflow-hidden rounded-lg border border-border bg-muted/20">
              <CabecalhoHabilidade
                simples
                elemento={h.elemento || undefined}
                marcas={h.comAfinidade ? [marcaDe(h), 'Com afinidade'] : [marcaDe(h)]}
                acoes={null}
              >
                <button type="button" onClick={alternar} aria-expanded={expandida} className="flex items-center gap-1.5 text-left max-sm:min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <span className={nomeDoRitual}>{h.nome}</span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${expandida ? 'rotate-180' : ''}`} aria-hidden="true" />
                </button>
              </CabecalhoHabilidade>
              {expandida && editando ? (
                <EditorDeHabilidade
                  habilidade={h}
                  paranormal={h.origem === 'paranormal'}
                  moeda={usaDeterminacao(ficha) ? 'PD' : 'PE'}
                  onSalvar={(editada) => salvar(h, editada)}
                  onCancelar={() => setEditando(false)}
                />
              ) : (
                <>
                  {expandida ? (
                    <CorpoRitual dados={[]} descricao={h.descricao || 'Sem descrição.'} modificacoes={[]} />
                  ) : (
                    h.descricao && (
                      <p onClick={alternar} className="cursor-pointer truncate px-3 py-2 text-[13px] text-foreground dark:text-slate-100">
                        {semMarkdown(h.descricao)}
                      </p>
                    )
                  )}
                  <UsarHabilidade nome={h.nome} descricao={h.descricao} custo={h.custo} />
                  {expandida && (
                    <RodapeDoCartao
                      nome={h.nome}
                      onRemover={() => pedir({ titulo: `Remover ${h.nome}?`, texto: avisoDeRemover(h), confirmar: 'Remover', perigo: true, aoConfirmar: () => remover(h) })}
                      onEditar={() => setEditando(true)}
                    />
                  )}
                </>
              )}
            </li>
          )
        })}
      </ul>

      {acervo && (
        <SeletorCatalogo
          titulo="Habilidades do acervo"
          carregar={catalogoPoderes}
          filtro={() => true}
          grupo={(i) => i.rotulo}
          jaTem={jaTem}
          grade
          onEscolher={(i) => (i.rotulo === 'Paranormal' ? adicionar('paranormal', i.nome, i.descricao, i.elemento ?? '') : adicionar('classe', i.nome, i.descricao))}
          onFechar={() => setAcervo(false)}
        />
      )}
      {transcender && <JanelaDeTranscender onFechar={() => setTranscender(false)} onTranscender={setCena} />}
      {cena && <Manifestacao {...cena} onFim={() => setCena(null)} />}
      {dialogo}
    </section>
  )
}
