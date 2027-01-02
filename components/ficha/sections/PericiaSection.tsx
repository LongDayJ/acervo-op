'use client'

import { combina } from '@/lib/busca'
import {
  ATRIBUTO_NOME,
  GRAUS,
  PERICIAS,
  atributoDaPericia,
  grauDaPericia,
  penalidadeDeCarga,
  totalDaPericia,
  bonusDeVestimenta,
  valorAtributo,
  type Atributo,
  type Grau,
} from '@/lib/ficha-rules'
import { ORDEM_ATRIBUTOS } from '@/lib/criacao'
import IconeD20 from '../IconeD20'
import { useFicha } from '../FichaContext'
import { useRoll } from '../RollContext'
import { useIniciativaNoCombate } from '../useIniciativaNoCombate'
import { useCondicoes } from '../CondicoesContext'
import { dadosDoTeste } from '@/lib/dice'
import { useModoJogo } from '../JogoContext'
import { useEdicao } from '../EdicaoContext'
import { useModoFoco } from '../FocoContext'
import { Fragment, useState } from 'react'

const NOME_COMPLETO: Record<Atributo, string> = {
  agi: 'Agilidade',
  for: 'Força',
  int: 'Intelecto',
  pre: 'Presença',
  vig: 'Vigor',
}

/** A linha inteira ganha a cor do grau de treinamento (classes literais para o Tailwind enxergar). */
const COR_LINHA: Record<Grau, string> = {
  0: 'text-foreground dark:text-slate-100',
  1: 'text-emerald-400',
  2: 'text-sky-400',
  3: 'text-fuchsia-400',
}

export default function PericiaSection() {
  const { ficha, update, podeEditar } = useFicha()
  const { rolarPericia } = useRoll()
  const iniciativa = useIniciativaNoCombate()
  const { efeitos } = useCondicoes()
  const { jogo } = useModoJogo()
  const { editando } = useEdicao()
  const [busca, setBusca] = useState('')
  const { foco, periciasDetalhadas, alternarPericias } = useModoFoco()
  // Editar precisa das colunas de treino e outros.
  const detalhada = editando || periciasDetalhadas
  // Quem só lê não rola: a Iniciativa, por exemplo, entraria no combate no lugar do jogador.
  const linhaRola = podeEditar && !detalhada
  const [escolha, setSoTreinadas] = useState<boolean | null>(null)
  const [agrupar, setAgrupar] = useState(false)
  // Sem escolha, o foco mostra só as treinadas. Com o lápis ligado nele aparecem todas, para treinar.
  const soTreinadas = (escolha ?? foco) && !(foco && editando)

  function setGrau(nome: string, grau: Grau) {
    const atual = ficha.pericias[nome]
    update({
      pericias: { ...ficha.pericias, [nome]: { ...atual, treinada: grau > 0, grau, bonus: atual?.bonus ?? 0 } },
    })
  }

  function setBonus(nome: string, value: number) {
    const atual = ficha.pericias[nome]
    update({
      pericias: {
        ...ficha.pericias,
        [nome]: { ...atual, treinada: atual?.treinada ?? false, grau: grauDaPericia(atual), bonus: value },
      },
    })
  }

  /** Troca o atributo-base da perícia nesta ficha. Voltar ao padrão remove a marca. */
  function setAtributo(nome: string, atributo: Atributo) {
    const atual = ficha.pericias[nome]
    const padrao = PERICIAS.find((p) => p.nome === nome)?.atributo
    const entrada = { ...atual, treinada: atual?.treinada ?? false, grau: grauDaPericia(atual), bonus: atual?.bonus ?? 0 }
    if (atributo === padrao) delete entrada.atributo
    else entrada.atributo = atributo
    update({ pericias: { ...ficha.pericias, [nome]: entrada } })
  }

  const linhaInput =
    'border-0 border-b border-muted-foreground/60 bg-transparent py-0.5 text-center text-sm text-inherit focus:border-primary focus:outline-none'

  const termo = busca.trim()
  const visiveis = PERICIAS.filter(({ nome }) => {
    if (termo && !combina([nome], termo)) return false
    return !soTreinadas || grauDaPericia(ficha.pericias[nome]) > 0
  })
  // Agrupado: uma seção por atributo, na ordem da ficha. Senão, a lista única de sempre.
  const grupos: { atributo: Atributo | null; itens: typeof visiveis }[] = agrupar
    ? ORDEM_ATRIBUTOS.map((a) => ({ atributo: a as Atributo | null, itens: visiveis.filter((p) => atributoDaPericia(ficha, p.nome) === a) })).filter((g) => g.itens.length > 0)
    : [{ atributo: null, itens: visiveis }]

  const renderLinha = ({ nome, atributo: atributoPadrao, somenteTreinada, carga }: (typeof PERICIAS)[number]) => {
    const atributo = atributoDaPericia(ficha, nome)
              const entry = ficha.pericias[nome]
              const grau = grauDaPericia(entry)
              const attr = valorAtributo(ficha, atributo)
              const total = totalDaPericia(ficha, nome)
              const penalidade = penalidadeDeCarga(ficha, nome)
              // Rola mesmo sem treino: quem decide se pode é a mesa. O aviso fica no título.
              const semTreino = somenteTreinada && grau === 0
              const condicao = efeitos.dados({ atributo, pericia: nome })
              const teste = dadosDoTeste(attr, condicao.valor)
              const dados = `${teste.quantidade}d20${teste.modo === 'menor' ? ' (menor)' : ''}`
              const avisoDeCondicao = condicao.valor ? ` −${condicao.valor}d20 ${condicao.causa}` : ''
              const sinal = `${total >= 0 ? '+' : '−'}${Math.abs(total)}`
              const vestimenta = bonusDeVestimenta(ficha, nome)
              const incluidos = [vestimenta ? `+${vestimenta} de vestimenta` : '', penalidade ? `${penalidade} de carga` : ''].filter(Boolean).join(' e ')
              const avisoDoTotal = incluidos ? `Inclui ${incluidos}` : undefined
              const vaiProCombate = nome === 'Iniciativa' && iniciativa.pendente
              const foraDaOrdem = nome === 'Iniciativa' && iniciativa.jaRolada
              const titulo = `${nome}${avisoDeCondicao}`
              const rolar = () => {
                if (vaiProCombate) void iniciativa.rolar(titulo, condicao.valor)
                else rolarPericia(titulo, attr, total, condicao.valor)
              }

              return (
                <tr
                  key={nome}
                  // Na visão simples a linha toda rola; o botão do d20 segue sendo o caminho do teclado.
                  onClick={linhaRola ? rolar : undefined}
                  className={`${COR_LINHA[grau]} ${linhaRola ? 'cursor-pointer hover:bg-accent' : ''}`}
                >
                  <td className="py-[2px] pr-1">
                    <button
                      type="button"
                      disabled={!podeEditar}
                      onClick={(e) => {
                        e.stopPropagation()
                        rolar()
                      }}
                      title={`Rolar ${dados} ${total >= 0 ? '+' : '−'} ${Math.abs(total)}${semTreino ? ' (exige treinamento)' : ''}${vaiProCombate ? ' e entrar na ordem do combate' : ''}${foraDaOrdem ? ' (não muda a ordem do combate)' : ''}`}
                      aria-label={`Rolar ${nome}`}
                      className="rounded p-1.5 text-inherit hover:bg-accent disabled:pointer-events-none"
                    >
                      <IconeD20 size={18} />
                    </button>
                  </td>
                  <td className={`py-[2px] pr-2 ${grau > 0 ? 'font-semibold' : ''}`}>
                    {nome}
                    {somenteTreinada && <span title="Somente treinada" className="ml-0.5 align-super text-xs">*</span>}
                    {carga && <span title="Sofre penalidade de carga" className="ml-0.5 align-super text-xs">+</span>}
                    {grau > 0 && <span className="sr-only"> (treinada)</span>}
                    {vaiProCombate && <span className="ml-1 whitespace-nowrap text-xs font-bold text-primary">combate</span>}
                    {foraDaOrdem && (
                      <span title="A iniciativa deste combate já foi definida: só o mestre rola de novo. Aqui é um teste comum." className="ml-1 whitespace-nowrap text-xs text-muted-foreground">
                        já rolada
                      </span>
                    )}
                    {condicao.valor > 0 && (
                      <span title={`${condicao.causa}: ${dados}`} className="ml-1 whitespace-nowrap text-xs font-bold text-amber-700 dark:text-amber-400">
                        −{condicao.valor}d20
                      </span>
                    )}
                  </td>
                  <td className="py-[2px] text-center text-sm text-muted-foreground">
                    {editando ? (
                      <select
                        value={atributo}
                        onChange={(e) => setAtributo(nome, e.target.value as Atributo)}
                        aria-label={`Atributo de ${nome}`}
                        className="w-16 rounded border border-primary/60 bg-background py-0.5 text-center text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                      >
                        {ORDEM_ATRIBUTOS.map((a) => (
                          <option key={a} value={a}>
                            {ATRIBUTO_NOME[a]}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span
                        className={atributo !== atributoPadrao ? 'font-bold text-primary' : ''}
                        title={atributo !== atributoPadrao ? `Atributo alterado (padrão: ${ATRIBUTO_NOME[atributoPadrao]})` : undefined}
                      >
                        {ATRIBUTO_NOME[atributo]}
                      </span>
                    )}
                  </td>
                  {detalhada ? (
                    <>
                  <td className="py-[2px] text-center">
                    <select
                      value={grau}
                      onChange={(e) => setGrau(nome, Number(e.target.value) as Grau)}
                      disabled={jogo || !editando}
                      aria-label={`Grau de treinamento em ${nome}`}
                      title={editando ? undefined : 'Ligue o lápis para alterar o treino'}
                      className={`w-14 ${linhaInput} ${grau === 0 ? 'text-muted-foreground' : ''} ${editando ? '' : 'appearance-none disabled:opacity-100 border-transparent!'}`}
                    >
                      {GRAUS.map((g) => (
                        <option key={g.grau} value={g.grau} className="bg-background text-foreground">
                          {g.bonus}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-[2px] text-center">
                    <input
                      type="number"
                      value={entry?.bonus ?? 0}
                      onChange={(e) => setBonus(nome, Math.trunc(Number(e.target.value)) || 0)}
                      readOnly={jogo || !editando}
                      tabIndex={editando ? 0 : -1}
                      title={editando ? undefined : 'Ligue o lápis para alterar os bônus'}
                      aria-label={`Outros bônus de ${nome}`}
                      className={`w-12 ${linhaInput} ${editando ? '' : 'cursor-default border-transparent! focus:border-transparent!'} ${(entry?.bonus ?? 0) === 0 ? 'text-muted-foreground' : ''} [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none`}
                    />
                  </td>
                  <td
                    className={`py-[2px] pl-1 text-center text-base font-bold ${penalidade ? 'text-amber-400' : ''}`}
                    title={`${dados} ${sinal}${avisoDoTotal ? ` (${avisoDoTotal.toLowerCase()})` : ''}`}
                  >
                    {sinal}
                  </td>
                    </>
                  ) : (
                    <td
                      className={`whitespace-nowrap py-[2px] pl-1 pr-2 text-right text-base font-bold tabular-nums ${penalidade ? 'text-amber-400' : ''}`}
                      title={avisoDoTotal}
                    >
                        {teste.quantidade}d20{teste.modo === 'menor' && <span className="text-xs font-normal"> menor</span>} {sinal}
                    </td>
                  )}
                </tr>
              )
  }

  return (
    <section className="pb-1" aria-label="Perícias">
      <h2 className="mb-3 border-b-2 border-primary px-2 py-1 text-center text-base font-bold uppercase tracking-wider text-foreground max-sm:sr-only">Perícias</h2>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar perícia"
          aria-label="Buscar perícia"
          className="min-h-9 min-w-0 basis-full border-0 border-b border-muted-foreground/60 bg-transparent px-0 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
        />
        <button
          type="button"
          aria-pressed={agrupar}
          onClick={() => setAgrupar((v) => !v)}
          title="Separar as perícias por atributo, com divisores"
          className={`min-h-9 max-sm:min-h-11 flex-1 whitespace-nowrap rounded border border-border px-3 text-xs ${agrupar ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'}`}
        >
          Por atributo
        </button>
        <button
          type="button"
          aria-pressed={detalhada}
          disabled={editando}
          onClick={alternarPericias}
          title={editando ? 'Com o lápis ligado a visão é sempre a detalhada' : 'Mostrar treino e outros bônus em colunas'}
          className={`min-h-9 max-sm:min-h-11 flex-1 whitespace-nowrap rounded border border-border px-3 text-xs disabled:opacity-60 ${detalhada ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'}`}
        >
          Detalhada
        </button>
        <button
          type="button"
          aria-pressed={soTreinadas}
          disabled={foco && editando}
          onClick={() => setSoTreinadas(!soTreinadas)}
          title={foco && editando ? 'No modo foco com o lápis ligado aparecem todas, para treinar' : 'Mostrar só as perícias treinadas'}
          className={`min-h-9 max-sm:min-h-11 flex-1 whitespace-nowrap rounded border border-border px-3 text-xs disabled:opacity-60 ${soTreinadas ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'}`}
        >
          Treinadas
        </button>
      </div>
      <p className="mb-1 text-xs text-muted-foreground">
        <span className="font-semibold">*</span> só treinada · <span className="font-semibold">+</span> penalidade de carga · nome em destaque: treinada
        {!detalhada && ' · dos dados, fica o maior'}
      </p>
      {iniciativa.erro && <p role="alert" className="mb-1 text-xs text-destructive">{iniciativa.erro}</p>}
      <div className="overflow-x-auto">
        <table className={`w-full text-[15px] ${detalhada ? 'min-w-[24rem]' : ''}`}>
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-foreground dark:text-slate-100">
              <th className="w-9 pb-1" />
              <th className="pb-1 font-semibold">Perícia</th>
              <th className="pb-1 text-center font-semibold">Atrib.</th>
              {detalhada ? (
                <>
                  <th className="pb-1 text-center font-semibold">Treino</th>
                  <th className="pb-1 text-center font-semibold">Outros</th>
                  <th className="pb-1 text-center font-semibold">Total</th>
                </>
              ) : (
                <th className="pb-1 pr-2 text-right font-semibold">Rolagem</th>
              )}
            </tr>
          </thead>
          <tbody>
            {grupos.map((g) => (
              <Fragment key={g.atributo ?? 'todas'}>
                {g.atributo && (
                  <tr>
                    <th
                      colSpan={detalhada ? 6 : 4}
                      scope="colgroup"
                      className="border-t border-border pb-1 pt-3 text-left text-xs font-bold uppercase tracking-wider text-foreground"
                    >
                      {NOME_COMPLETO[g.atributo]} <span className="font-normal text-muted-foreground">({ATRIBUTO_NOME[g.atributo]})</span>
                    </th>
                  </tr>
                )}
                {g.itens.map(renderLinha)}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      {busca.trim() || soTreinadas ? (
        <p className="mt-2 text-xs text-muted-foreground">
          {soTreinadas && !PERICIAS.some(({ nome }) => grauDaPericia(ficha.pericias[nome]) > 0)
            ? 'Nenhuma perícia treinada ainda. Desligue "Treinadas" para treinar.'
            : 'Filtro ligado: algumas perícias podem estar escondidas.'}
        </p>
      ) : null}
      <p className="mt-2 text-xs text-muted-foreground">Cor da linha: verde treinado, azul veterano, rosa expert.</p>
    </section>
  )
}
