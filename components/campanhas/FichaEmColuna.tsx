'use client'

import { X } from 'lucide-react'
import Link from 'next/link'
import FichaAvatarImg from '@/components/ficha/FichaAvatarImg'
import { MarkdownText } from '@/components/markdown-text'
import { btnPrimary } from '@/components/ui-classes'
import { defesaAtual } from '@/lib/ficha-rules'
import { ATRIBUTOS, ListaDeAtaques, ListaDeHabilidades, periciasTreinadas, temAtaques, useFichaVisao } from './FichaMiniPainel'
import { BarrasDoAgente, ClasseENex, Morrendo, type Agente } from './RecursosDoAgente'

function Parte({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="space-y-1">
      <h3 className="font-titulo text-lg font-bold text-foreground">{titulo}</h3>
      {children}
    </section>
  )
}

/** Defesa, atributos, perícias, ataques e habilidades. Na ficha de outro jogador, só a aparência. */
export function DetalhesDaFicha({ agente, comBotao }: { agente: Agente; comBotao?: boolean }) {
  // Mudou um número na lista (dano no combate, por exemplo): busca a ficha de novo.
  const r = agente.recursos
  const { ficha, erro } = useFichaVisao(agente.id, r ? `${r.pv}-${r.pe}-${r.san?.atual}-${agente.defesa}` : '')

  if (erro) return <p role="alert" className="text-sm text-destructive">{erro}</p>
  if (!ficha) return <p role="status" className="text-sm text-muted-foreground">Carregando ficha…</p>

  const botao = comBotao && (
    <Link href={`/fichas/${agente.codigo}`} className={btnPrimary}>
      Abrir ficha
    </Link>
  )

  if (ficha.visao === 'reduzida') {
    return (
      <div className="space-y-4">
        <Parte titulo="Aparência">
          {ficha.aparenciaTexto ? <MarkdownText text={ficha.aparenciaTexto} quebras /> : <p className="text-sm text-muted-foreground">Sem descrição.</p>}
        </Parte>
        <p className="text-xs text-muted-foreground">Você vê apenas o nome e a aparência das fichas dos outros jogadores.</p>
        {botao}
      </div>
    )
  }

  const treinadas = periciasTreinadas(ficha)
  return (
    <div className="space-y-4">
      <p className="flex items-center justify-between">
        <span className="font-titulo text-lg font-bold text-foreground">Defesa</span>
        <span className="font-titulo text-2xl font-bold tabular-nums text-foreground">{defesaAtual(ficha)}</span>
      </p>
      <dl className="grid grid-cols-5 divide-x divide-border rounded border border-border text-center">
        {ATRIBUTOS.map((a) => (
          <div key={a.campo} className="flex flex-col-reverse py-2">
            <dt className="text-xs text-muted-foreground">{a.rotulo}</dt>
            <dd className="font-titulo text-xl font-bold tabular-nums text-foreground">{ficha[a.campo]}</dd>
          </div>
        ))}
      </dl>
      {treinadas.length > 0 && (
        <Parte titulo="Perícias treinadas">
          <ul className="grid grid-cols-2 gap-x-5 text-sm">
            {treinadas.map((t) => (
              <li key={t.nome} className="flex justify-between gap-2 border-b border-border/60 py-1.5">
                <span className="min-w-0 break-words text-foreground">{t.nome}</span>
                <span className="shrink-0 font-semibold tabular-nums text-foreground">
                  {t.bonus >= 0 ? '+' : '−'}
                  {Math.abs(t.bonus)}
                </span>
              </li>
            ))}
          </ul>
        </Parte>
      )}
      {temAtaques(ficha) && (
        <Parte titulo="Ataques">
          <ListaDeAtaques ficha={ficha} />
        </Parte>
      )}
      <Parte titulo="Habilidades">
        <ListaDeHabilidades ficha={ficha} />
      </Parte>
      {botao}
    </div>
  )
}

/** Ficha do agente escolhido, em uma coluna ao lado da lista. */
export default function FichaEmColuna({ agente, onFechar, acoes }: { agente: Agente; onFechar: () => void; acoes?: React.ReactNode }) {
  return (
    <aside
      aria-label={`Ficha de ${agente.nome}`}
      // O cabeçalho do site ocupa 52px.
      className="sticky top-[68px] max-h-[calc(100dvh-84px)] space-y-4 overflow-y-auto rounded-lg border border-border bg-card p-4"
    >
      <div className="flex items-start gap-4">
        <FichaAvatarImg fichaId={agente.id} temAvatar={agente.temAvatar} nome={agente.nome} size={112} />
        <div className="min-w-0 flex-1">
          <h2 className="break-words font-titulo text-2xl font-bold leading-tight text-foreground">{agente.nome}</h2>
          <ClasseENex agente={agente} />
          <p className="text-sm text-muted-foreground">
            {agente.donoNome} {agente.morrendo !== null && <Morrendo turnos={agente.morrendo} />}
          </p>
          <Link href={`/fichas/${agente.codigo}`} className={`${btnPrimary} mt-2`}>
            Abrir ficha
          </Link>
        </div>
        <button
          type="button"
          onClick={onFechar}
          aria-label="Fechar a ficha"
          className="-mr-2 -mt-2 flex size-10 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>
      {acoes}
      {agente.recursos && <BarrasDoAgente recursos={agente.recursos} />}
      <DetalhesDaFicha agente={agente} />
    </aside>
  )
}
