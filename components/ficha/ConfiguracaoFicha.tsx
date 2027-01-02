'use client'

import { useEffect, useRef } from 'react'
import type { FichaPersonagem, RegrasCampanha } from '@/lib/types'
import { nivelDeExposicao, semTreinamento } from '@/lib/ficha-rules'
import { useFicha } from './FichaContext'
import { useModoJogo } from './JogoContext'
import { useModoFoco } from './FocoContext'
import { SugestaoDeRecursos } from './sections/StatsSection'

type CampoRegra = 'regraNexExperiencia' | 'regraMunicao' | 'regraSemSanidade' | 'regraPatente' | 'regraCriticoBrutal'

const CHAVE_DA_CAMPANHA: Record<CampoRegra, keyof RegrasCampanha> = {
  regraNexExperiencia: 'nexExperiencia',
  regraMunicao: 'municao',
  regraSemSanidade: 'semSanidade',
  regraPatente: 'patente',
  regraCriticoBrutal: 'criticoBrutal',
}

interface Regra {
  campo: CampoRegra
  titulo: string
  /** Página do livro; regra da mesa não tem. */
  fonte?: string
  descricao: string
}

// Regra da mesa: fica no alto, junto das outras opções da ficha.
const CRITICO_BRUTAL: Regra = {
  campo: 'regraCriticoBrutal',
  titulo: 'Crítico brutal',
  descricao: 'No crítico, os dados de dano da arma valem o máximo e só os dados do multiplicador são rolados. Com 1d12 em x2: 12 + 1d12.',
}

// Mesmas opções do quadro "Regras opcionais" da ficha de papel.
const REGRAS: Regra[] = [
  {
    campo: 'regraNexExperiencia',
    titulo: 'NEX & Experiência',
    fonte: 'SaH, p. 98',
    descricao:
      'Nível de experiência (1 a 20) no lugar do NEX para PV, PE, SAN, limite de PE por turno e pré-requisitos. O NEX passa a ser só a exposição ao Outro Lado.',
  },
  {
    campo: 'regraMunicao',
    titulo: 'Contagem de munição',
    fonte: 'OPRPG, p. 174',
    descricao:
      'Cada ataque gasta 1 de munição e recarregar (ação de movimento) tira do pacote no inventário. Cada pacote rende 20 ataques (foguete, 1). Desligada, o pacote dura cenas.',
  },
  {
    campo: 'regraSemSanidade',
    titulo: 'Jogando sem Sanidade',
    fonte: 'SaH, p. 104',
    descricao:
      'Pontos de Determinação (PD) tomam o lugar de PE e Sanidade: a barra de Sanidade some, a de Esforço vira Determinação e não existe mais enlouquecendo.',
  },
  {
    campo: 'regraPatente',
    titulo: 'Evolução por patente',
    fonte: 'SaH, p. 108',
    descricao:
      'Patente e pontos de prestígio no lugar de NEX. PV e PD máximos saem da classe, da patente, do Vigor e da Presença. Também usa PD.',
  },
]

/** Painel de regras opcionais da ficha. Abre pelo ícone de engrenagem. */
export default function ConfiguracaoFicha({
  aberto,
  onFechar,
  podeEditar,
  regrasDaCampanha,
}: {
  aberto: boolean
  onFechar: () => void
  podeEditar: boolean
  /** Campanha que padroniza as regras: a ficha as segue e não pode mudá-las. */
  regrasDaCampanha: RegrasCampanha | null
}) {
  const { ficha, update } = useFicha()
  const { jogo, alternar: alternarJogo } = useModoJogo()
  const { colunas, mudarColunas } = useModoFoco()
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (aberto && !el.open) el.showModal()
    if (!aberto && el.open) el.close()
  }, [aberto])

  function alternar(campo: CampoRegra, valor: boolean) {
    const patch: Partial<FichaPersonagem> = { [campo]: valor }
    // Ao ligar NEX & Experiência, o nível de experiência parte do nível de exposição atual (1 nível = 5% de NEX).
    if (campo === 'regraNexExperiencia' && valor) {
      patch.nivelExperiencia = semTreinamento(ficha) ? 0 : ficha.nex !== null && ficha.nex >= 5 ? Math.min(20, nivelDeExposicao(ficha.nex)) : 1
    }
    update(patch)
  }

  function itemDeRegra(r: Regra) {
    const id = `regra-${r.campo}`
    return (
      <li key={r.campo} className="rounded border border-border p-3">
        <label htmlFor={id} className="flex cursor-pointer items-start gap-3">
          <input
            id={id}
            type="checkbox"
            checked={regrasDaCampanha ? regrasDaCampanha[CHAVE_DA_CAMPANHA[r.campo]] : Boolean(ficha[r.campo])}
            disabled={!podeEditar || regrasDaCampanha !== null}
            onChange={(e) => alternar(r.campo, e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--primary)]"
          />
          <span className="min-w-0">
            <span className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-sm font-semibold">{r.titulo}</span>
              {r.fonte && <span className="text-xs text-muted-foreground">{r.fonte}</span>}
            </span>
            <span className="mt-0.5 block text-xs text-muted-foreground">{r.descricao}</span>
          </span>
        </label>
      </li>
    )
  }

  return (
    <dialog
      ref={ref}
      onClose={onFechar}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close()
      }}
      aria-labelledby="config-titulo"
      className="m-auto w-[min(30rem,calc(100vw-2rem))] rounded-lg border border-border bg-card p-5 text-foreground backdrop:bg-black/60"
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 id="config-titulo" className="text-base font-semibold">
            Configurações da ficha
          </h2>
          <p className="text-xs text-muted-foreground">As regras opcionais valem só para esta ficha.</p>
        </div>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Fechar configurações"
          className="flex h-9 w-9 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          ✕
        </button>
      </div>

      {!podeEditar && (
        <p className="mb-3 rounded border border-border bg-muted/60 px-2 py-1.5 text-xs text-muted-foreground">
          Somente leitura: só quem pode editar a ficha altera as regras.
        </p>
      )}

      {regrasDaCampanha && (
        <p className="mb-3 rounded border border-primary/40 bg-primary/10 px-2 py-1.5 text-xs text-primary-forte">
          As regras opcionais desta ficha são definidas pela campanha. Só o mestre as altera.
        </p>
      )}

      {/* Preferência de tela: vale também para quem só está lendo a ficha. */}
      <fieldset className="mb-4 rounded border border-border p-3">
        <legend className="px-1 text-sm font-semibold">Visualização</legend>
        <div className="flex gap-2">
          {([3, 4] as const).map((n) => (
            <label
              key={n}
              className={`flex min-h-9 flex-1 cursor-pointer items-center justify-center rounded border text-sm font-semibold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${
                colunas === n ? 'border-primary bg-primary/10 text-primary-forte' : 'border-border hover:bg-accent'
              }`}
            >
              <input type="radio" name="config-colunas" checked={colunas === n} onChange={() => mudarColunas(n)} className="sr-only" />
              {n} colunas
            </label>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground">
          Em 3 colunas, o inventário vira uma aba e a descrição vira uma aba ao lado do agente. Não vale no modo foco. Vale neste navegador.
        </p>
      </fieldset>

      {podeEditar && (
        <div className="mb-4 rounded border border-border p-3">
          <label htmlFor="config-modo-jogo" className="flex cursor-pointer items-start gap-3">
            <input
              id="config-modo-jogo"
              type="checkbox"
              role="switch"
              checked={jogo}
              onChange={alternarJogo}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--primary)]"
            />
            <span className="min-w-0">
              <span className="text-sm font-semibold">Modo de jogo</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                Trava a construção do personagem (identidade, atributos, perícias, máximos, NEX e defesa) e deixa só o que se usa na mesa. Vale neste navegador.
              </span>
            </span>
          </label>
        </div>
      )}

      {podeEditar && (
        <div className="mb-4 empty:hidden">
          <SugestaoDeRecursos />
        </div>
      )}

      <div className="mb-4 rounded border border-border p-3">
        <label htmlFor="config-patente-automatica" className="flex cursor-pointer items-start gap-3">
          <input
            id="config-patente-automatica"
            type="checkbox"
            role="switch"
            checked={ficha.patenteAutomatica !== false}
            disabled={!podeEditar}
            onChange={(e) => update({ patenteAutomatica: e.target.checked })}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--primary)]"
          />
          <span className="min-w-0">
            <span className="text-sm font-semibold">Patente automática</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              A patente sai dos pontos de prestígio. Desligada, os pontos ficam travados e você escolhe a patente no inventário, com o lápis ligado.
            </span>
          </span>
        </label>
      </div>

      <ul className="mb-4">{itemDeRegra(CRITICO_BRUTAL)}</ul>

      <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Regras opcionais</h3>
      <ul className="space-y-2">
        {REGRAS.map(itemDeRegra)}
      </ul>
    </dialog>
  )
}
