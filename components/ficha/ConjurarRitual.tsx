'use client'

/** Conjurar no cartão do ritual: escolhe a forma, gasta os PE e cobra o Custo do Paranormal. */

import { useEffect, useState } from 'react'
import { TriangleAlert, Undo2 } from 'lucide-react'
import {
  avaliarConjuracao,
  custoDoMedo,
  custoDoParanormal,
  devolver,
  dtDoParanormal,
  ehDeMedo,
  formasDoRitual,
  gastar,
  materiaisDoRitual,
  ROTULO_DA_FORMA,
  type Forma,
  type PerdaDeSanidade,
} from '@/lib/conjuracao'
import { atributoDaPericia, totalDaPericia, usaDeterminacao, valorAtributo } from '@/lib/ficha-rules'
import type { EquipItem, FichaPersonagem, Modificacao } from '@/lib/types'
import { useCondicoes } from './CondicoesContext'
import { useDesfazer } from './DesfazerContext'
import { useFicha } from './FichaContext'
import { useRoll } from './RollContext'

/** O resultado só aparece quando o dado do aviso para de girar. */
const ESPERA_DO_DADO_MS = 1100
const PERICIA = 'Ocultismo'

const foco = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'

interface Conjuracao {
  custo: number
  /** Devolve só o que esta conjuração tirou. */
  reverter: (ficha: FichaPersonagem) => Partial<FichaPersonagem>
  /** Id do desfazer geral da ficha. */
  oferta: number
  perda: PerdaDeSanidade
  /** Catalisador que saiu do inventário e de onde. */
  consumido?: { item: EquipItem; indice: number; nome: string }
  /** Ausente em ritual de Medo: não há teste. */
  teste?: { total: number; dt: number }
}

interface Props {
  nome: string
  circulo: number
  elementos: string[]
  modificacoes: Modificacao[]
}

function textoDaPerda({ sanidade, permanente }: PerdaDeSanidade, semSanidade: boolean): string {
  if (semSanidade) return sanidade === 0 ? 'Nenhum PD a mais perdido.' : `Perdeu mais ${sanidade + permanente} PD.`
  if (sanidade === 0) return 'Nenhuma Sanidade perdida.'
  return `Perdeu ${sanidade} de Sanidade${permanente > 0 ? ` e mais ${permanente} para sempre` : ''}.`
}

export default function ConjurarRitual({ nome, circulo, elementos, modificacoes }: Props) {
  const { ficha, update } = useFicha()
  const { oferecer, dispensar } = useDesfazer()
  const { rolarPericia } = useRoll()
  const { efeitos, combate, anotacoes } = useCondicoes()
  const [forma, setForma] = useState<Forma>('padrao')
  /** Nome do catalisador escolhido; vazio = nenhum. */
  const [catalisador, setCatalisador] = useState('')
  const [feita, setFeita] = useState<Conjuracao | null>(null)
  const [rolando, setRolando] = useState(false)

  useEffect(() => {
    if (!rolando) return
    const t = setTimeout(() => setRolando(false), ESPERA_DO_DADO_MS)
    return () => clearTimeout(t)
  }, [rolando])

  const semSanidade = usaDeterminacao(ficha)
  const moeda = semSanidade ? 'PD' : 'PE'
  const medo = ehDeMedo(elementos)
  const formas = formasDoRitual(circulo, modificacoes, efeitos.custoPe.valor)
  // Se o ritual for editado e perder a forma escolhida, volta à padrão.
  const opcao = formas.find((f) => f.forma === forma) ?? formas[0]
  const condicoes = [...combate.doMestre, ...combate.doJogador, ...anotacoes]
  const materiais = materiaisDoRitual(ficha, elementos)
  // Sem componentes, um catalisador é obrigatório: vale o primeiro até o jogador trocar.
  const escolhido = materiais.catalisadores.find((c) => c.nome === catalisador) ?? (materiais.precisaDeCatalisador ? materiais.catalisadores[0] : undefined)
  const { bloqueios, avisos } = avaliarConjuracao(ficha, { elementos, circulo, materiais, comCatalisador: escolhido !== undefined, opcao, condicoes })

  function conjurar() {
    if (bloqueios.length > 0) return
    let perda: PerdaDeSanidade
    let teste: Conjuracao['teste']
    if (medo) {
      perda = custoDoMedo(opcao.custo, opcao.forma)
    } else {
      const atributo = atributoDaPericia(ficha, PERICIA)
      const { valor, causa } = efeitos.dados({ atributo, pericia: PERICIA })
      const titulo = `${PERICIA}: ${nome}${valor ? ` −${valor}d20 ${causa}` : ''}`
      const { total } = rolarPericia(titulo, valorAtributo(ficha, atributo), totalDaPericia(ficha, PERICIA), valor)
      teste = { total, dt: dtDoParanormal(opcao.custo) }
      perda = custoDoParanormal(opcao.custo, total)
      setRolando(true)
    }
    const { patch, gasto } = gastar(ficha, opcao.custo, perda)
    const consumido = escolhido && { item: ficha.itens[escolhido.indice], indice: escolhido.indice, nome: escolhido.nome }
    update({ ...patch, ...(consumido ? { itens: ficha.itens.filter((_, i) => i !== consumido.indice) } : {}) })
    const reverter = (f: FichaPersonagem) => ({
      ...devolver(f, gasto),
      ...(consumido ? { itens: [...f.itens.slice(0, consumido.indice), consumido.item, ...f.itens.slice(consumido.indice)] } : {}),
    })
    const oferta = oferecer({ texto: `Conjurou ${nome}: −${opcao.custo} ${moeda}`, reverter, aoDesfazer: limpar })
    setCatalisador('')
    setFeita({ custo: opcao.custo, reverter, oferta, perda, consumido, teste })
  }

  function limpar() {
    setFeita(null)
    setRolando(false)
  }

  function desfazer() {
    if (!feita) return
    update(feita.reverter(ficha))
    dispensar(feita.oferta)
    limpar()
  }

  if (feita) {
    const { custo, perda, teste, consumido } = feita
    return (
      <div className="space-y-2 border-t border-white/25 bg-black/50 p-3 text-sm">
        <div role="status" className="space-y-0.5">
          <p className="font-bold">
            Conjurado: −{custo} {moeda}
          </p>
          {consumido && <p>Catalisador consumido: {consumido.nome}.</p>}
          {rolando ? (
            <p>Rolando {PERICIA}…</p>
          ) : (
            <p>
              {teste && `${PERICIA} ${teste.total} contra DT ${teste.dt}: ${perda.sanidade > 0 ? 'falhou' : 'passou'}. `}
              {textoDaPerda(perda, semSanidade)}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={desfazer} className={`flex min-h-9 items-center gap-1.5 rounded-md border border-white/60 px-3 text-xs font-semibold hover:bg-white/10 ${foco}`}>
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            Desfazer
          </button>
          <button type="button" onClick={() => setFeita(null)} disabled={rolando} className={`min-h-9 rounded-md px-3 text-xs font-semibold hover:bg-white/10 disabled:opacity-50 ${foco}`}>
            Conjurar de novo
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-2.5 border-t border-white/25 bg-black/50 p-3 text-sm">
      {formas.length > 1 && (
        <div role="group" aria-label={`Forma de ${nome}`} className="flex flex-wrap gap-1.5">
          {formas.map((f) => (
            <button
              key={f.forma}
              type="button"
              aria-pressed={f.forma === opcao.forma}
              onClick={() => setForma(f.forma)}
              className={`min-h-10 flex-1 whitespace-nowrap rounded-md border px-2 text-xs font-semibold ${foco} ${
                f.forma === opcao.forma ? 'border-white bg-white text-black' : 'border-white/50 hover:bg-white/10'
              }`}
            >
              {ROTULO_DA_FORMA[f.forma]} <span className="font-extrabold tabular-nums">{f.custo}</span>
            </button>
          ))}
        </div>
      )}

      {materiais.catalisadores.length > 0 && (
        <label className="grid gap-1 text-xs font-semibold">
          Catalisador
          <select
            value={escolhido?.nome ?? ''}
            onChange={(e) => setCatalisador(e.target.value)}
            className={`min-h-10 w-full min-w-0 rounded-md border border-white/50 bg-black/60 px-2 text-white [&>option]:bg-neutral-900 ${foco}`}
          >
            {!materiais.precisaDeCatalisador && <option value="">Nenhum</option>}
            {materiais.catalisadores.map((c) => (
              <option key={c.nome} value={c.nome}>
                {c.nome}
              </option>
            ))}
          </select>
          {escolhido && (
            <span className="font-medium text-amber-200">
              {escolhido.efeito} {materiais.precisaDeCatalisador ? 'Sem componentes, ele é obrigatório e sai do inventário.' : 'Sai do inventário ao conjurar.'}
            </span>
          )}
        </label>
      )}

      {avisos.length > 0 && (
        <ul className="space-y-1 text-xs font-medium text-amber-200">
          {avisos.map((a) => (
            <li key={a} className="flex items-start gap-1.5">
              <TriangleAlert className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {a}
            </li>
          ))}
        </ul>
      )}

      <p className="text-xs text-white/85">
        {medo
          ? `Medo: sem teste. ${textoDaPerda(custoDoMedo(opcao.custo, opcao.forma), semSanidade).replace('Perdeu', 'Perde')}`
          : `Rola ${PERICIA} DT ${dtDoParanormal(opcao.custo)}. ${
              semSanidade
                ? `Falha perde mais ${opcao.custo} PD; por 5 ou mais, ${opcao.custo + 1} PD.`
                : `Falha perde ${opcao.custo} de Sanidade; por 5 ou mais, também 1 para sempre.`
            }`}
      </p>

      {bloqueios.map((b) => (
        <p key={b} className="text-xs font-bold text-red-200">
          {b}
        </p>
      ))}
      <button
        type="button"
        onClick={conjurar}
        disabled={bloqueios.length > 0}
        className={`min-h-10 w-full rounded-md bg-white text-sm font-bold text-black hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-40 ${foco}`}
      >
        Gastar {opcao.custo} {moeda} {escolhido && '+ catalisador '}e conjurar
      </button>
      {efeitos.custoPe.valor > 0 && <p className="text-xs text-white/85">Já inclui +{efeitos.custoPe.valor} de {efeitos.custoPe.causa}.</p>}
    </div>
  )
}
