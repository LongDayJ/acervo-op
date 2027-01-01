'use client'

import { useEffect, useState, useTransition, useRef, useMemo } from 'react'
import { useConfirmacao } from '@/components/ConfirmDialog'
import { combina } from '@/lib/busca'
import { cn, getElementStyle, getElementoInlineStyle } from '@/lib/utils'
import { Plus, Pencil, Trash2, Loader2, X, Check } from 'lucide-react'
import {
  createElemento, updateElemento, deleteElemento,
  createFonte, updateFonte, deleteFonte,
  createRitual, updateRitual, deleteRitual,
  createPoder, updatePoder, deletePoder,
  createTrilha, updateTrilha, deleteTrilha,
  createOrigem, updateOrigem, deleteOrigem,
  createArma, updateArma, deleteArma,
  createItem, updateItem, deleteItem,
  createCondicao, updateCondicao, deleteCondicao,
  createProtecao, updateProtecao, deleteProtecao,
  createModificacao, updateModificacao, deleteModificacao,
  createUsuario, updateUsuario, deleteUsuario,
} from '@/app/mestre/actions'

// --- TYPES -------------------------------------------------------------------

interface Fonte { id: number; nome: string; abreviacao: string | null }

interface Modificacao {
  id?: number; tipo: string; custo_pe: number
  requisitos?: string[] | null; descricao: string
}

interface Ritual {
  id: number; slug: string; nome: string; circulo: number
  elementos: string[]; descricao: string; fonte: Fonte
  execucao?: string | null; alcance?: string | null; area?: string | null
  alvo?: string | null; efeito?: string | null; duracao?: string | null
  resistencia?: string | null; modificacoes?: Modificacao[]
}

interface ModForm { tipo: string; custo_pe: string; requisitos: string[]; descricao: string }
const BLANK_MOD: ModForm = { tipo: 'Discente', custo_pe: '', requisitos: [], descricao: '' }

interface Elemento { id: number; nome: string; cor: string }

interface Poder {
  id: number; slug: string; nome: string; tipo: string
  requisitos: string[] | null; descricao: string; fonte: Fonte
  elemento: Elemento | null; afinidade: string | null
}

interface Origem {
  id: number; slug: string; nome: string; descricao: string
  periciasTreinadas: string[] | null; nomeDoPoder: string
  poderDeOrigem: string; fonte: Fonte
}

interface Usuario {
  id: number; name: string; surname: string | null; email: string
  roleId: number | null; roleName: string | null; createdAt: string
}

interface RoleOption { id: number; name: string; description: string | null }

interface ClasseLocal { id: number; slug: string; nome: string; progressaoTipo: 'nex' | 'nivel' }
interface TrilhaHabilidadeLocal { id?: number; progressao: number; nome: string; descricao: string }
interface TrilhaLocal {
  id: number; slug: string; nome: string; descricao: string
  classe: ClasseLocal; fonte: Fonte; habilidades: TrilhaHabilidadeLocal[]
}

interface ArmaLocal {
  id: number; slug: string; nome: string; descricao: string | null; paranormal: boolean
  proficiencia: string; tipoCombate: string; subtipo: string | null; empunhadura: string
  danoUmaMao: string | null; danoDuasMaos: string | null
  criticoMargem: number; criticoMulti: number
  alcance: string | null; tipoDano: string
  agil: boolean; automatica: boolean; acoplavel: boolean
  espacos: number; capacidade: number | null
  fonte: Fonte
}

interface ItemLocal {
  id: number; slug: string; nome: string; descricao: string | null
  tipo: string; categoria: string; espacos: number; paranormal: boolean; elemento: string | null
  fonte: Fonte | null
}

interface CondicaoLocal {
  id: number; slug: string; nome: string; descricao: string; tipo: string | null
  fonte: Fonte | null
}

interface ProtecaoLocal {
  id: number; slug: string; nome: string; descricao: string | null
  defesa: number; categoria: string; espacos: number; proficiencia: string; paranormal: boolean
  fonte: Fonte | null
}

interface ModificacaoLocal {
  id: number; slug: string; nome: string; descricao: string; efeito: string | null
  aplicaA: string[]; incrementoCategoria: number; paranormal: boolean; maldicao: boolean; elemento: string | null
  fonte: Fonte | null
}

interface Props {
  fontes: Fonte[]
  rituais: Ritual[]
  poderes: Poder[]
  origens: Origem[]
  elementos: Elemento[]
  usuarios: Usuario[]
  roles: RoleOption[]
  classes: ClasseLocal[]
  trilhas: TrilhaLocal[]
  armas: ArmaLocal[]
  itens: ItemLocal[]
  condicoes: CondicaoLocal[]
  protecoes: ProtecaoLocal[]
  modificacoes: ModificacaoLocal[]
  currentUserId: number
  canManageUsers: boolean
}

// --- HELPERS -----------------------------------------------------------------

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">{label}</label>
      {children}
    </div>
  )
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        'w-full h-8 px-2.5 rounded border border-border bg-background/60 text-sm text-foreground',
        'placeholder:text-muted-foreground/40 focus:outline-none focus:ring-1 focus:ring-primary/50',
        props.className,
      )}
    />
  )
}

function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(
        'w-full px-2.5 py-2 rounded border border-border bg-background/60 text-sm text-foreground resize-none',
        'placeholder:text-muted-foreground/40 focus:outline-none focus:ring-1 focus:ring-primary/50',
        props.className,
      )}
    />
  )
}

function MarkdownTextarea({ value, onChange, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null)

  function applyWrap(before: string, after: string) {
    const el = ref.current
    if (!el || typeof value !== 'string' || !onChange) return
    const s = el.selectionStart
    const e = el.selectionEnd
    const selected = value.slice(s, e)
    const next = value.slice(0, s) + before + selected + after + value.slice(e)
    onChange({ target: { value: next } } as React.ChangeEvent<HTMLTextAreaElement>)
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + before.length, s + before.length + selected.length) })
  }

  function applyInsert(text: string) {
    const el = ref.current
    if (!el || typeof value !== 'string' || !onChange) return
    const s = el.selectionStart
    const next = value.slice(0, s) + text + value.slice(s)
    onChange({ target: { value: next } } as React.ChangeEvent<HTMLTextAreaElement>)
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + text.length, s + text.length) })
  }

  const TABLE = '\n| Coluna 1 | Coluna 2 |\n|----------|----------|\n| Célula   | Célula   |\n'
  const tools = [
    { icon: 'N', title: 'Negrito',         cls: 'font-bold',  act: () => applyWrap('**', '**')    },
    { icon: 'I', title: 'Itálico',         cls: 'italic',     act: () => applyWrap('*', '*')      },
    { icon: 'S', title: 'Sublinhado',      cls: 'underline',  act: () => applyWrap('<u>', '</u>') },
    { icon: '↵', title: 'Quebra de linha', cls: '',           act: () => applyInsert('\n')        },
    { icon: '⊞', title: 'Tabela',          cls: '',           act: () => applyInsert(TABLE)       },
  ]

  return (
    <div>
      <div className="flex gap-0.5 mb-1">
        {tools.map((t) => (
          <button
            key={t.title}
            type="button"
            title={t.title}
            onMouseDown={(e) => { e.preventDefault(); t.act() }}
            className={cn(
              'h-5 min-w-[22px] px-1 rounded text-[11px] border border-border/50 bg-muted/20',
              'text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors',
              t.cls,
            )}
          >
            {t.icon}
          </button>
        ))}
      </div>
      <textarea
        ref={ref}
        value={value}
        onChange={onChange}
        {...props}
        className={cn(
          'w-full px-2.5 py-2 rounded border border-border bg-background/60 text-sm text-foreground resize-none',
          'placeholder:text-muted-foreground/40 focus:outline-none focus:ring-1 focus:ring-primary/50',
          props.className,
        )}
      />
    </div>
  )
}

function Select(props: React.SelectHTMLAttributes<HTMLSelectElement> & { children: React.ReactNode }) {
  return (
    <select
      {...props}
      className={cn(
        'w-full h-8 px-2.5 rounded border border-border bg-background/60 text-sm text-foreground',
        'focus:outline-none focus:ring-1 focus:ring-primary/50',
        props.className,
      )}
    />
  )
}

// --- TAG INPUT ---------------------------------------------------------------

function TagInput({
  tags,
  onChange,
  suggestions,
  placeholder,
}: {
  tags: string[]
  onChange: (tags: string[]) => void
  suggestions: string[]
  placeholder?: string
}) {
  const [input, setInput] = useState('')
  const [open, setOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const filtered = useMemo(
    () => suggestions.filter((s) => combina([s], input) && !tags.includes(s)).slice(0, 20),
    [suggestions, input, tags],
  )

  function addTag(tag: string) {
    const trimmed = tag.trim()
    if (trimmed && !tags.includes(trimmed)) onChange([...tags, trimmed])
    setInput('')
    setOpen(false)
    inputRef.current?.focus()
  }

  function removeTag(i: number) { onChange(tags.filter((_, idx) => idx !== i)) }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); if (input.trim()) addTag(input) }
    else if (e.key === 'Backspace' && !input && tags.length > 0) onChange(tags.slice(0, -1))
    else if (e.key === 'Escape') setOpen(false)
  }

  return (
    <div className="relative">
      <div
        className="min-h-8 px-2 py-1 rounded border border-border bg-background/60 flex flex-wrap gap-1 focus-within:ring-1 focus-within:ring-primary/50 cursor-text"
        onClick={() => inputRef.current?.focus()}
      >
        {tags.map((tag, i) => (
          <span key={i} className="flex items-center gap-0.5 h-5 px-1.5 rounded bg-primary/15 text-primary text-[11px] font-medium">
            {tag}
            <button type="button" aria-label={`Remover ${tag}`} onMouseDown={(e) => { e.preventDefault(); removeTag(i) }} className="ml-0.5 hover:text-rose-400 transition-colors">
              <X className="h-2.5 w-2.5" />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => { setInput(e.target.value); setOpen(true) }}
          onKeyDown={handleKeyDown}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder={tags.length === 0 ? placeholder : ''}
          className="flex-1 min-w-[80px] h-5 text-sm bg-transparent text-foreground placeholder:text-muted-foreground/40 focus:outline-none"
        />
      </div>
      {open && filtered.length > 0 && (
        <div className="absolute z-50 mt-1 w-full max-h-40 overflow-y-auto rounded border border-border bg-card shadow-lg">
          {filtered.map((s) => (
            <button key={s} type="button" onMouseDown={() => addTag(s)} className="w-full px-2.5 py-1.5 text-left text-sm text-foreground hover:bg-primary/10 transition-colors">
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// --- MODAL -------------------------------------------------------------------

/** Esc e o X fecham. Clicar fora não: perderia o que já foi digitado. */
function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current
    if (el && !el.open) el.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={title}
      className="m-auto max-h-[90dvh] w-[min(36rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-border bg-card p-0 text-foreground shadow-2xl backdrop:bg-black/60"
    >
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Fechar" className="flex h-8 w-8 items-center justify-center rounded text-muted-foreground transition-colors hover:text-foreground"><X className="h-4 w-4" /></button>
      </div>
      <div className="space-y-4 p-5">{children}</div>
    </dialog>
  )
}

/** O valor já gravado aparece no select mesmo fora da lista ("ação padrão"); sem isso ele parece vazio. */
const comAtual = (opcoes: string[], atual: string) => (atual && !opcoes.includes(atual) ? [atual, ...opcoes] : opcoes)

// --- TABLE -------------------------------------------------------------------

/** Nome falado pelo leitor de tela nos botões de ícone da linha. */
const nomeDaLinha = (row: { id: number; nome?: string | null; name?: string | null }) => row.nome ?? row.name ?? `item ${row.id}`

function EntityTable<T extends { id: number; nome?: string | null; name?: string | null }>({
  columns, rows, onEdit, onDelete, isPending, avisoAoExcluir = 'Não dá para desfazer.',
}: {
  columns: { key: string; label: string; render: (row: T) => React.ReactNode }[]
  rows: T[]
  onEdit: (row: T) => void
  /** Já confirmado pelo usuário. `falhou` mostra o motivo acima da tabela. */
  onDelete: (id: number, falhou: (motivo: string) => void) => void
  isPending: boolean
  avisoAoExcluir?: string
}) {
  const { pedir, dialogo } = useConfirmacao()
  const [erro, setErro] = useState<string | null>(null)

  function excluir(row: T) {
    pedir({
      titulo: `Excluir ${nomeDaLinha(row)}?`,
      texto: avisoAoExcluir,
      confirmar: 'Excluir',
      perigo: true,
      aoConfirmar: () => {
        setErro(null)
        onDelete(row.id, setErro)
      },
    })
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      {dialogo}
      {erro && <p role="alert" className="border-b border-border bg-destructive/10 px-3 py-2 text-sm text-destructive">Não excluiu: {erro}</p>}
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/30">
            {columns.map((c) => (
              <th key={c.key} className="px-3 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{c.label}</th>
            ))}
            <th className="px-3 py-2.5 w-[80px]" />
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={columns.length + 1} className="px-3 py-6 text-center text-sm text-muted-foreground">Nenhum item cadastrado</td></tr>
          ) : rows.map((row, i) => (
            <tr key={row.id} className={cn('border-b border-border/50 hover:bg-muted/10 transition-colors', i === rows.length - 1 && 'border-b-0')}>
              {columns.map((c) => <td key={c.key} className="px-3 py-2.5 text-foreground/80">{c.render(row)}</td>)}
              <td className="px-3 py-2.5">
                <div className="flex items-center gap-1 justify-end">
                  <button type="button" onClick={() => onEdit(row)} disabled={isPending} aria-label={`Editar ${nomeDaLinha(row)}`} className="flex h-8 w-8 items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-muted/20 transition-colors disabled:opacity-40"><Pencil className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={() => excluir(row)} disabled={isPending} aria-label={`Excluir ${nomeDaLinha(row)}`} className="flex h-8 w-8 items-center justify-center rounded text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10 transition-colors disabled:opacity-40"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// --- TABS --------------------------------------------------------------------

type Tab = 'elementos' | 'fontes' | 'rituais' | 'poderes' | 'trilhas' | 'origens' | 'armas' | 'itens' | 'protecoes' | 'modificacoes' | 'condicoes' | 'usuarios'
const TABS: { id: Tab; label: string }[] = [
  { id: 'elementos', label: 'Elementos' },
  { id: 'fontes',    label: 'Fontes'    },
  { id: 'rituais',   label: 'Rituais'   },
  { id: 'poderes',   label: 'Poderes'   },
  { id: 'trilhas',   label: 'Trilhas'   },
  { id: 'origens',   label: 'Origens'   },
  { id: 'armas',     label: 'Armas'     },
  { id: 'itens',     label: 'Itens'     },
  { id: 'protecoes', label: 'Proteções' },
  { id: 'modificacoes', label: 'Modificações' },
  { id: 'condicoes', label: 'Condições' },
  { id: 'usuarios',  label: 'Usuários'  },
]

// --- COLOR PICKER ------------------------------------------------------------

const COLOR_PALETTE = [
  '#f43f5e','#fb923c','#facc15','#a3e635','#34d399',
  '#22d3ee','#60a5fa','#818cf8','#a78bfa','#e879f9',
  '#94a3b8','#f97316','#eab308','#4ade80','#2dd4bf',
  '#38bdf8','#6366f1','#8b5cf6','#ec4899','#71717a',
]

function ColorPicker({ value, onChange }: { value: string; onChange: (cor: string) => void }) {
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-10 gap-1.5">
        {COLOR_PALETTE.map((cor) => (
          <button
            key={cor} type="button"
            onClick={() => onChange(cor)}
            className="w-6 h-6 rounded-full transition-transform hover:scale-110 focus:outline-none"
            style={{
              backgroundColor: cor,
              boxShadow: value === cor ? `0 0 0 2px #0f0f0f, 0 0 0 4px ${cor}` : undefined,
              transform: value === cor ? 'scale(1.15)' : undefined,
            }}
          />
        ))}
      </div>
      <div className="flex items-center gap-2">
        <span
          className="w-7 h-7 rounded shrink-0 border border-border/60"
          style={{ backgroundColor: value }}
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="#71717a"
          className={cn(
            'flex-1 h-7 px-2 rounded border border-border bg-background/60 text-xs text-foreground',
            'placeholder:text-muted-foreground/40 focus:outline-none focus:ring-1 focus:ring-primary/50',
          )}
        />
      </div>
    </div>
  )
}

// --- ELEMENTOS TAB -----------------------------------------------------------

function ElementosTab({ elementos: initial }: { elementos: Elemento[] }) {
  const [elementos, setElementos] = useState(initial)
  const [modal, setModal] = useState<'create' | Elemento | null>(null)
  const [isPending, start] = useTransition()
  const [err, setErr] = useState<string | null>(null)

  const blank = { nome: '', cor: '#71717a' }
  const [form, setForm] = useState(blank)
  const f = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [k]: e.target.value }))

  function openCreate() { setForm(blank); setModal('create'); setErr(null) }
  function openEdit(el: Elemento) { setForm({ nome: el.nome, cor: el.cor }); setModal(el); setErr(null) }

  function handleSubmit() {
    setErr(null)
    if (!form.nome.trim()) { setErr('Nome obrigatório'); return }
    start(async () => {
      if (typeof modal === 'string') {
        const result = await createElemento({ nome: form.nome.trim(), cor: form.cor })
        if (result.error) { setErr(result.error); return }
        setElementos((prev) => [...prev, result.data as Elemento])
      } else if (modal) {
        const result = await updateElemento(modal.id, { nome: form.nome.trim(), cor: form.cor })
        if (result.error) { setErr(result.error); return }
        const updated = result.data as Elemento
        setElementos((prev) => prev.map((el) => el.id === updated.id ? updated : el))
      }
      setModal(null)
    })
  }

  function handleDelete(id: number, falhou: (motivo: string) => void) {
    start(async () => {
      const result = await deleteElemento(id)
      if (result.error) { falhou(result.error); return }
      setElementos((prev) => prev.filter((el) => el.id !== id))
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{elementos.length} elemento(s) cadastrado(s)</p>
        <button onClick={openCreate} className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary/15 border border-primary/30 text-primary text-xs font-medium hover:bg-primary/25 transition-colors"><Plus className="h-3.5 w-3.5" /> Adicionar</button>
      </div>
      <EntityTable
        columns={[
          { key: 'nome', label: 'Nome', render: (el) => {
            const s = getElementoInlineStyle(el.cor)
            return (
              <span className="inline-block px-2 py-0.5 rounded text-xs font-medium" style={s.pill}>
                {el.nome}
              </span>
            )
          }},
          { key: 'cor', label: 'Cor', render: (el) => (
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="w-3 h-3 rounded-full inline-block" style={{ backgroundColor: el.cor }} />
              {el.cor}
            </span>
          )},
        ]}
        rows={elementos} avisoAoExcluir="Os poderes vinculados perdem o elemento." onEdit={openEdit} onDelete={handleDelete} isPending={isPending}
      />
      {modal !== null && (
        <Modal title={modal === 'create' ? 'Novo Elemento' : 'Editar Elemento'} onClose={() => setModal(null)}>
          <Field label="Nome"><Input value={form.nome} onChange={f('nome')} placeholder="Ex: Sonho" /></Field>
          <Field label="Cor">
            <ColorPicker value={form.cor} onChange={(cor) => setForm((prev) => ({ ...prev, cor }))} />
          </Field>
          {err && <p className="text-xs text-rose-400">{err}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button onClick={() => setModal(null)} className="h-8 px-3 rounded text-xs text-muted-foreground hover:text-foreground transition-colors">Cancelar</button>
            <button onClick={handleSubmit} disabled={isPending} className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors">
              {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />} Salvar
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// --- FONTES TAB --------------------------------------------------------------

function FontesTab({ fontes: initial }: { fontes: Fonte[] }) {
  const [fontes, setFontes] = useState(initial)
  const [modal, setModal] = useState<'create' | Fonte | null>(null)
  const [isPending, start] = useTransition()
  const [err, setErr] = useState<string | null>(null)
  const [nome, setNome] = useState('')
  const [abreviacao, setAbreviacao] = useState('')

  function openCreate() { setNome(''); setAbreviacao(''); setModal('create'); setErr(null) }
  function openEdit(f: Fonte) { setNome(f.nome); setAbreviacao(f.abreviacao ?? ''); setModal(f); setErr(null) }

  function handleSubmit() {
    setErr(null)
    const data = { nome: nome.trim(), abreviacao: abreviacao.trim() || undefined }
    if (!data.nome) { setErr('Nome obrigatório'); return }
    start(async () => {
      if (typeof modal === 'string') {
        const result = await createFonte(data)
        if (result.error) { setErr(result.error); return }
        setFontes((prev) => [...prev, result.data as Fonte].sort((a, b) => a.nome.localeCompare(b.nome)))
      } else if (modal) {
        const result = await updateFonte(modal.id, data)
        if (result.error) { setErr(result.error); return }
        const updated = result.data as Fonte
        setFontes((prev) => prev.map((f) => f.id === updated.id ? updated : f))
      }
      setModal(null)
    })
  }

  function handleDelete(id: number, falhou: (motivo: string) => void) {
    start(async () => {
      const result = await deleteFonte(id)
      if (result.error) { falhou(result.error); return }
      setFontes((prev) => prev.filter((f) => f.id !== id))
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{fontes.length} fonte(s) cadastrada(s)</p>
        <button onClick={openCreate} className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary/15 border border-primary/30 text-primary text-xs font-medium hover:bg-primary/25 transition-colors"><Plus className="h-3.5 w-3.5" /> Adicionar</button>
      </div>
      <EntityTable
        columns={[
          { key: 'id', label: 'ID', render: (f) => <span className="text-muted-foreground text-xs">{f.id}</span> },
          { key: 'nome', label: 'Nome', render: (f) => f.nome },
          { key: 'abrev', label: 'Abreviação', render: (f) => f.abreviacao ?? <span className="text-muted-foreground/40">-</span> },
        ]}
        rows={fontes} onEdit={openEdit} onDelete={handleDelete} isPending={isPending}
      />
      {modal !== null && (
        <Modal title={modal === 'create' ? 'Nova Fonte' : 'Editar Fonte'} onClose={() => setModal(null)}>
          <Field label="Nome"><Input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: Livro Base" /></Field>
          <Field label="Abreviação (opcional)"><Input value={abreviacao} onChange={(e) => setAbreviacao(e.target.value)} placeholder="Ex: OPRPG" /></Field>
          {err && <p className="text-xs text-rose-400">{err}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button onClick={() => setModal(null)} className="h-8 px-3 rounded text-xs text-muted-foreground hover:text-foreground transition-colors">Cancelar</button>
            <button onClick={handleSubmit} disabled={isPending} className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors">
              {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />} Salvar
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// --- RITUAIS TAB -------------------------------------------------------------

function RituaisTab({ rituais: initial, fontes }: { rituais: Ritual[]; fontes: Fonte[] }) {
  const [rituais, setRituais] = useState(initial)
  const [modal, setModal] = useState<'create' | Ritual | null>(null)
  const [isPending, start] = useTransition()
  const [err, setErr] = useState<string | null>(null)

  const blank = { nome: '', circulo: '1', elementos: '', fonteId: '', descricao: '', execucao: 'padrão', alcance: 'curto', area: '', alvo: '', efeito: '', duracao: '', resistencia: '' }
  const [form, setForm] = useState(blank)
  const f = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [k]: e.target.value }))
  const [mods, setMods] = useState<ModForm[]>([])

  const modReqSuggestions = useMemo(
    () => [...new Set(initial.flatMap((r) => r.modificacoes?.flatMap((m) => m.requisitos ?? []) ?? []))].sort(),
    [initial],
  )

  const sortedRituais = useMemo(
    () => [...rituais].sort((a, b) => {
      const fa = a.fonte?.id ?? 0
      const fb = b.fonte?.id ?? 0
      if (fa !== fb) return fa - fb
      return a.id - b.id
    }),
    [rituais],
  )

  function modTextField(idx: number, key: Exclude<keyof ModForm, 'requisitos'>) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setMods((prev) => prev.map((m, i) => i === idx ? { ...m, [key]: e.target.value } : m))
  }
  function setModReqs(idx: number, reqs: string[]) {
    setMods((prev) => prev.map((m, i) => i === idx ? { ...m, requisitos: reqs } : m))
  }
  function addMod() { setMods((prev) => [...prev, { ...BLANK_MOD }]) }
  function removeMod(idx: number) { setMods((prev) => prev.filter((_, i) => i !== idx)) }

  function openCreate() { setForm(blank); setMods([]); setModal('create'); setErr(null) }
  function openEdit(r: Ritual) {
    setForm({
      nome: r.nome, circulo: String(r.circulo), elementos: r.elementos.join(', '), fonteId: String(r.fonte.id),
      descricao: r.descricao, execucao: r.execucao ?? '', alcance: r.alcance ?? '', area: r.area ?? '',
      alvo: r.alvo ?? '', efeito: r.efeito ?? '', duracao: r.duracao ?? '', resistencia: r.resistencia ?? '',
    })
    setMods((r.modificacoes ?? []).map((m) => ({ tipo: m.tipo, custo_pe: String(m.custo_pe), requisitos: m.requisitos ?? [], descricao: m.descricao })))
    setModal(r); setErr(null)
  }

  function buildPayload() {
    return {
      nome: form.nome.trim(), circulo: Number(form.circulo),
      elementos: form.elementos.split(',').map((s) => s.trim()).filter(Boolean),
      fonteId: Number(form.fonteId), descricao: form.descricao.trim(),
      execucao: form.execucao.trim() || null, alcance: form.alcance.trim() || null,
      area: form.area.trim() || null, alvo: form.alvo.trim() || null,
      efeito: form.efeito.trim() || null, duracao: form.duracao.trim() || null,
      resistencia: form.resistencia.trim() || null,
      modificacoes: mods.map((m) => ({
        tipo: m.tipo, custo_pe: Number(m.custo_pe) || 0,
        requisitos: m.requisitos.length > 0 ? m.requisitos : null,
        descricao: m.descricao.trim(),
      })),
    }
  }

  function handleSubmit() {
    setErr(null)
    const data = buildPayload()
    if (!data.nome) { setErr('Nome obrigatório'); return }
    if (!data.fonteId) { setErr('Fonte obrigatória'); return }
    start(async () => {
      if (typeof modal === 'string') {
        const result = await createRitual(data)
        if (result.error) { setErr(result.error); return }
        setRituais((prev) => [...prev, result.data as Ritual])
      } else if (modal) {
        const result = await updateRitual(modal.id, data)
        if (result.error) { setErr(result.error); return }
        const updated = result.data as Ritual
        setRituais((prev) => prev.map((r) => r.id === updated.id ? updated : r))
      }
      setModal(null)
    })
  }

  function handleDelete(id: number, falhou: (motivo: string) => void) {
    start(async () => {
      const result = await deleteRitual(id)
      if (result.error) { falhou(result.error); return }
      setRituais((prev) => prev.filter((r) => r.id !== id))
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{rituais.length} ritual(ais) cadastrado(s)</p>
        <button onClick={openCreate} className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary/15 border border-primary/30 text-primary text-xs font-medium hover:bg-primary/25 transition-colors"><Plus className="h-3.5 w-3.5" /> Adicionar</button>
      </div>
      <EntityTable
        columns={[
          { key: 'nome', label: 'Nome', render: (r) => r.nome },
          { key: 'circulo', label: 'Circ.', render: (r) => <span className="text-xs">{r.circulo}</span> },
          { key: 'elementos', label: 'Elementos', render: (r) => <span className="text-xs text-muted-foreground">{r.elementos.join(', ')}</span> },
          { key: 'fonte', label: 'Fonte', render: (r) => <span className="text-xs">{r.fonte.abreviacao ?? r.fonte.nome}</span> },
        ]}
        rows={sortedRituais} onEdit={openEdit} onDelete={handleDelete} isPending={isPending}
      />
      {modal !== null && (
        <Modal title={modal === 'create' ? 'Novo Ritual' : 'Editar Ritual'} onClose={() => setModal(null)}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Nome"><Input value={form.nome} onChange={f('nome')} placeholder="Ex: Chamas de Belial" className="col-span-2" /></Field>
            <Field label="Círculo">
              <Select value={form.circulo} onChange={f('circulo')}>
                {[1,2,3,4].map((n) => <option key={n} value={n}>{n}</option>)}
              </Select>
            </Field>
            <Field label="Fonte">
              <Select value={form.fonteId} onChange={f('fonteId')}>
                <option value="">Selecionar...</option>
                {fontes.map((fn) => <option key={fn.id} value={fn.id}>{fn.nome}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Elementos">
            <div className="flex flex-wrap gap-1.5">
              {['Morte', 'Medo', 'Sangue', 'Conhecimento', 'Energia'].map((el) => {
                const cur = form.elementos.split(',').map((s) => s.trim()).filter(Boolean)
                const selected = cur.includes(el)
                const style = getElementStyle(el)
                return (
                  <button
                    key={el} type="button"
                    onClick={() => {
                      const next = selected ? cur.filter((e) => e !== el) : [...cur, el]
                      setForm((prev) => ({ ...prev, elementos: next.join(', ') }))
                    }}
                    className={cn('h-7 px-3 rounded-full text-xs font-medium transition-colors', selected ? style.active : style.filter)}
                  >
                    {el}
                  </button>
                )
              })}
            </div>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Execução">
              <select value={form.execucao} onChange={f('execucao')} className="w-full h-9 px-3 rounded-md text-sm bg-background border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary/60">
                <option value="">—</option>
                {comAtual(['padrão', 'reação', 'completa', 'livre'], form.execucao).map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </Field>
            <Field label="Alcance">
              <select value={form.alcance} onChange={f('alcance')} className="w-full h-9 px-3 rounded-md text-sm bg-background border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary/60">
                <option value="">—</option>
                {comAtual(['pessoal', 'toque', 'curto', 'médio', 'longo', 'extremo', 'ilimitado', '1,5m', 'médio ou toque'], form.alcance).map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </Field>
            <Field label="Área"><Input value={form.area} onChange={f('area')} placeholder="Ex: 6m" /></Field>
            <Field label="Alvo"><Input value={form.alvo} onChange={f('alvo')} placeholder="Ex: 1 criatura" /></Field>
            <Field label="Efeito"><Input value={form.efeito} onChange={f('efeito')} placeholder="Ex: 2d6 de dano" /></Field>
            <Field label="Duração"><Input value={form.duracao} onChange={f('duracao')} placeholder="Ex: Instantâneo" /></Field>
            <Field label="Resistência"><Input value={form.resistencia} onChange={f('resistencia')} placeholder="Ex: Fortitude" /></Field>
          </div>
          <Field label="Descrição">
            <MarkdownTextarea value={form.descricao} onChange={f('descricao')} placeholder="Descrição completa..." rows={4} />
          </Field>
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">Modificacoes</span>
              <button type="button" onClick={addMod} className="flex items-center gap-1 h-6 px-2 rounded text-[11px] text-primary border border-primary/30 hover:bg-primary/10 transition-colors">
                <Plus className="h-3 w-3" /> Adicionar
              </button>
            </div>
            {mods.length === 0 && <p className="text-[11px] text-muted-foreground/50 py-1">Nenhuma modificacao. Clique em Adicionar.</p>}
            {mods.map((mod, idx) => (
              <div key={idx} className="rounded-lg border border-border/60 bg-muted/10 p-3 space-y-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-semibold text-muted-foreground">Modificacao {idx + 1}</span>
                  <button type="button" onClick={() => removeMod(idx)} className="text-muted-foreground hover:text-rose-400 transition-colors"><X className="h-3.5 w-3.5" /></button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Tipo">
                    <Select value={mod.tipo} onChange={modTextField(idx, 'tipo')}>
                      <option value="Discente">Discente</option>
                      <option value="Verdadeiro">Verdadeiro</option>
                    </Select>
                  </Field>
                  <Field label="Custo em PE">
                    <Input type="number" min={0} value={mod.custo_pe} onChange={modTextField(idx, 'custo_pe')} placeholder="Ex: 5" />
                  </Field>
                </div>
                <Field label="Requisitos">
                  <TagInput tags={mod.requisitos} onChange={(reqs) => setModReqs(idx, reqs)} suggestions={modReqSuggestions} placeholder="Ex: Magia 3 — Enter para adicionar" />
                </Field>
                <Field label="Descrição">
                  <MarkdownTextarea value={mod.descricao} onChange={modTextField(idx, 'descricao')} placeholder="Efeito da modificacao..." rows={2} />
                </Field>
              </div>
            ))}
          </div>
          {err && <p className="text-xs text-rose-400">{err}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button onClick={() => setModal(null)} className="h-8 px-3 rounded text-xs text-muted-foreground hover:text-foreground transition-colors">Cancelar</button>
            <button onClick={handleSubmit} disabled={isPending} className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors">
              {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />} Salvar
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// --- PODERES TAB -------------------------------------------------------------

function PoderesTab({ poderes: initial, fontes, elementos }: { poderes: Poder[]; fontes: Fonte[]; elementos: Elemento[] }) {
  const [poderes, setPoderes] = useState(initial)
  const [modal, setModal] = useState<'create' | Poder | null>(null)
  const [isPending, setIsPending] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const blank = { nome: '', tipo: '', descricao: '', afinidade: '', elementoId: '', fonteId: '' }
  const [form, setForm] = useState(blank)
  const [requisitos, setRequisitos] = useState<string[]>([])
  const f = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [k]: e.target.value }))

  const reqSuggestions = useMemo(
    () => [...new Set(initial.flatMap((p) => p.requisitos ?? []))].sort(),
    [initial],
  )

  function openCreate() { setForm(blank); setRequisitos([]); setModal('create'); setErr(null) }
  function openEdit(p: Poder) {
    setForm({
      nome: p.nome, tipo: p.tipo, descricao: p.descricao,
      afinidade: p.afinidade ?? '',
      elementoId: p.elemento ? String(p.elemento.id) : '',
      fonteId: String(p.fonte.id),
    })
    setRequisitos(p.requisitos ?? [])
    setModal(p); setErr(null)
  }

  async function handleSubmit() {
    setErr(null)
    const isParanormal = form.tipo === 'Paranormal'
    const data = {
      nome: form.nome.trim(), tipo: form.tipo.trim(),
      requisitos: requisitos.length > 0 ? requisitos : null,
      descricao: form.descricao.trim(),
      elementoId: isParanormal && form.elementoId ? Number(form.elementoId) : null,
      afinidade: isParanormal ? (form.afinidade.trim() || null) : null,
      fonteId: Number(form.fonteId),
    }
    if (!data.nome)    { setErr('Nome obrigatório'); return }
    if (!data.tipo)    { setErr('Tipo obrigatório'); return }
    if (isParanormal && !data.elementoId) { setErr('Elemento obrigatório para poderes paranormais'); return }
    if (!data.fonteId) { setErr('Fonte obrigatória'); return }
    setIsPending(true)
    try {
      if (typeof modal === 'string') {
        const result = await createPoder(data)
        if (result.error) { setErr(result.error); return }
        setPoderes((prev) => [...prev, result.data as any])
      } else if (modal) {
        const result = await updatePoder(modal.id, data)
        if (result.error) { setErr(result.error); return }
        const updated = result.data as any
        setPoderes((prev) => prev.map((p) => p.id === updated.id ? updated : p))
      }
      setModal(null)
    } finally { setIsPending(false) }
  }

  async function handleDelete(id: number, falhou: (motivo: string) => void) {
    setIsPending(true)
    try {
      const result = await deletePoder(id)
      if (result.error) { falhou(result.error); return }
      setPoderes((prev) => prev.filter((p) => p.id !== id))
    } finally { setIsPending(false) }
  }

  const TIPOS = ['Combatente', 'Especialista', 'Ocultista', 'Paranormal', 'Geral']

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{poderes.length} poder(es) cadastrado(s)</p>
        <button onClick={openCreate} className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary/15 border border-primary/30 text-primary text-xs font-medium hover:bg-primary/25 transition-colors"><Plus className="h-3.5 w-3.5" /> Adicionar</button>
      </div>
      <EntityTable
        columns={[
          { key: 'nome', label: 'Nome', render: (p) => p.nome },
          { key: 'tipo', label: 'Tipo', render: (p) => <span className="text-xs text-muted-foreground">{p.tipo}</span> },
          { key: 'elemento', label: 'Elemento', render: (p) => {
            if (!p.elemento) return <span className="text-muted-foreground/30 text-xs">—</span>
            const s = getElementoInlineStyle(p.elemento.cor)
            return (
              <span className="inline-block px-2 py-0.5 rounded text-xs font-medium" style={s.pill}>
                {p.elemento.nome}
              </span>
            )
          }},
          { key: 'fonte', label: 'Fonte', render: (p) => <span className="text-xs">{p.fonte.abreviacao ?? p.fonte.nome}</span> },
        ]}
        rows={poderes} onEdit={openEdit} onDelete={handleDelete} isPending={isPending}
      />
      {modal !== null && (
        <Modal title={modal === 'create' ? 'Novo Poder' : 'Editar Poder'} onClose={() => setModal(null)}>
          <Field label="Nome"><Input value={form.nome} onChange={f('nome')} placeholder="Ex: Tiro Preciso" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tipo">
              <Select value={form.tipo} onChange={f('tipo')}>
                <option value="">Selecionar...</option>
                {TIPOS.map((t) => <option key={t} value={t}>{t}</option>)}
              </Select>
            </Field>
            <Field label="Fonte">
              <Select value={form.fonteId} onChange={f('fonteId')}>
                <option value="">Selecionar...</option>
                {fontes.map((fn) => <option key={fn.id} value={fn.id}>{fn.nome}</option>)}
              </Select>
            </Field>
          </div>
          {form.tipo === 'Paranormal' && (
            <>
              <Field label="Elemento *">
                <div className={cn(
                  'flex flex-wrap gap-1.5 p-2 rounded border transition-colors',
                  err && !form.elementoId ? 'border-rose-500/60 bg-rose-500/5' : 'border-transparent'
                )}>
                  {elementos.map((el) => {
                    const selected = form.elementoId === String(el.id)
                    const s = getElementoInlineStyle(el.cor)
                    return (
                      <button
                        key={el.id} type="button"
                        onClick={() => setForm((prev) => ({ ...prev, elementoId: selected ? '' : String(el.id) }))}
                        className="h-7 px-3 rounded-full text-xs font-medium transition-all"
                        style={selected ? s.active : s.filter}
                      >
                        {el.nome}
                      </button>
                    )
                  })}
                </div>
              </Field>
            </>
          )}
          <Field label="Descrição (Markdown)">
            <MarkdownTextarea value={form.descricao} onChange={f('descricao')} placeholder="Descrição completa..." rows={4} />
          </Field>
          {form.tipo === 'Paranormal' && (
            <Field label="Afinidade (Markdown, opcional)">
              <MarkdownTextarea value={form.afinidade} onChange={f('afinidade')} placeholder="Efeito ao adquirir este poder pela segunda vez..." rows={3} />
            </Field>
          )}
          <Field label="Requisitos">
            <TagInput tags={requisitos} onChange={setRequisitos} suggestions={reqSuggestions} placeholder="Ex: Agil, NEX 25% — Enter para adicionar" />
          </Field>
          {err && <p className="text-xs text-rose-400">{err}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button onClick={() => setModal(null)} className="h-8 px-3 rounded text-xs text-muted-foreground hover:text-foreground transition-colors">Cancelar</button>
            <button onClick={handleSubmit} disabled={isPending} className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors">
              {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />} Salvar
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// --- TRILHAS TAB -------------------------------------------------------------

function nexProgressao(): number[] { return [10, 40, 65, 99] }
function nivelProgressao(): number[] { return [2, 4] }

function progressaoLabel(tipo: string, valor: number) {
  return tipo === 'nivel' ? `Nível ${valor}` : `NEX ${valor}%`
}

function blankHabilidades(tipo: 'nex' | 'nivel'): TrilhaHabilidadeLocal[] {
  const pts = tipo === 'nivel' ? nivelProgressao() : nexProgressao()
  return pts.map((p) => ({ progressao: p, nome: '', descricao: '' }))
}

function TrilhasTab({ trilhas: initial, classes, fontes }: { trilhas: TrilhaLocal[]; classes: ClasseLocal[]; fontes: Fonte[] }) {
  const [trilhas, setTrilhas] = useState(initial)
  const [modal, setModal] = useState<'create' | TrilhaLocal | null>(null)
  const [isPending, setIsPending] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const blank = { nome: '', descricao: '', classeId: '', fonteId: '' }
  const [form, setForm] = useState(blank)
  const [habilidades, setHabilidades] = useState<TrilhaHabilidadeLocal[]>([])
  const f = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [k]: e.target.value }))

  const classeAtual = classes.find((c) => String(c.id) === form.classeId)

  function syncHabilidades(classeId: string, current: TrilhaHabilidadeLocal[]) {
    const cls = classes.find((c) => String(c.id) === classeId)
    if (!cls) { setHabilidades([]); return }
    const pts = cls.progressaoTipo === 'nivel' ? nivelProgressao() : nexProgressao()
    setHabilidades(pts.map((p) => {
      const existing = current.find((h) => h.progressao === p)
      return existing ?? { progressao: p, nome: '', descricao: '' }
    }))
  }

  function handleClasseChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const classeId = e.target.value
    setForm((prev) => ({ ...prev, classeId }))
    syncHabilidades(classeId, habilidades)
  }

  function setHab(idx: number, field: 'nome' | 'descricao', value: string) {
    setHabilidades((prev) => prev.map((h, i) => i === idx ? { ...h, [field]: value } : h))
  }

  function openCreate() {
    setForm(blank)
    setHabilidades([])
    setModal('create')
    setErr(null)
  }

  function openEdit(t: TrilhaLocal) {
    setForm({ nome: t.nome, descricao: t.descricao, classeId: String(t.classe.id), fonteId: String(t.fonte.id) })
    const cls = classes.find((c) => c.id === t.classe.id)
    const pts = cls?.progressaoTipo === 'nivel' ? nivelProgressao() : nexProgressao()
    setHabilidades(pts.map((p) => {
      const existing = t.habilidades.find((h) => h.progressao === p)
      return existing ?? { progressao: p, nome: '', descricao: '' }
    }))
    setModal(t)
    setErr(null)
  }

  async function handleSubmit() {
    setErr(null)
    const classeId = Number(form.classeId)
    const fonteId = Number(form.fonteId)
    if (!form.nome.trim()) { setErr('Nome obrigatório'); return }
    if (!classeId) { setErr('Classe obrigatória'); return }
    if (!fonteId) { setErr('Fonte obrigatória'); return }
    const habsInvalidas = habilidades.filter((h) => !h.nome.trim())
    if (habsInvalidas.length > 0) { setErr('Todas as habilidades precisam de nome'); return }
    const data = {
      nome: form.nome.trim(),
      descricao: form.descricao.trim(),
      classeId,
      fonteId,
      habilidades: habilidades.map((h) => ({
        progressao: h.progressao,
        nome: h.nome.trim(),
        descricao: h.descricao.trim(),
      })),
    }
    setIsPending(true)
    try {
      if (typeof modal === 'string') {
        const result = await createTrilha(data)
        if (result.error) { setErr(result.error); return }
        setTrilhas((prev) => [...prev, result.data as any])
      } else if (modal) {
        const result = await updateTrilha(modal.id, data)
        if (result.error) { setErr(result.error); return }
        const updated = result.data as any
        setTrilhas((prev) => prev.map((t) => t.id === updated.id ? updated : t))
      }
      setModal(null)
    } finally { setIsPending(false) }
  }

  async function handleDelete(id: number, falhou: (motivo: string) => void) {
    setIsPending(true)
    try {
      const result = await deleteTrilha(id)
      if (result.error) { falhou(result.error); return }
      setTrilhas((prev) => prev.filter((t) => t.id !== id))
    } finally { setIsPending(false) }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{trilhas.length} trilha(s) cadastrada(s)</p>
        <button onClick={openCreate} className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary/15 border border-primary/30 text-primary text-xs font-medium hover:bg-primary/25 transition-colors"><Plus className="h-3.5 w-3.5" /> Adicionar</button>
      </div>
      <EntityTable
        columns={[
          { key: 'nome',   label: 'Nome',   render: (t) => t.nome },
          { key: 'classe', label: 'Classe',  render: (t) => <span className="text-xs text-muted-foreground">{t.classe.nome}</span> },
          { key: 'fonte',  label: 'Fonte',   render: (t) => <span className="text-xs">{t.fonte.abreviacao ?? t.fonte.nome}</span> },
        ]}
        rows={trilhas} onEdit={openEdit} onDelete={handleDelete} isPending={isPending}
      />
      {modal !== null && (
        <Modal title={modal === 'create' ? 'Nova Trilha' : 'Editar Trilha'} onClose={() => setModal(null)}>
          <Field label="Nome">
            <Input value={form.nome} onChange={f('nome')} placeholder="Ex: Aniquilador" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Classe">
              <Select value={form.classeId} onChange={handleClasseChange}>
                <option value="">Selecionar...</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </Select>
            </Field>
            <Field label="Fonte">
              <Select value={form.fonteId} onChange={f('fonteId')}>
                <option value="">Selecionar...</option>
                {fontes.map((fn) => <option key={fn.id} value={fn.id}>{fn.nome}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Descrição">
            <MarkdownTextarea value={form.descricao} onChange={f('descricao')} placeholder="Descrição da trilha..." rows={3} />
          </Field>
          {habilidades.length > 0 && (
            <div className="space-y-2 pt-1">
              <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">Habilidades</span>
              {habilidades.map((hab, idx) => (
                <div key={hab.progressao} className="rounded-lg border border-border/60 bg-muted/10 p-3 space-y-2">
                  <span className="text-[11px] font-semibold text-primary/70 uppercase tracking-wide">
                    {progressaoLabel(classeAtual?.progressaoTipo ?? 'nex', hab.progressao)}
                  </span>
                  <Field label="Nome">
                    <Input value={hab.nome} onChange={(e) => setHab(idx, 'nome', e.target.value)} placeholder="Nome da habilidade" />
                  </Field>
                  <Field label="Descrição (Markdown)">
                    <MarkdownTextarea value={hab.descricao} onChange={(e) => setHab(idx, 'descricao', e.target.value)} placeholder="Efeito da habilidade..." rows={3} />
                  </Field>
                </div>
              ))}
            </div>
          )}
          {err && <p className="text-xs text-rose-400">{err}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button onClick={() => setModal(null)} className="h-8 px-3 rounded text-xs text-muted-foreground hover:text-foreground transition-colors">Cancelar</button>
            <button onClick={handleSubmit} disabled={isPending} className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors">
              {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />} Salvar
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// --- ORIGENS TAB -------------------------------------------------------------

function OrigensTab({ origens: initial, fontes }: { origens: Origem[]; fontes: Fonte[] }) {
  const [origens, setOrigens] = useState(initial)
  const [modal, setModal] = useState<'create' | Origem | null>(null)
  const [isPending, start] = useTransition()
  const [err, setErr] = useState<string | null>(null)

  const blank = { nome: '', descricao: '', nomeDoPoder: '', poderDeOrigem: '', fonteId: '', periciaObs: '' }
  const [form, setForm] = useState(blank)
  const [pericias, setPericias] = useState<string[]>([])
  const f = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [k]: e.target.value }))

  const PERICIAS_LIST = ['Acrobacia','Adestramento','Artes','Atletismo','Atualidades','Ciências','Crime','Diplomacia','Enganação','Fortitude','Furtividade','Iniciativa','Intimidação','Intuição','Investigação','Luta','Medicina','Ocultismo','Percepção','Pilotagem','Pontaria','Profissão','Reflexos','Religião','Sobrevivência','Tática','Tecnologia','Vontade']
  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  function canonicalizePericias(raw: string[]): string[] {
    const tokens = raw.flatMap((p) =>
      p.replace(/[.;]+$/, '').split(/,|\se\s/i).map((s) => s.trim()).filter(Boolean)
    )
    return tokens
      .map((p) => PERICIAS_LIST.find((c) => norm(c) === norm(p)) ?? null)
      .filter((p): p is string => p !== null)
  }

  function openCreate() { setForm(blank); setPericias([]); setModal('create'); setErr(null) }
  function openEdit(o: Origem) {
    const canonical = canonicalizePericias(o.periciasTreinadas ?? [])
    const raw = (o.periciasTreinadas ?? [])
    // texto livre = partes do raw que não foram mapeadas para nenhuma canônica
    const rawTokens = raw.flatMap((p) =>
      p.replace(/[.;]+$/, '').split(/,|\se\s/i).map((s) => s.trim()).filter(Boolean)
    )
    const obs = rawTokens.filter((t) => !PERICIAS_LIST.some((c) => norm(c) === norm(t))).join(', ')
    setForm({ nome: o.nome, descricao: o.descricao, nomeDoPoder: o.nomeDoPoder, poderDeOrigem: o.poderDeOrigem, fonteId: String(o.fonte.id), periciaObs: obs })
    setPericias(canonical)
    setModal(o); setErr(null)
  }

  function handleSubmit() {
    setErr(null)
    const obs = form.periciaObs.trim()
    const allPericias = [...pericias, ...(obs ? [obs] : [])]
    const data = {
      nome: form.nome.trim(), descricao: form.descricao.trim(),
      periciasTreinadas: allPericias.length > 0 ? allPericias : null,
      nomeDoPoder: form.nomeDoPoder.trim(), poderDeOrigem: form.poderDeOrigem.trim(),
      fonteId: Number(form.fonteId),
    }
    if (!data.nome) { setErr('Nome obrigatório'); return }
    if (!data.fonteId) { setErr('Fonte obrigatória'); return }
    start(async () => {
      if (typeof modal === 'string') {
        const result = await createOrigem(data)
        if (result.error) { setErr(result.error); return }
        setOrigens((prev) => [...prev, result.data as Origem])
      } else if (modal) {
        const result = await updateOrigem(modal.id, data)
        if (result.error) { setErr(result.error); return }
        const updated = result.data as Origem
        setOrigens((prev) => prev.map((o) => o.id === updated.id ? updated : o))
      }
      setModal(null)
    })
  }

  function handleDelete(id: number, falhou: (motivo: string) => void) {
    start(async () => {
      const result = await deleteOrigem(id)
      if (result.error) { falhou(result.error); return }
      setOrigens((prev) => prev.filter((o) => o.id !== id))
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{origens.length} origem(ns) cadastrada(s)</p>
        <button onClick={openCreate} className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary/15 border border-primary/30 text-primary text-xs font-medium hover:bg-primary/25 transition-colors"><Plus className="h-3.5 w-3.5" /> Adicionar</button>
      </div>
      <EntityTable
        columns={[
          { key: 'nome', label: 'Nome', render: (o) => o.nome },
          { key: 'poder', label: 'Poder de Origem', render: (o) => <span className="text-xs text-muted-foreground">{o.nomeDoPoder}</span> },
          { key: 'fonte', label: 'Fonte', render: (o) => <span className="text-xs">{o.fonte.abreviacao ?? o.fonte.nome}</span> },
        ]}
        rows={origens} onEdit={openEdit} onDelete={handleDelete} isPending={isPending}
      />
      {modal !== null && (
        <Modal title={modal === 'create' ? 'Nova Origem' : 'Editar Origem'} onClose={() => setModal(null)}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Nome"><Input value={form.nome} onChange={f('nome')} placeholder="Ex: Policial" /></Field>
            <Field label="Fonte">
              <Select value={form.fonteId} onChange={f('fonteId')}>
                <option value="">Selecionar...</option>
                {fontes.map((fn) => <option key={fn.id} value={fn.id}>{fn.nome}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Descrição da Origem">
            <MarkdownTextarea value={form.descricao} onChange={f('descricao')} placeholder="Contexto e historia..." rows={3} />
          </Field>
          <Field label="Perícias Treinadas">
            <div className="grid grid-cols-4 gap-1">
              {['Acrobacia','Adestramento','Artes','Atletismo','Atualidades','Ciências','Crime','Diplomacia','Enganação','Fortitude','Furtividade','Iniciativa','Intimidação','Intuição','Investigação','Luta','Medicina','Ocultismo','Percepção','Pilotagem','Pontaria','Profissão','Reflexos','Religião','Sobrevivência','Tática','Tecnologia','Vontade'].map((p) => {
                const sel = pericias.includes(p)
                return (
                  <button
                    key={p} type="button"
                    onClick={() => setPericias((prev) => sel ? prev.filter((x) => x !== p) : [...prev, p])}
                    className={cn('h-7 px-2 rounded text-[11px] font-medium transition-colors truncate', sel ? 'bg-primary/20 border border-primary/50 text-primary' : 'bg-muted/20 border border-border/50 text-muted-foreground hover:text-foreground hover:border-border')}
                  >
                    {p}
                  </button>
                )
              })}
            </div>
            <Input value={form.periciaObs} onChange={f('periciaObs')} placeholder="Outras (ex: Duas à escolha do mestre)" className="mt-1.5" />
          </Field>
          <Field label="Nome do Poder">
            <Input value={form.nomeDoPoder} onChange={f('nomeDoPoder')} placeholder="Ex: Investigacao Policial" />
          </Field>
          <Field label="Poder de Origem">
            <MarkdownTextarea value={form.poderDeOrigem} onChange={f('poderDeOrigem')} placeholder="Descrição do poder..." rows={3} />
          </Field>
          {err && <p className="text-xs text-rose-400">{err}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button onClick={() => setModal(null)} className="h-8 px-3 rounded text-xs text-muted-foreground hover:text-foreground transition-colors">Cancelar</button>
            <button onClick={handleSubmit} disabled={isPending} className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors">
              {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />} Salvar
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// --- USUARIOS TAB ------------------------------------------------------------

function UsuariosTab({ usuarios: initial, roles, currentUserId, canManageUsers }: { usuarios: Usuario[]; roles: RoleOption[]; currentUserId: number; canManageUsers: boolean }) {
  const [usuarios, setUsuarios] = useState(initial)
  const [modal, setModal] = useState<'create' | Usuario | null>(null)
  const [isPending, start] = useTransition()
  const [err, setErr] = useState<string | null>(null)

  const blank = { name: '', surname: '', email: '', password: '', roleId: '' }
  const [form, setForm] = useState(blank)
  const f = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [k]: e.target.value }))

  function openCreate() { setForm(blank); setModal('create'); setErr(null) }
  function openEdit(u: Usuario) {
    setForm({ name: u.name, surname: u.surname ?? '', email: u.email, password: '', roleId: u.roleId ? String(u.roleId) : '' })
    setModal(u); setErr(null)
  }

  function handleSubmit() {
    setErr(null)
    if (typeof modal === 'string') {
      if (!form.name.trim()) { setErr('Nome obrigatório'); return }
      if (!form.email.trim()) { setErr('Email obrigatório'); return }
      if (form.password.length < 6) { setErr('Senha mínimo 6 caracteres'); return }
      const data = { name: form.name.trim(), surname: form.surname.trim() || undefined, email: form.email.trim(), password: form.password, roleId: form.roleId ? Number(form.roleId) : undefined }
      start(async () => {
        try {
          await createUsuario(data)
          console.info('[mestre-panel] Usuário criado com sucesso, atualizando estado')
          setUsuarios((prev) => [...prev, {
            id: Date.now(), name: data.name, surname: data.surname ?? null, email: data.email,
            roleId: data.roleId ?? null,
            roleName: roles.find((r) => r.id === data.roleId)?.name ?? null,
            createdAt: new Date().toISOString(),
          }])
          setModal(null)
        } catch (e: any) { setErr(e.message ?? 'Erro desconhecido') }
      })
    } else if (modal) {
      const data: { name?: string; surname?: string | null; email?: string; password?: string; roleId?: number | null } = {}
      if (form.name.trim() !== modal.name) data.name = form.name.trim()
      if (form.surname.trim() !== (modal.surname ?? '')) data.surname = form.surname.trim() || null
      if (form.email.trim() !== modal.email) data.email = form.email.trim()
      if (form.password) data.password = form.password
      if (form.roleId !== (modal.roleId ? String(modal.roleId) : ''))
        data.roleId = form.roleId ? Number(form.roleId) : null
      start(async () => {
        try {
          await updateUsuario(modal.id, data)
          setUsuarios((prev) => prev.map((u) => u.id === modal.id ? {
            ...u,
            name: form.name.trim() || u.name,
            surname: form.surname.trim() || null,
            email: form.email.trim() || u.email,
            roleId: form.roleId ? Number(form.roleId) : null,
            roleName: form.roleId ? (roles.find((r) => r.id === Number(form.roleId))?.name ?? null) : null,
          } : u))
          setModal(null)
        } catch (e: any) { setErr(e.message ?? 'Erro desconhecido') }
      })
    }
  }

  function handleDelete(id: number, falhou: (motivo: string) => void) {
    console.info(`[mestre-panel] Clique no delete do usuário ${id}`)
    if (id === currentUserId) { falhou('Não é possível excluir o próprio usuário'); return }
    start(async () => {
      try {
        console.info(`[mestre-panel] Chamando deleteUsuario(${id})`)
        await deleteUsuario(id)
        console.info(`[mestre-panel] Usuário ${id} removido com sucesso no estado local`)
        setUsuarios((prev) => prev.filter((u) => u.id !== id))
      }
      catch (e: any) {
        console.error(`[mestre-panel] Falha ao deletar usuário ${id}:`, e)
        falhou(e.message ?? 'Erro ao excluir')
      }
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{usuarios.length} usuário(s) cadastrado(s)</p>
        {canManageUsers && (
          <button onClick={openCreate} className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary/15 border border-primary/30 text-primary text-xs font-medium hover:bg-primary/25 transition-colors"><Plus className="h-3.5 w-3.5" /> Adicionar</button>
        )}
      </div>
      <EntityTable
        columns={[
          { key: 'name', label: 'Nome', render: (u) => u.name },
          { key: 'email', label: 'Email', render: (u) => <span className="text-xs text-muted-foreground">{u.email}</span> },
          { key: 'role', label: 'Role', render: (u) => (
            <span className={cn('text-xs px-1.5 py-0.5 rounded', u.roleName === 'admin' ? 'bg-primary/15 text-primary' : 'bg-muted/30 text-muted-foreground')}>
              {u.roleName ?? <span className="opacity-40">sem role</span>}
            </span>
          )},
          { key: 'self', label: '', render: (u) => u.id === currentUserId ? <span className="text-[10px] text-muted-foreground/50">voce</span> : null },
        ]}
        rows={usuarios} onEdit={openEdit} onDelete={handleDelete} isPending={isPending}
      />
      {modal !== null && (
        <Modal title={typeof modal === 'string' ? 'Novo Usuário' : 'Editar Usuário'} onClose={() => setModal(null)}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Nome"><Input value={form.name} onChange={f('name')} placeholder="Ex: Joao" /></Field>
            <Field label="Sobrenome"><Input value={form.surname} onChange={f('surname')} placeholder="Ex: Silva" /></Field>
          </div>
          <Field label="Email"><Input type="email" value={form.email} onChange={f('email')} placeholder="joao@op.com" /></Field>
          <Field label={typeof modal === 'string' ? 'Senha' : 'Nova Senha (vazio = sem alteracao)'}>
            <Input type="password" value={form.password} onChange={f('password')} placeholder={typeof modal === 'string' ? 'Minimo 6 caracteres' : 'Deixar vazio para nao alterar'} />
          </Field>
          <Field label="Role">
            <Select value={form.roleId} onChange={f('roleId')}>
              <option value="">Sem role</option>
              {roles.map((r) => <option key={r.id} value={r.id}>{r.name}{r.description ? ` — ${r.description}` : ''}</option>)}
            </Select>
          </Field>
          {err && <p className="text-xs text-rose-400">{err}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button onClick={() => setModal(null)} className="h-8 px-3 rounded text-xs text-muted-foreground hover:text-foreground transition-colors">Cancelar</button>
            <button onClick={handleSubmit} disabled={isPending} className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors">
              {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />} Salvar
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// --- ARMAS TAB ---------------------------------------------------------------

const PROFICIENCIAS_OPT = ['simples', 'tatica', 'pesada'] as const
const TIPOS_COMBATE_OPT = ['corpo_a_corpo', 'distancia'] as const
const SUBTIPOS_OPT      = ['arremesso', 'disparo', 'fogo'] as const
const EMPUNHADURAS_OPT  = ['leve', 'uma_mao', 'duas_maos', 'versatil'] as const
const ALCANCES_OPT      = ['curto', 'medio', 'longo', 'extremo'] as const
const TIPOS_DANO_OPT    = ['corte', 'impacto', 'perfuracao', 'balistico', 'fogo'] as const
const MARGENS_OPT       = [20, 19, 18] as const
const MULTIS_OPT        = [2, 3, 4] as const

const BLANK_ARMA = {
  nome: '', descricao: '', slug: '',
  paranormal: false, fonteId: '',
  proficiencia: 'simples', tipoCombate: 'corpo_a_corpo',
  subtipo: '', empunhadura: 'uma_mao',
  danoUmaMao: '', danoDuasMaos: '',
  criticoMargem: 20, criticoMulti: 2,
  alcance: '', tipoDano: 'corte',
  agil: false, automatica: false, acoplavel: false,
  espacos: 1, capacidade: '',
}

type ArmaForm = typeof BLANK_ARMA

function ArmasTab({ armas: initial, fontes }: { armas: ArmaLocal[]; fontes: Fonte[] }) {
  const [armas, setArmas] = useState(initial)
  const [modal, setModal] = useState<'create' | ArmaLocal | null>(null)
  const [isPending, start] = useTransition()
  const [err, setErr] = useState<string | null>(null)
  const [form, setForm] = useState<ArmaForm>(BLANK_ARMA)

  const f = (k: keyof ArmaForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((prev) => ({ ...prev, [k]: e.target.value }))
  const fBool = (k: keyof ArmaForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [k]: e.target.checked }))
  const fNum = (k: keyof ArmaForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [k]: Number(e.target.value) }))

  function toPayload(form: ArmaForm) {
    return {
      nome:          form.nome.trim(),
      slug:          form.slug.trim() || undefined,
      descricao:     form.descricao.trim() || null,
      paranormal:    form.paranormal,
      fonteId:       Number(form.fonteId),
      proficiencia:  form.proficiencia,
      tipoCombate:   form.tipoCombate,
      subtipo:       form.subtipo || null,
      empunhadura:   form.empunhadura,
      danoUmaMao:    form.danoUmaMao.trim() || null,
      danoDuasMaos:  form.danoDuasMaos.trim() || null,
      criticoMargem: form.criticoMargem,
      criticoMulti:  form.criticoMulti,
      alcance:       form.alcance || null,
      tipoDano:      form.tipoDano,
      agil:          form.agil,
      automatica:    form.automatica,
      acoplavel:     form.acoplavel,
      espacos:       Number(form.espacos),
      capacidade:    form.capacidade !== '' ? Number(form.capacidade) : null,
    }
  }

  function openCreate() { setForm(BLANK_ARMA); setModal('create'); setErr(null) }
  function openEdit(a: ArmaLocal) {
    setForm({
      nome: a.nome, descricao: a.descricao ?? '', slug: a.slug,
      paranormal: a.paranormal, fonteId: String(a.fonte.id),
      proficiencia: a.proficiencia, tipoCombate: a.tipoCombate,
      subtipo: a.subtipo ?? '', empunhadura: a.empunhadura,
      danoUmaMao: a.danoUmaMao ?? '', danoDuasMaos: a.danoDuasMaos ?? '',
      criticoMargem: a.criticoMargem, criticoMulti: a.criticoMulti,
      alcance: a.alcance ?? '', tipoDano: a.tipoDano,
      agil: a.agil, automatica: a.automatica, acoplavel: a.acoplavel,
      espacos: a.espacos, capacidade: a.capacidade !== null ? String(a.capacidade) : '',
    })
    setModal(a); setErr(null)
  }

  function handleSubmit() {
    setErr(null)
    if (!form.nome.trim()) { setErr('Nome obrigatório'); return }
    if (!form.fonteId) { setErr('Fonte obrigatória'); return }
    const payload = toPayload(form)
    start(async () => {
      if (typeof modal === 'string') {
        const result = await createArma(payload)
        if (result.error) { setErr(result.error); return }
        setArmas((prev) => [...prev, result.data as ArmaLocal])
      } else if (modal) {
        const result = await updateArma(modal.id, payload)
        if (result.error) { setErr(result.error); return }
        const updated = result.data as ArmaLocal
        setArmas((prev) => prev.map((a) => a.id === updated.id ? updated : a))
      }
      setModal(null)
    })
  }

  function handleDelete(id: number, falhou: (motivo: string) => void) {
    start(async () => {
      const result = await deleteArma(id)
      if (result.error) { falhou(result.error); return }
      setArmas((prev) => prev.filter((a) => a.id !== id))
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{armas.length} arma(s) cadastrada(s)</p>
        <button onClick={openCreate} className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary/15 border border-primary/30 text-primary text-xs font-medium hover:bg-primary/25 transition-colors">
          <Plus className="h-3.5 w-3.5" /> Adicionar
        </button>
      </div>

      <EntityTable
        columns={[
          { key: 'nome',  label: 'Nome', render: (a) => <span className="font-medium">{a.nome}{a.paranormal && <span className="ml-1.5 text-[10px] text-violet-400">paranormal</span>}</span> },
          { key: 'prof',  label: 'Prof.', render: (a) => <span className="text-xs text-muted-foreground capitalize">{a.proficiencia}</span> },
          { key: 'dano',  label: 'Dano', render: (a) => <span className="tabular-nums text-xs">{a.danoUmaMao ?? a.danoDuasMaos ?? '—'}</span> },
          { key: 'tipo',  label: 'Tipo', render: (a) => <span className="text-xs text-muted-foreground">{a.tipoDano}</span> },
          { key: 'fonte', label: 'Fonte', render: (a) => <span className="text-xs text-muted-foreground">{a.fonte?.nome ?? '—'}</span> },
        ]}
        rows={armas} onEdit={openEdit} onDelete={handleDelete} isPending={isPending}
      />

      {modal !== null && (
        <Modal title={typeof modal === 'string' ? 'Nova Arma' : 'Editar Arma'} onClose={() => setModal(null)}>
          {/* Identificação */}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Nome"><Input value={form.nome} onChange={f('nome')} placeholder="Ex: Espada" /></Field>
            <Field label="Slug (opcional)"><Input value={form.slug} onChange={f('slug')} placeholder="gerado automaticamente" /></Field>
          </div>
          <Field label="Descrição">
            <MarkdownTextarea value={form.descricao} onChange={f('descricao')} rows={3} placeholder="Descrição da arma..." />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Fonte">
              <Select value={form.fonteId} onChange={f('fonteId')}>
                <option value="">Selecione...</option>
                {fontes.map((fo) => <option key={fo.id} value={fo.id}>{fo.nome}</option>)}
              </Select>
            </Field>
            <Field label="Paranormal">
              <label className="flex items-center gap-2 h-8 cursor-pointer">
                <input type="checkbox" checked={form.paranormal} onChange={fBool('paranormal')} className="rounded border-border" />
                <span className="text-sm text-foreground">Paranormal</span>
              </label>
            </Field>
          </div>

          {/* Classificação */}
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground pt-1">Classificação</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Proficiência">
              <Select value={form.proficiencia} onChange={f('proficiencia')}>
                {PROFICIENCIAS_OPT.map((p) => <option key={p} value={p}>{p}</option>)}
              </Select>
            </Field>
            <Field label="Tipo de Combate">
              <Select value={form.tipoCombate} onChange={f('tipoCombate')}>
                {TIPOS_COMBATE_OPT.map((t) => <option key={t} value={t}>{t}</option>)}
              </Select>
            </Field>
            <Field label="Subtipo (distância)">
              <Select value={form.subtipo} onChange={f('subtipo')}>
                <option value="">—</option>
                {SUBTIPOS_OPT.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </Field>
            <Field label="Empunhadura">
              <Select value={form.empunhadura} onChange={f('empunhadura')}>
                {EMPUNHADURAS_OPT.map((e) => <option key={e} value={e}>{e}</option>)}
              </Select>
            </Field>
          </div>

          {/* Combate */}
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground pt-1">Combate</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Dano Uma Mão"><Input value={form.danoUmaMao} onChange={f('danoUmaMao')} placeholder="Ex: 1d8" /></Field>
            <Field label="Dano Duas Mãos"><Input value={form.danoDuasMaos} onChange={f('danoDuasMaos')} placeholder="Ex: 1d10" /></Field>
            <Field label="Margem Crítico">
              <Select value={form.criticoMargem} onChange={fNum('criticoMargem')}>
                {MARGENS_OPT.map((m) => <option key={m} value={m}>{m}</option>)}
              </Select>
            </Field>
            <Field label="Multiplicador Crítico">
              <Select value={form.criticoMulti} onChange={fNum('criticoMulti')}>
                {MULTIS_OPT.map((m) => <option key={m} value={m}>x{m}</option>)}
              </Select>
            </Field>
            <Field label="Alcance">
              <Select value={form.alcance} onChange={f('alcance')}>
                <option value="">—</option>
                {ALCANCES_OPT.map((a) => <option key={a} value={a}>{a}</option>)}
              </Select>
            </Field>
            <Field label="Tipo de Dano">
              <Select value={form.tipoDano} onChange={f('tipoDano')}>
                {TIPOS_DANO_OPT.map((t) => <option key={t} value={t}>{t}</option>)}
              </Select>
            </Field>
          </div>

          {/* Habilidades */}
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground pt-1">Habilidades</p>
          <div className="flex gap-4">
            {([['agil', 'Ágil'], ['automatica', 'Automática'], ['acoplavel', 'Acoplável']] as const).map(([key, label]) => (
              <label key={key} className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={form[key] as boolean} onChange={fBool(key)} className="rounded border-border" />
                <span className="text-sm text-foreground">{label}</span>
              </label>
            ))}
          </div>

          {/* Inventário */}
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground pt-1">Inventário</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Espaços">
              <Input type="number" min={0} max={10} step={0.5} value={form.espacos} onChange={fNum('espacos')} />
            </Field>
            <Field label="Capacidade (contagem)">
              <Input type="number" min={1} value={form.capacidade} onChange={f('capacidade')} placeholder="—" />
            </Field>
          </div>

          {err && <p className="text-xs text-rose-400">{err}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button onClick={() => setModal(null)} className="h-8 px-3 rounded text-xs text-muted-foreground hover:text-foreground transition-colors">Cancelar</button>
            <button onClick={handleSubmit} disabled={isPending} className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors">
              {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />} Salvar
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// --- ITENS TAB ---------------------------------------------------------------

const CATEGORIAS_ITEM_OPT = ['0', 'I', 'II', 'III', 'IV'] as const
const ELEMENTOS_OPT = ['Sangue', 'Morte', 'Conhecimento', 'Energia', 'Medo'] as const

const BLANK_ITEM = {
  nome: '', slug: '', descricao: '', tipo: 'geral', categoria: '0',
  espacos: 1, paranormal: false, elemento: '', fonteId: '',
}

type ItemForm = typeof BLANK_ITEM

function ItensTab({ itens: initial, fontes }: { itens: ItemLocal[]; fontes: Fonte[] }) {
  const [itens, setItens] = useState(initial)
  const [modal, setModal] = useState<'create' | ItemLocal | null>(null)
  const [isPending, start] = useTransition()
  const [err, setErr] = useState<string | null>(null)
  const [form, setForm] = useState<ItemForm>(BLANK_ITEM)
  const [busca, setBusca] = useState('')

  const f = (k: keyof ItemForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((prev) => ({ ...prev, [k]: e.target.value }))

  const visiveis = useMemo(() => itens.filter((i) => combina([i.nome, i.tipo], busca)), [itens, busca])

  function toPayload(form: ItemForm) {
    return {
      nome:       form.nome.trim(),
      slug:       form.slug.trim() || undefined,
      descricao:  form.descricao.trim() || null,
      tipo:       form.tipo.trim() || 'geral',
      categoria:  form.categoria,
      espacos:    Number(form.espacos),
      paranormal: form.paranormal,
      elemento:   form.elemento || null,
      fonteId:    form.fonteId ? Number(form.fonteId) : null,
    }
  }

  function openCreate() { setForm(BLANK_ITEM); setModal('create'); setErr(null) }
  function openEdit(i: ItemLocal) {
    setForm({
      nome: i.nome, slug: i.slug, descricao: i.descricao ?? '', tipo: i.tipo, categoria: i.categoria,
      espacos: i.espacos, paranormal: i.paranormal, elemento: i.elemento ?? '', fonteId: i.fonte ? String(i.fonte.id) : '',
    })
    setModal(i); setErr(null)
  }

  function handleSubmit() {
    setErr(null)
    if (!form.nome.trim()) { setErr('Nome obrigatório'); return }
    const payload = toPayload(form)
    start(async () => {
      if (typeof modal === 'string') {
        const result = await createItem(payload)
        if (result.error) { setErr(result.error); return }
        setItens((prev) => [...prev, result.data as ItemLocal])
      } else if (modal) {
        const result = await updateItem(modal.id, payload)
        if (result.error) { setErr(result.error); return }
        const updated = result.data as ItemLocal
        setItens((prev) => prev.map((i) => i.id === updated.id ? updated : i))
      }
      setModal(null)
    })
  }

  function handleDelete(id: number, falhou: (motivo: string) => void) {
    start(async () => {
      const result = await deleteItem(id)
      if (result.error) { falhou(result.error); return }
      setItens((prev) => prev.filter((i) => i.id !== id))
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{itens.length} item(ns) cadastrado(s)</p>
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar item"
          aria-label="Buscar item"
          className="h-8 w-56 rounded-md border border-border bg-background px-2 text-xs text-foreground"
        />
        <button onClick={openCreate} className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary/15 border border-primary/30 text-primary text-xs font-medium hover:bg-primary/25 transition-colors">
          <Plus className="h-3.5 w-3.5" /> Adicionar
        </button>
      </div>

      <EntityTable
        columns={[
          { key: 'nome', label: 'Nome', render: (i) => <span className="font-medium">{i.nome}{i.paranormal && <span className="ml-1.5 text-[10px] text-violet-400">paranormal</span>}</span> },
          { key: 'tipo', label: 'Tipo', render: (i) => <span className="text-xs text-muted-foreground">{i.tipo}</span> },
          { key: 'cat',  label: 'Cat.', render: (i) => <span className="text-xs">{i.categoria}</span> },
          { key: 'esp',  label: 'Esp.', render: (i) => <span className="text-xs">{i.espacos}</span> },
          { key: 'fonte', label: 'Fonte', render: (i) => <span className="text-xs text-muted-foreground">{i.fonte?.nome ?? '—'}</span> },
        ]}
        rows={visiveis} onEdit={openEdit} onDelete={handleDelete} isPending={isPending}
      />

      {modal !== null && (
        <Modal title={typeof modal === 'string' ? 'Novo Item' : 'Editar Item'} onClose={() => setModal(null)}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Nome"><Input value={form.nome} onChange={f('nome')} placeholder="Ex: Kit de Perícia" /></Field>
            <Field label="Slug (opcional)"><Input value={form.slug} onChange={f('slug')} placeholder="gerado automaticamente" /></Field>
          </div>
          <Field label="Descrição">
            <MarkdownTextarea value={form.descricao} onChange={f('descricao')} rows={4} placeholder="Descrição do item..." />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tipo (grupo do livro)"><Input value={form.tipo} onChange={f('tipo')} placeholder="Ex: acessórios, itens operacionais" /></Field>
            <Field label="Categoria">
              <Select value={form.categoria} onChange={f('categoria')}>
                {CATEGORIAS_ITEM_OPT.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="Espaços"><Input type="number" min={0} max={20} step={0.5} value={form.espacos} onChange={f('espacos')} /></Field>
            <Field label="Elemento (item amaldiçoado)">
              <Select value={form.elemento} onChange={f('elemento')}>
                <option value="">—</option>
                {ELEMENTOS_OPT.map((e) => <option key={e} value={e}>{e}</option>)}
              </Select>
            </Field>
            <Field label="Fonte">
              <Select value={form.fonteId} onChange={f('fonteId')}>
                <option value="">—</option>
                {fontes.map((fo) => <option key={fo.id} value={fo.id}>{fo.nome}</option>)}
              </Select>
            </Field>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.paranormal} onChange={(e) => setForm((prev) => ({ ...prev, paranormal: e.target.checked }))} className="rounded border-border" />
            <span className="text-sm text-foreground">Paranormal</span>
          </label>

          {err && <p className="text-xs text-rose-400">{err}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button onClick={() => setModal(null)} className="h-8 px-3 rounded text-xs text-muted-foreground hover:text-foreground transition-colors">Cancelar</button>
            <button onClick={handleSubmit} disabled={isPending} className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors">
              {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />} Salvar
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// --- PROTECOES TAB -----------------------------------------------------------

const BLANK_PROTECAO = { nome: '', slug: '', descricao: '', defesa: 0, categoria: '0', espacos: 1, proficiencia: 'leve', paranormal: false, fonteId: '' }
type ProtecaoForm = typeof BLANK_PROTECAO

function ProtecoesTab({ protecoes: initial, fontes }: { protecoes: ProtecaoLocal[]; fontes: Fonte[] }) {
  const [protecoes, setProtecoes] = useState(initial)
  const [modal, setModal] = useState<'create' | ProtecaoLocal | null>(null)
  const [isPending, start] = useTransition()
  const [err, setErr] = useState<string | null>(null)
  const [form, setForm] = useState<ProtecaoForm>(BLANK_PROTECAO)

  const f = (k: keyof ProtecaoForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((prev) => ({ ...prev, [k]: e.target.value }))

  function toPayload(form: ProtecaoForm) {
    return {
      nome: form.nome.trim(), slug: form.slug.trim() || undefined, descricao: form.descricao.trim() || null,
      defesa: Number(form.defesa), categoria: form.categoria, espacos: Number(form.espacos),
      proficiencia: form.proficiencia, paranormal: form.paranormal, fonteId: form.fonteId ? Number(form.fonteId) : null,
    }
  }

  function openCreate() { setForm(BLANK_PROTECAO); setModal('create'); setErr(null) }
  function openEdit(p: ProtecaoLocal) {
    setForm({ nome: p.nome, slug: p.slug, descricao: p.descricao ?? '', defesa: p.defesa, categoria: p.categoria, espacos: p.espacos, proficiencia: p.proficiencia, paranormal: p.paranormal, fonteId: p.fonte ? String(p.fonte.id) : '' })
    setModal(p); setErr(null)
  }

  function handleSubmit() {
    setErr(null)
    if (!form.nome.trim()) { setErr('Nome obrigatório'); return }
    const payload = toPayload(form)
    start(async () => {
      if (typeof modal === 'string') {
        const result = await createProtecao(payload)
        if (result.error) { setErr(result.error); return }
        setProtecoes((prev) => [...prev, result.data as ProtecaoLocal])
      } else if (modal) {
        const result = await updateProtecao(modal.id, payload)
        if (result.error) { setErr(result.error); return }
        const updated = result.data as ProtecaoLocal
        setProtecoes((prev) => prev.map((p) => p.id === updated.id ? updated : p))
      }
      setModal(null)
    })
  }

  function handleDelete(id: number, falhou: (motivo: string) => void) {
    start(async () => {
      const result = await deleteProtecao(id)
      if (result.error) { falhou(result.error); return }
      setProtecoes((prev) => prev.filter((p) => p.id !== id))
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{protecoes.length} proteção(ões) cadastrada(s)</p>
        <button onClick={openCreate} className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary/15 border border-primary/30 text-primary text-xs font-medium hover:bg-primary/25 transition-colors">
          <Plus className="h-3.5 w-3.5" /> Adicionar
        </button>
      </div>

      <EntityTable
        columns={[
          { key: 'nome', label: 'Nome', render: (p) => <span className="font-medium">{p.nome}{p.paranormal && <span className="ml-1.5 text-[10px] text-violet-400">paranormal</span>}</span> },
          { key: 'def', label: 'Defesa', render: (p) => <span className="text-xs">+{p.defesa}</span> },
          { key: 'cat', label: 'Cat.', render: (p) => <span className="text-xs">{p.categoria}</span> },
          { key: 'esp', label: 'Esp.', render: (p) => <span className="text-xs">{p.espacos}</span> },
          { key: 'prof', label: 'Prof.', render: (p) => <span className="text-xs text-muted-foreground capitalize">{p.proficiencia}</span> },
          { key: 'fonte', label: 'Fonte', render: (p) => <span className="text-xs text-muted-foreground">{p.fonte?.nome ?? '—'}</span> },
        ]}
        rows={protecoes} onEdit={openEdit} onDelete={handleDelete} isPending={isPending}
      />

      {modal !== null && (
        <Modal title={typeof modal === 'string' ? 'Nova Proteção' : 'Editar Proteção'} onClose={() => setModal(null)}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Nome"><Input value={form.nome} onChange={f('nome')} placeholder="Ex: Proteção leve" /></Field>
            <Field label="Slug (opcional)"><Input value={form.slug} onChange={f('slug')} placeholder="gerado automaticamente" /></Field>
          </div>
          <Field label="Descrição">
            <MarkdownTextarea value={form.descricao} onChange={f('descricao')} rows={4} placeholder="Descrição da proteção..." />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Defesa (bônus)"><Input type="number" min={0} max={50} value={form.defesa} onChange={f('defesa')} /></Field>
            <Field label="Categoria">
              <Select value={form.categoria} onChange={f('categoria')}>
                {CATEGORIAS_ITEM_OPT.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="Espaços"><Input type="number" min={0} max={20} step={0.5} value={form.espacos} onChange={f('espacos')} /></Field>
            <Field label="Proficiência">
              <Select value={form.proficiencia} onChange={f('proficiencia')}>
                <option value="leve">leve</option>
                <option value="pesada">pesada (inclui escudos)</option>
              </Select>
            </Field>
            <Field label="Fonte">
              <Select value={form.fonteId} onChange={f('fonteId')}>
                <option value="">—</option>
                {fontes.map((fo) => <option key={fo.id} value={fo.id}>{fo.nome}</option>)}
              </Select>
            </Field>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.paranormal} onChange={(e) => setForm((prev) => ({ ...prev, paranormal: e.target.checked }))} className="rounded border-border" />
            <span className="text-sm text-foreground">Paranormal</span>
          </label>

          {err && <p className="text-xs text-rose-400">{err}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button onClick={() => setModal(null)} className="h-8 px-3 rounded text-xs text-muted-foreground hover:text-foreground transition-colors">Cancelar</button>
            <button onClick={handleSubmit} disabled={isPending} className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors">
              {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />} Salvar
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// --- MODIFICACOES TAB --------------------------------------------------------

const APLICA_A_OPT: { id: string; rotulo: string }[] = [
  { id: 'arma_corpo_a_corpo', rotulo: 'Arma corpo a corpo' },
  { id: 'arma_disparo', rotulo: 'Arma de disparo' },
  { id: 'arma_fogo', rotulo: 'Arma de fogo' },
  { id: 'municao', rotulo: 'Munição' },
  { id: 'protecao_leve', rotulo: 'Proteção leve' },
  { id: 'protecao_pesada', rotulo: 'Proteção pesada' },
  { id: 'acessorio', rotulo: 'Acessório' },
  { id: 'camera_aura', rotulo: 'Câmera de aura' },
]

const BLANK_MODIFICACAO = { nome: '', slug: '', descricao: '', efeito: '', aplicaA: [] as string[], incrementoCategoria: 1, paranormal: false, maldicao: false, elemento: '', fonteId: '' }
type ModificacaoForm = typeof BLANK_MODIFICACAO

function ModificacoesTab({ modificacoes: initial, fontes }: { modificacoes: ModificacaoLocal[]; fontes: Fonte[] }) {
  const [modificacoes, setModificacoes] = useState(initial)
  const [modal, setModal] = useState<'create' | ModificacaoLocal | null>(null)
  const [isPending, start] = useTransition()
  const [err, setErr] = useState<string | null>(null)
  const [form, setForm] = useState<ModificacaoForm>(BLANK_MODIFICACAO)

  const f = (k: keyof ModificacaoForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((prev) => ({ ...prev, [k]: e.target.value }))

  function toggleAplica(id: string) {
    setForm((prev) => ({ ...prev, aplicaA: prev.aplicaA.includes(id) ? prev.aplicaA.filter((x) => x !== id) : [...prev.aplicaA, id] }))
  }

  function toPayload(form: ModificacaoForm) {
    return {
      nome: form.nome.trim(), slug: form.slug.trim() || undefined, descricao: form.descricao.trim(),
      efeito: form.efeito.trim() || null, aplicaA: form.aplicaA, incrementoCategoria: Number(form.incrementoCategoria),
      paranormal: form.paranormal, maldicao: form.maldicao, elemento: form.maldicao ? (form.elemento || null) : null,
      fonteId: form.fonteId ? Number(form.fonteId) : null,
    }
  }

  function openCreate() { setForm(BLANK_MODIFICACAO); setModal('create'); setErr(null) }
  function openEdit(m: ModificacaoLocal) {
    setForm({ nome: m.nome, slug: m.slug, descricao: m.descricao, efeito: m.efeito ?? '', aplicaA: m.aplicaA, incrementoCategoria: m.incrementoCategoria, paranormal: m.paranormal, maldicao: m.maldicao, elemento: m.elemento ?? '', fonteId: m.fonte ? String(m.fonte.id) : '' })
    setModal(m); setErr(null)
  }

  function handleSubmit() {
    setErr(null)
    if (!form.nome.trim()) { setErr('Nome obrigatório'); return }
    if (form.aplicaA.length === 0) { setErr('Escolha onde a modificação se aplica'); return }
    const payload = toPayload(form)
    start(async () => {
      if (typeof modal === 'string') {
        const result = await createModificacao(payload)
        if (result.error) { setErr(result.error); return }
        setModificacoes((prev) => [...prev, result.data as ModificacaoLocal])
      } else if (modal) {
        const result = await updateModificacao(modal.id, payload)
        if (result.error) { setErr(result.error); return }
        const updated = result.data as ModificacaoLocal
        setModificacoes((prev) => prev.map((m) => m.id === updated.id ? updated : m))
      }
      setModal(null)
    })
  }

  function handleDelete(id: number, falhou: (motivo: string) => void) {
    start(async () => {
      const result = await deleteModificacao(id)
      if (result.error) { falhou(result.error); return }
      setModificacoes((prev) => prev.filter((m) => m.id !== id))
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{modificacoes.length} modificação(ões) cadastrada(s)</p>
        <button onClick={openCreate} className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary/15 border border-primary/30 text-primary text-xs font-medium hover:bg-primary/25 transition-colors">
          <Plus className="h-3.5 w-3.5" /> Adicionar
        </button>
      </div>

      <EntityTable
        columns={[
          { key: 'nome', label: 'Nome', render: (m) => <span className="font-medium">{m.nome}{m.maldicao && <span className="ml-1.5 text-[10px] text-rose-400">maldição{m.elemento ? ` · ${m.elemento}` : ''}</span>}</span> },
          { key: 'efeito', label: 'Efeito', render: (m) => <span className="line-clamp-1 text-xs text-muted-foreground">{m.efeito ?? '—'}</span> },
          { key: 'aplica', label: 'Aplica-se a', render: (m) => <span className="text-xs text-muted-foreground">{m.aplicaA.map((a) => APLICA_A_OPT.find((o) => o.id === a)?.rotulo ?? a).join(', ')}</span> },
          { key: 'fonte', label: 'Fonte', render: (m) => <span className="text-xs text-muted-foreground">{m.fonte?.nome ?? '—'}</span> },
        ]}
        rows={modificacoes} onEdit={openEdit} onDelete={handleDelete} isPending={isPending}
      />

      {modal !== null && (
        <Modal title={typeof modal === 'string' ? 'Nova Modificação' : 'Editar Modificação'} onClose={() => setModal(null)}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Nome"><Input value={form.nome} onChange={f('nome')} placeholder="Ex: Certeira" /></Field>
            <Field label="Slug (opcional)"><Input value={form.slug} onChange={f('slug')} placeholder="gerado automaticamente" /></Field>
          </div>
          <Field label="Efeito (resumo de uma linha)"><Input value={form.efeito} onChange={f('efeito')} placeholder="Ex: +2 em testes de ataque." /></Field>
          <Field label="Descrição">
            <MarkdownTextarea value={form.descricao} onChange={f('descricao')} rows={5} placeholder="Texto da modificação, como no livro..." />
          </Field>
          <Field label="Aplica-se a">
            <div className="grid grid-cols-2 gap-1.5">
              {APLICA_A_OPT.map((o) => (
                <label key={o.id} className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.aplicaA.includes(o.id)} onChange={() => toggleAplica(o.id)} className="rounded border-border" />
                  <span className="text-sm text-foreground">{o.rotulo}</span>
                </label>
              ))}
            </div>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Aumenta a categoria em"><Input type="number" min={0} max={4} value={form.incrementoCategoria} onChange={f('incrementoCategoria')} /></Field>
            <Field label="Fonte">
              <Select value={form.fonteId} onChange={f('fonteId')}>
                <option value="">—</option>
                {fontes.map((fo) => <option key={fo.id} value={fo.id}>{fo.nome}</option>)}
              </Select>
            </Field>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.paranormal} onChange={(e) => setForm((prev) => ({ ...prev, paranormal: e.target.checked }))} className="rounded border-border" />
              <span className="text-sm text-foreground">Paranormal</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.maldicao} onChange={(e) => setForm((prev) => ({ ...prev, maldicao: e.target.checked }))} className="rounded border-border" />
              <span className="text-sm text-foreground">É uma maldição</span>
            </label>
          </div>
          {form.maldicao && (
            <Field label="Elemento da maldição (vazio = varia)">
              <Select value={form.elemento} onChange={f('elemento')}>
                <option value="">—</option>
                {ELEMENTOS_OPT.map((e) => <option key={e} value={e}>{e}</option>)}
              </Select>
            </Field>
          )}

          {err && <p className="text-xs text-rose-400">{err}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button onClick={() => setModal(null)} className="h-8 px-3 rounded text-xs text-muted-foreground hover:text-foreground transition-colors">Cancelar</button>
            <button onClick={handleSubmit} disabled={isPending} className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors">
              {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />} Salvar
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// --- CONDICOES TAB -----------------------------------------------------------

const BLANK_CONDICAO = { nome: '', slug: '', descricao: '', tipo: '', fonteId: '' }
type CondicaoForm = typeof BLANK_CONDICAO

function CondicoesTab({ condicoes: initial, fontes }: { condicoes: CondicaoLocal[]; fontes: Fonte[] }) {
  const [condicoes, setCondicoes] = useState(initial)
  const [modal, setModal] = useState<'create' | CondicaoLocal | null>(null)
  const [isPending, start] = useTransition()
  const [err, setErr] = useState<string | null>(null)
  const [form, setForm] = useState<CondicaoForm>(BLANK_CONDICAO)

  const f = (k: keyof CondicaoForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((prev) => ({ ...prev, [k]: e.target.value }))

  function toPayload(form: CondicaoForm) {
    return {
      nome:      form.nome.trim(),
      slug:      form.slug.trim() || undefined,
      descricao: form.descricao.trim(),
      tipo:      form.tipo.trim() || null,
      fonteId:   form.fonteId ? Number(form.fonteId) : null,
    }
  }

  function openCreate() { setForm(BLANK_CONDICAO); setModal('create'); setErr(null) }
  function openEdit(c: CondicaoLocal) {
    setForm({ nome: c.nome, slug: c.slug, descricao: c.descricao, tipo: c.tipo ?? '', fonteId: c.fonte ? String(c.fonte.id) : '' })
    setModal(c); setErr(null)
  }

  function handleSubmit() {
    setErr(null)
    if (!form.nome.trim()) { setErr('Nome obrigatório'); return }
    const payload = toPayload(form)
    start(async () => {
      if (typeof modal === 'string') {
        const result = await createCondicao(payload)
        if (result.error) { setErr(result.error); return }
        setCondicoes((prev) => [...prev, result.data as CondicaoLocal].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')))
      } else if (modal) {
        const result = await updateCondicao(modal.id, payload)
        if (result.error) { setErr(result.error); return }
        const updated = result.data as CondicaoLocal
        setCondicoes((prev) => prev.map((c) => c.id === updated.id ? updated : c))
      }
      setModal(null)
    })
  }

  function handleDelete(id: number, falhou: (motivo: string) => void) {
    start(async () => {
      const result = await deleteCondicao(id)
      if (result.error) { falhou(result.error); return }
      setCondicoes((prev) => prev.filter((c) => c.id !== id))
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{condicoes.length} condição(ões) cadastrada(s)</p>
        <button onClick={openCreate} className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary/15 border border-primary/30 text-primary text-xs font-medium hover:bg-primary/25 transition-colors">
          <Plus className="h-3.5 w-3.5" /> Adicionar
        </button>
      </div>

      <EntityTable
        columns={[
          { key: 'nome', label: 'Nome', render: (c) => <span className="font-medium">{c.nome}</span> },
          { key: 'tipo', label: 'Grupo', render: (c) => <span className="text-xs text-muted-foreground">{c.tipo ?? '—'}</span> },
          { key: 'desc', label: 'Texto', render: (c) => <span className="line-clamp-1 text-xs text-muted-foreground">{c.descricao || '—'}</span> },
          { key: 'fonte', label: 'Fonte', render: (c) => <span className="text-xs text-muted-foreground">{c.fonte?.nome ?? '—'}</span> },
        ]}
        rows={condicoes} onEdit={openEdit} onDelete={handleDelete} isPending={isPending}
      />

      {modal !== null && (
        <Modal title={typeof modal === 'string' ? 'Nova Condição' : 'Editar Condição'} onClose={() => setModal(null)}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Nome"><Input value={form.nome} onChange={f('nome')} placeholder="Ex: Abalado" /></Field>
            <Field label="Slug (opcional)"><Input value={form.slug} onChange={f('slug')} placeholder="gerado automaticamente" /></Field>
          </div>
          <Field label="Texto da regra">
            <MarkdownTextarea value={form.descricao} onChange={f('descricao')} rows={6} placeholder="O que a condição faz, como no livro..." />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Grupo (opcional)"><Input value={form.tipo} onChange={f('tipo')} placeholder="Ex: medo, mental" /></Field>
            <Field label="Fonte">
              <Select value={form.fonteId} onChange={f('fonteId')}>
                <option value="">—</option>
                {fontes.map((fo) => <option key={fo.id} value={fo.id}>{fo.nome}</option>)}
              </Select>
            </Field>
          </div>

          {err && <p className="text-xs text-rose-400">{err}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button onClick={() => setModal(null)} className="h-8 px-3 rounded text-xs text-muted-foreground hover:text-foreground transition-colors">Cancelar</button>
            <button onClick={handleSubmit} disabled={isPending} className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors">
              {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />} Salvar
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// --- MAIN --------------------------------------------------------------------

export function MestrePanel({ fontes, rituais, poderes, origens, elementos, usuarios, roles, classes, trilhas, armas, itens, condicoes, protecoes, modificacoes, currentUserId, canManageUsers }: Props) {
  const [tab, setTab] = useState<Tab>('rituais')

  const visibleTabs = TABS.filter((t) => t.id !== 'usuarios' || canManageUsers)

  return (
    <div className="space-y-6">
      <div className="flex gap-1 border-b border-border">
        {visibleTabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors',
              tab === t.id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div>
        {tab === 'elementos' && <ElementosTab elementos={elementos} />}
        {tab === 'fontes'    && <FontesTab fontes={fontes} />}
        {tab === 'rituais'   && <RituaisTab rituais={rituais} fontes={fontes} />}
        {tab === 'poderes'   && <PoderesTab poderes={poderes} fontes={fontes} elementos={elementos} />}
        {tab === 'trilhas'   && <TrilhasTab trilhas={trilhas} classes={classes} fontes={fontes} />}
        {tab === 'origens'   && <OrigensTab origens={origens} fontes={fontes} />}
        {tab === 'armas'     && <ArmasTab armas={armas} fontes={fontes} />}
        {tab === 'itens'     && <ItensTab itens={itens} fontes={fontes} />}
        {tab === 'protecoes' && <ProtecoesTab protecoes={protecoes} fontes={fontes} />}
        {tab === 'modificacoes' && <ModificacoesTab modificacoes={modificacoes} fontes={fontes} />}
        {tab === 'condicoes' && <CondicoesTab condicoes={condicoes} fontes={fontes} />}
        {tab === 'usuarios'  && canManageUsers && <UsuariosTab usuarios={usuarios} roles={roles} currentUserId={currentUserId} canManageUsers={canManageUsers} />}
      </div>
    </div>
  )
}
