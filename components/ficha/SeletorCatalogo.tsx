'use client'

import { combina } from '@/lib/busca'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown, Plus, Search, X } from 'lucide-react'
import type { ActionResult } from '@/lib/api'
import type { ItemCatalogo } from '@/actions/catalogo'
import { getElementStyle } from '@/lib/utils'
import { RitualSymbol } from '@/components/ritual-detail'
import { CabecalhoRitual, CorpoRitual, nomeDoRitual } from './RitualVisual'
import { ROMANOS } from '@/components/ritual-detail'
import { FundoDoElemento, texturaDoElemento } from './texturas-de-ritual'
import { CabecalhoHabilidade } from './HabilidadeVisual'
import { comElemento, type ElementoDeComponente } from '@/lib/componentes'
import { comPericia, lerItemDePericia } from '@/lib/kit'
import { Icone, iconeDaArmaPorNome, iconeDoEquipamentoPorNome } from './EspacosDeCarga'

interface Props {
  titulo: string
  carregar: () => Promise<ActionResult<ItemCatalogo[]>>
  /** Quais itens do catálogo entram neste seletor. */
  filtro: (i: ItemCatalogo) => boolean
  /** Grupo de filtro rápido de cada item (tipo do poder, elemento...). */
  grupo: (i: ItemCatalogo) => string
  /** Nomes que a ficha já tem, para marcar como adicionados. */
  jaTem: (i: ItemCatalogo) => boolean
  /** Ritual de vários elementos: quais a ficha já tem (dá para aprender um por elemento). */
  elementosNaFicha?: (i: ItemCatalogo) => string[]
  /** Quando informado, o que já está na ficha pode ser tirado por aqui (ritual de vários elementos: um por vez). */
  onRemover?: (i: ItemCatalogo, elemento?: string) => void
  /** Quando informado, dá para adicionar repetido: mostra quantos já há, sem bloquear. */
  quantidade?: (i: ItemCatalogo) => number
  /** Nome (já com a perícia) que a ficha não pode receber: a opção aparece desligada. */
  indisponivel?: (nome: string) => boolean
  onEscolher: (i: ItemCatalogo) => void
  onFechar: () => void
  /** Cartões com painel ao lado em vez de lista (rituais já vêm assim). */
  grade?: boolean
  /** Resumo fixo acima do rodapé (ex.: carga e limites do inventário). */
  indicador?: ReactNode
}

const LIMITE_DA_LISTA = 100

/** No cartão cabem seis caixas; "Combate" vai por último porque é o primeiro a sobrar. O painel mostra tudo. */
const NO_CARTAO = ['Dano', 'Crítico', 'Alcance', 'Empunhadura', 'Capacidade', 'Propriedades', 'Combate']

function dadosDoCartao(dados: NonNullable<ItemCatalogo['atributos']>): NonNullable<ItemCatalogo['atributos']> {
  if (dados.length <= 6) return dados
  const tipo = dados.find((d) => d.rotulo === 'Tipo de dano')?.valor
  return NO_CARTAO.flatMap((rotulo) => dados.filter((d) => d.rotulo === rotulo))
    .slice(0, 6)
    // O tipo de dano divide a caixa do dano: "4d6 balístico".
    .map((d) => (d.rotulo === 'Dano' && tipo ? { ...d, valor: `${d.valor} ${tipo.toLowerCase()}` } : d))
}

/** "Itens amaldiçoados" vira "Amaldiçoados": o título do modal já diz que são itens. */
function rotuloDaAba(grupo: string): string {
  const curto = grupo.replace(/^itens\s+/i, '')
  return curto.charAt(0).toUpperCase() + curto.slice(1)
}

const NOME_SOBRE_FUNDO = 'break-words [overflow-wrap:anywhere] font-serif text-lg font-bold leading-tight text-white'

/**
 * Modal para escolher itens do acervo do site (poderes). A lista é baixada ao abrir. Dá para
 * adicionar vários sem fechar; o que a ficha já tem aparece marcado.
 */
export default function SeletorCatalogo({ titulo, carregar, filtro, grupo, jaTem, onEscolher, onFechar, indicador, quantidade, elementosNaFicha, onRemover, indisponivel, grade = false }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const listaRef = useRef<HTMLDivElement>(null)
  const [lista, setLista] = useState<ItemCatalogo[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [termo, setTermo] = useState('')
  const [grupoAtivo, setGrupoAtivo] = useState<string | null>(null)
  const [aberto, setAberto] = useState<string | null>(null)
  const [filtros, setFiltros] = useState<Record<string, string>>({})
  const [ordem, setOrdem] = useState<'nome' | 'categoria'>('nome')
  /** Entrada em que o "+" foi clicado: as tarjas dela viram as opções de elemento. */
  const [escolhendo, setEscolhendo] = useState<string | null>(null)
  /** Tarja sob o ponteiro: o símbolo mostra a variante dela antes de adicionar. */
  const [previa, setPrevia] = useState<{ chave: string; elemento: string } | null>(null)

  useEffect(() => {
    const el = ref.current
    if (el && !el.open) el.showModal()
  }, [])

  useEffect(() => {
    let vivo = true
    carregar().then((r) => {
      if (!vivo) return
      if (r.ok) setLista(r.data.filter(filtro))
      else setErro(r.error)
    })
    return () => {
      vivo = false
    }
    // O filtro e o carregador não mudam enquanto o modal está aberto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const encontrados = useMemo(() => {
    if (!lista) return []
    const t = termo.trim()
    return lista
      .filter((i) => !t || combina([i.nome, i.descricao], t))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  }, [lista, termo])

  /** Abas, cada uma com a quantidade de entradas que batem com a busca. */
  const grupos = useMemo(() => {
    const totais = new Map<string, number>()
    lista?.forEach((i) => totais.set(grupo(i), 0))
    encontrados.forEach((i) => totais.set(grupo(i), (totais.get(grupo(i)) ?? 0) + 1))
    return [...totais].sort(([a], [b]) => a.localeCompare(b, 'pt-BR'))
  }, [lista, encontrados, grupo])

  // Se a aba escolhida não tem resultado para a busca, mostra a primeira que tem.
  const abaAtiva =
    grupos.find(([g, total]) => g === grupoAtivo && total > 0)?.[0] ?? grupos.find(([, total]) => total > 0)?.[0] ?? grupoAtivo

  /** Filtros da aba: só os critérios que têm mais de um valor entre as entradas dela. */
  const criterios = useMemo(() => {
    const valores = new Map<string, Set<string>>()
    lista
      ?.filter((i) => grupo(i) === abaAtiva)
      .forEach((i) =>
        Object.entries(i.filtros ?? {}).forEach(([nome, valor]) => {
          const conjunto = valores.get(nome) ?? new Set<string>()
          for (const v of [valor].flat()) conjunto.add(v)
          valores.set(nome, conjunto)
        }),
      )
    return [...valores]
      .filter(([, v]) => v.size > 1)
      .map(([nome, v]) => ({ nome, opcoes: [...v].sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true })) }))
  }, [lista, abaAtiva, grupo])

  // Filtro escolhido em outra aba não vale aqui.
  const ativos = criterios.filter((c) => c.opcoes.includes(filtros[c.nome] ?? ''))
  const temCategoria = criterios.some((c) => c.nome === 'Categoria')

  const visiveis = encontrados
    .filter((i) => grupo(i) === abaAtiva && ativos.every((c) => [i.filtros?.[c.nome] ?? []].flat().includes(filtros[c.nome])))
    // A lista já vem por nome; a ordenação é estável, então empates seguem em ordem alfabética.
    .sort((a, b) => (ordem === 'categoria' && temCategoria ? (a.categoria ?? '').localeCompare(b.categoria ?? '') : 0))

  // Rituais (e quem pedir) vêm em cartões, três por linha; o resto continua em lista.
  const emGrade = grade || (!!lista?.length && lista.every((i) => i.circulo !== undefined))

  /** A descrição do ritual começa com "[Elemento, ...]": fica só o escolhido. */
  function escolherElemento(i: ItemCatalogo, elemento: string) {
    setEscolhendo(null)
    onEscolher({ ...i, elemento, descricao: i.descricao.replace(/^\[[^\]]*\]/, `[${elemento}]`) })
  }

  /** O que se calcula de cada entrada, igual no cartão, na lista e no painel. */
  function ler(i: ItemCatalogo) {
    const chave = `${i.nome}-${i.rotulo}-${i.elemento ?? ''}`
    const meus = i.elementos ? (elementosNaFicha?.(i) ?? []) : []
    return {
      chave,
      meus,
      total: quantidade?.(i) ?? 0,
      ja: !quantidade && (i.elementos ? i.elementos.every((e) => meus.includes(e)) : jaTem(i)),
      // Os elementos já aparecem como tarjas: o "[Sangue, ...]" do começo do texto sobra.
      texto: (i.resumo ?? i.descricao).replace(/^(\s*\[[^\]]*\])+\s*/, ''),
    }
  }

  /** Elemento que o cartão mostra, no fundo e no símbolo: o da tarja sob o ponteiro, senão o primeiro que falta. */
  function elementoEmDestaque(i: ItemCatalogo, onde: string): string | undefined {
    if (previa?.chave === onde) return previa.elemento
    const meus = i.elementos ? (elementosNaFicha?.(i) ?? []) : []
    return i.elementos?.find((e) => !meus.includes(e)) ?? i.elementos?.[0] ?? i.elemento
  }

  /** `onde` separa o mesmo ritual no cartão e no painel: cada um tem sua escolha de elemento. */
  function simbolo(i: ItemCatalogo, onde: string, tamanho: number) {
    const destaque = elementoEmDestaque(i, onde)
    const doElemento = destaque && i.acervo?.variantes.includes(destaque) ? destaque : null
    const variante = doElemento ?? (i.acervo?.variantes.includes('') ? '' : i.acervo?.variantes[0])
    if (i.acervo && variante !== undefined) return <RitualSymbol slug={i.acervo.slug} variante={variante} size={tamanho} />
    // Sem imagem cadastrada: a caixa vazia mantém os nomes alinhados.
    return <div aria-hidden="true" className="shrink-0 rounded-xl border border-dashed border-border" style={{ width: tamanho, height: tamanho }} />
  }

  function tarjas(i: ItemCatalogo, onde: string) {
    const { meus, ja, total } = ler(i)
    // Ritual: o círculo já é a aba; as marcas são os elementos, cada um na sua cor.
    const elementos = i.elementos ?? (i.elemento ? [i.elemento] : [])
    const marcas = i.circulo ? [] : i.rotulo.split(' · ').filter(Boolean)
    return (
      <div className="mt-1 flex flex-wrap items-center gap-1">
        {marcas.map((m) => (
          <span key={m} className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-foreground first-letter:uppercase dark:text-slate-100">
            {m}
          </span>
        ))}
        {elementos.map((e) => {
          const tarja = `rounded px-2 py-[3px] text-[10px] font-extrabold uppercase leading-none tracking-[0.12em] ${getElementStyle(e).pill}`
          if (!i.elementos) return <span key={e} className={tarja}>{e}</span>
          // Vários elementos: a própria tarja adiciona (ou tira) o ritual naquele elemento.
          const tem = meus.includes(e)
          // O que falta adicionar só vira botão depois do "+".
          if (!tem && escolhendo !== onde) return <span key={e} className={tarja}>{e}</span>
          const rotulo = tem ? (onRemover ? `Remover ${i.nome} (${e}) da ficha` : `${i.nome} (${e}): já está na ficha`) : `Adicionar ${i.nome} como ${e}`
          return (
            <button
              key={e}
              type="button"
              disabled={tem && !onRemover}
              autoFocus={!tem && e === i.elementos.find((x) => !meus.includes(x))}
              onClick={() => (tem ? onRemover?.(i, e) : escolherElemento(i, e))}
              onMouseEnter={() => setPrevia({ chave: onde, elemento: e })}
              onMouseLeave={() => setPrevia(null)}
              onFocus={() => setPrevia({ chave: onde, elemento: e })}
              onBlur={() => setPrevia(null)}
              aria-label={rotulo}
              title={rotulo}
              className={`${tarja} group/tarja flex min-h-7 items-center gap-1 hover:ring-2 hover:ring-current disabled:ring-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
            >
              {tem ? (
                <>
                  <Check className={`h-3 w-3 ${onRemover ? 'group-hover/tarja:hidden' : ''}`} aria-hidden="true" />
                  {onRemover && <X className="hidden h-3 w-3 group-hover/tarja:block" aria-hidden="true" />}
                </>
              ) : (
                <Plus className="h-3 w-3" aria-hidden="true" />
              )}
              {e}
            </button>
          )
        })}
        {escolhendo === onde && !ja && <span className="ml-1 text-[11px] font-semibold text-primary">Escolha o elemento</span>}
        {total > 0 && (
          <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            {total} no inventário
          </span>
        )}
      </div>
    )
  }

  function botaoDeAcao(i: ItemCatalogo, onde: string) {
    const { ja } = ler(i)
    const podeRemover = !!onRemover && !i.elementos
    return (
      <button
        type="button"
        disabled={ja && !podeRemover}
        onClick={() => {
          if (ja) onRemover?.(i)
          else if (i.elementos || lerItemDePericia(i.nome)) setEscolhendo(escolhendo === onde ? null : onde)
          else onEscolher(i)
        }}
        aria-expanded={(i.elementos || lerItemDePericia(i.nome)) && !ja ? escolhendo === onde : undefined}
        aria-label={ja ? (podeRemover ? `Remover ${i.nome} da ficha` : `${i.nome}: já está na ficha`) : `Adicionar ${i.nome}`}
        title={ja ? (podeRemover ? 'Remover da ficha' : 'Já está na ficha') : 'Adicionar'}
        className={`group/acao flex h-10 w-10 shrink-0 items-center justify-center rounded-full border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          ja
            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
            : 'border-primary/50 text-primary hover:bg-primary hover:text-primary-foreground'
        }`}
      >
        {!ja ? (
          <Plus className="h-5 w-5" aria-hidden="true" />
        ) : podeRemover ? (
          <>
            <Check className="h-5 w-5 group-hover/acao:hidden" aria-hidden="true" />
            <X className="hidden h-5 w-5 group-hover/acao:block" aria-hidden="true" />
          </>
        ) : (
          <Check className="h-5 w-5" aria-hidden="true" />
        )}
      </button>
    )
  }

  /** Nos rituais a ação é uma faixa na base do cartão e do painel. */
  function faixaDeAcao(i: ItemCatalogo, onde: string, classe = '') {
    const { ja } = ler(i)
    const podeRemover = !!onRemover && !i.elementos
    const escolha = !!i.elementos && !ja && escolhendo === onde
    return (
      <button
        type="button"
        disabled={ja && !podeRemover}
        onClick={() => {
          if (ja) onRemover?.(i)
          else if (i.elementos) setEscolhendo(escolha ? null : onde)
          else onEscolher(i)
        }}
        aria-expanded={i.elementos && !ja ? escolha : undefined}
        aria-label={ja ? (podeRemover ? `Remover ${i.nome} da ficha` : `${i.nome}: já está na ficha`) : `Adicionar ${i.nome}`}
        className={`group/acao flex min-h-10 w-full shrink-0 items-center justify-center gap-1.5 border-t border-white/30 text-xs font-semibold uppercase tracking-wider focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
          ja ? 'bg-white/90 text-black enabled:hover:bg-white' : 'bg-black/50 text-white hover:bg-black/70'
        } ${classe}`}
      >
        {!ja ? (
          <>
            <Plus className="h-4 w-4" aria-hidden="true" />
            {escolha ? 'Escolha o elemento acima' : 'Adicionar'}
          </>
        ) : (
          <>
            <Check className={`h-4 w-4 ${podeRemover ? 'group-hover/acao:hidden' : ''}`} aria-hidden="true" />
            <span className={podeRemover ? 'group-hover/acao:hidden' : ''}>Na ficha</span>
            {podeRemover && (
              <>
                <X className="hidden h-4 w-4 group-hover/acao:block" aria-hidden="true" />
                <span className="hidden group-hover/acao:block">Remover</span>
              </>
            )}
          </>
        )}
      </button>
    )
  }

  function dados(i: ItemCatalogo, colunas: string) {
    if (!i.atributos) return null
    return (
      <div className={`mt-2 grid gap-x-4 gap-y-1.5 ${colunas}`}>
        {i.atributos.map((a) => (
          <div key={a.rotulo} className="min-w-0">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground dark:text-slate-100">{a.rotulo}</span>
            <span className="block text-xs font-semibold text-foreground first-letter:uppercase dark:text-slate-100">{a.valor}</span>
          </div>
        ))}
      </div>
    )
  }

  /** Kit mostra um desenho por perícia; a vestimenta, com muitas, só os nomes. */
  function escolhaDePericia(i: ItemCatalogo) {
    const item = lerItemDePericia(i.nome)
    if (!item) return null
    const comDesenho = item.pericias.length <= 4
    return (
      <div role="group" aria-label="Escolha a perícia" className={`mt-2 grid gap-1.5 ${comDesenho ? 'grid-cols-4' : 'max-h-44 grid-cols-3 overflow-y-auto pr-1'}`}>
        {item.pericias.map((p, n) => (
          <button
            key={p}
            type="button"
            autoFocus={n === 0}
            disabled={indisponivel?.(comPericia(i.nome, p))}
            title={indisponivel?.(comPericia(i.nome, p)) ? `Já existe ${i.nome.toLowerCase()} de ${p}` : undefined}
            // O clique não pode abrir o painel do cartão.
            onClick={(evento) => {
              evento.stopPropagation()
              setEscolhendo(null)
              onEscolher({ ...i, nome: comPericia(i.nome, p) })
            }}
            aria-label={`Adicionar ${i.nome} de ${p}`}
            className="flex min-h-8 min-w-0 flex-col items-center justify-center gap-1 rounded-md border border-primary/50 px-1 py-1.5 text-[11px] font-bold text-foreground hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:border-border disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-foreground"
          >
            {comDesenho && (
              <span className="[&>svg]:h-9 [&>svg]:w-9" aria-hidden="true">
                <Icone icone={iconeDoEquipamentoPorNome(comPericia(i.nome, p)) ?? 'geral'} />
              </span>
            )}
            <span className="max-w-full truncate">{p}</span>
          </button>
        ))}
      </div>
    )
  }

  /** Cabeçalho do cartão e do painel: ritual mostra círculo e símbolo; habilidade, tipo e elemento. */
  function cabecalho(i: ItemCatalogo, onde: string, nome: ReactNode, acoes: ReactNode, tamanho: number, naGrade: boolean) {
    if (i.circulo === undefined) {
      const icone = i.arma
        ? (iconeDaArmaPorNome(i.nome) ?? (i.arma.pericia === 'Pontaria' ? 'arma-de-fogo' : 'corpo-a-corpo'))
        : iconeDoEquipamentoPorNome(i.nome)
      return (
        <CabecalhoHabilidade alturaFixa={naGrade} elemento={i.elemento} marcas={i.rotulo.split(' · ').filter(Boolean)} acoes={acoes}>
          {icone ? (
            <div className="flex items-center gap-2">
              <span className="shrink-0 text-primary [&>svg]:h-8 [&>svg]:w-8" aria-hidden="true">
                <Icone icone={icone} />
              </span>
              {nome}
            </div>
          ) : (
            nome
          )}
          {quantidade && ler(i).total > 0 && <p className="text-[11px] font-semibold">{ler(i).total} no inventário</p>}
          {/* Item de um elemento entre vários (componentes, amarras...): o "+" abre a escolha. */}
          {i.elementos && escolhendo === onde && (
            <div role="group" aria-label="Escolha o elemento" className="mt-2 grid grid-cols-4 gap-1.5">
              {i.elementos.map((e, n) => (
                <button
                  key={e}
                  type="button"
                  autoFocus={n === 0}
                  // O clique não pode abrir o painel do cartão.
                  onClick={(evento) => {
                    evento.stopPropagation()
                    escolherElemento(i, e)
                  }}
                  aria-label={`Adicionar ${i.nome} como ${e}`}
                  className={`flex min-w-0 flex-col items-center gap-1 rounded-md border px-1 py-1.5 text-[10px] font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${getElementStyle(e).active}`}
                >
                  <span className="[&>svg]:h-10 [&>svg]:w-10" aria-hidden="true">
                    <Icone icone={iconeDoEquipamentoPorNome(comElemento(i.nome, e as ElementoDeComponente)) ?? 'geral'} />
                  </span>
                  <span className="max-w-full truncate">{e}</span>
                </button>
              ))}
            </div>
          )}
          {escolhendo === onde && escolhaDePericia(i)}
        </CabecalhoHabilidade>
      )
    }
    const elemento = elementoEmDestaque(i, onde)
    return (
      <CabecalhoRitual alturaFixa={naGrade} simbolo={simbolo(i, onde, tamanho)} acoes={acoes}>
        {tarjas(i, onde)}
        <div className="mt-2 flex w-full items-center gap-2">
          <span className="shrink-0 rounded bg-black/40 px-2 py-0.5 font-serif text-sm font-bold" aria-label={`${i.circulo}º círculo`}>
            {ROMANOS[i.circulo - 1] ?? i.circulo}
          </span>
          {nome}
        </div>
      </CabecalhoRitual>
    )
  }

  /** Cartão da grade de rituais: o desenho do ritual, com a descrição resumida. */
  function cartao(i: ItemCatalogo) {
    const { chave, texto } = ler(i)
    const onde = `lista:${chave}`
    const selecionado = aberto === chave
    const alternar = () => setAberto(selecionado ? null : chave)
    const ritual = i.circulo !== undefined
    const nome = (
      <button type="button" onClick={alternar} aria-expanded={selecionado} className="min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span className={ritual ? NOME_SOBRE_FUNDO : nomeDoRitual}>{i.nome}</span>
      </button>
    )
    const elemento = ritual ? elementoEmDestaque(i, onde) : undefined
    return (
      <li
        key={chave}
        className={`relative isolate flex flex-col overflow-hidden rounded-lg border ${selecionado ? 'border-primary ring-1 ring-primary' : 'border-border'} ${ritual ? 'dark text-white' : 'bg-muted/20'}`}
        style={ritual ? texturaDoElemento(elemento) : undefined}
      >
        {ritual && <FundoDoElemento elemento={elemento} />}
        {cabecalho(i, onde, nome, ritual ? null : <div className="self-center">{botaoDeAcao(i, onde)}</div>, 56, true)}
        {/* Clicar no corpo também abre; o teclado usa o nome. */}
        <div onClick={alternar} className={`flex-1 cursor-pointer ${ritual ? 'hover:bg-black/20' : 'hover:bg-background/60'}`}>
          <CorpoRitual
            dados={i.circulo === undefined ? dadosDoCartao(i.atributos ?? []) : (i.atributos ?? [])}
            descricao={texto}
            modificacoes={[]}
            resumido
            sobreFundo={ritual}
            emBlocos={!ritual}
          />
        </div>
        {ritual && faixaDeAcao(i, onde)}
      </li>
    )
  }

  function entrada(i: ItemCatalogo) {
    if (emGrade) return cartao(i)
    const { chave, texto } = ler(i)
    const onde = `lista:${chave}`
    const selecionado = aberto === chave
    const alternar = () => i.descricao && setAberto(selecionado ? null : chave)
    const ritual = i.circulo !== undefined
    return (
      <li key={chave} className={`grid content-start items-start gap-x-3 px-4 py-3 sm:px-5 ${ritual ? 'grid-cols-[auto_minmax(0,1fr)_auto]' : 'grid-cols-[minmax(0,1fr)_auto]'} ${selecionado ? 'bg-background' : 'hover:bg-background/60'}`}>
        {ritual && simbolo(i, onde, 56)}
        <div className="min-w-0">
          <button
            type="button"
            onClick={alternar}
            aria-expanded={selecionado}
            disabled={!i.descricao}
            className="flex items-center gap-1.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="font-semibold text-foreground dark:text-slate-100">{i.nome}</span>
            {i.descricao && (
              <ChevronDown className={`h-4 w-4 shrink-0 text-foreground transition-transform dark:text-slate-100 ${selecionado ? 'rotate-180' : ''}`} aria-hidden="true" />
            )}
          </button>
          {tarjas(i, onde)}
        </div>
        {botaoDeAcao(i, onde)}
        {/* Clicar aqui também abre; o teclado usa o nome. */}
        <div onClick={alternar} className={`${ritual ? 'col-start-2' : ''} min-w-0 ${i.descricao ? 'cursor-pointer' : ''}`}>
          {dados(i, 'grid-cols-2 sm:grid-cols-4')}
          {texto && (
            <p
              className={`mt-1.5 text-xs leading-relaxed text-foreground dark:text-slate-100 ${
                selecionado ? 'whitespace-pre-line' : 'line-clamp-2'
              }`}
            >
              {texto}
            </p>
          )}
        </div>
      </li>
    )
  }

  /** Ritual aberto, por inteiro, ao lado dos cartões (em tela estreita, por cima deles). */
  function painel(i: ItemCatalogo) {
    const { chave, texto } = ler(i)
    const onde = `painel:${chave}`
    const ritual = i.circulo !== undefined
    const elemento = ritual ? elementoEmDestaque(i, onde) : undefined
    const acoes = (
        <div className="flex shrink-0 flex-col items-center gap-1">
          <button
            type="button"
            onClick={() => setAberto(null)}
            aria-label="Fechar detalhes"
            className="flex h-8 w-8 items-center justify-center rounded-full text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
          {!ritual && botaoDeAcao(i, onde)}
        </div>
    )
    return (
      <aside key={chave} aria-label={i.nome} className={`absolute inset-0 overflow-y-auto bg-card lg:static lg:shrink-0 lg:border-l lg:border-border ${ritual ? 'lg:w-[22rem]' : 'lg:w-[30rem]'}`}>
        <div
          className={`min-h-full ${ritual ? 'dark relative isolate flex flex-col overflow-clip text-white' : ''}`}
          style={ritual ? texturaDoElemento(elemento) : undefined}
        >
          {ritual && <FundoDoElemento elemento={elemento} />}
          {cabecalho(i, onde, <h3 className={ritual ? NOME_SOBRE_FUNDO : nomeDoRitual}>{i.nome}</h3>, acoes, 72, false)}
          <CorpoRitual dados={i.atributos ?? []} descricao={texto} modificacoes={i.acervo?.modificacoes ?? []} sobreFundo={ritual} emBlocos={!ritual} />
          {ritual && faixaDeAcao(i, onde, 'sticky bottom-0 mt-auto backdrop-blur-md')}
        </div>
      </aside>
    )
  }

  const noPainel = emGrade ? visiveis.find((i) => ler(i).chave === aberto) : undefined

  return (
    <dialog
      ref={ref}
      onClose={onFechar}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close()
      }}
      aria-labelledby="seletor-titulo"
      // Altura fixa: o modal não pula de tamanho enquanto a busca filtra.
      className={`m-auto max-h-none ${emGrade ? 'h-[min(54rem,94dvh)] w-[min(96rem,calc(100vw-1rem))]' : 'h-[min(46rem,90dvh)] w-[min(56rem,calc(100vw-1rem))]'} flex-col overflow-hidden rounded-2xl border border-border bg-card p-0 text-foreground shadow-2xl open:flex backdrop:bg-black/70 backdrop:backdrop-blur-sm`}
    >
      <header className={`space-y-3 border-b border-border px-4 pt-4 sm:px-5 ${grupos.length > 1 ? '' : 'pb-3'}`}>
        <div className="flex items-center justify-between gap-3">
          <h2 id="seletor-titulo" className="text-lg font-semibold">
            {titulo}
          </h2>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Fechar"
            className="flex h-9 w-9 items-center justify-center rounded-full text-foreground dark:text-slate-100 hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground dark:text-slate-100" aria-hidden="true" />
          <input
            type="search"
            autoFocus
            value={termo}
            onChange={(e) => setTermo(e.target.value)}
            placeholder="Buscar pelo nome ou pela descrição"
            aria-label="Buscar no acervo"
            className="min-h-11 w-full rounded-xl border border-border bg-background py-2 pl-10 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        {grupos.length > 1 && (
          <div role="group" aria-label="Filtrar por grupo" className="-mx-4 flex overflow-x-auto px-4 sm:-mx-5 sm:flex-wrap sm:overflow-visible sm:px-5">
            {grupos.map(([g, total]) => (
              <button
                key={g}
                type="button"
                aria-pressed={abaAtiva === g}
                onClick={() => {
                  setGrupoAtivo(g)
                  setFiltros({})
                  listaRef.current?.scrollTo({ top: 0 })
                }}
                className={`flex shrink-0 items-center gap-1 border-b-2 px-2.5 py-2.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                  abaAtiva === g ? 'border-primary text-foreground' : 'border-transparent text-foreground dark:text-slate-100 hover:border-border hover:text-foreground'
                }`}
              >
                {rotuloDaAba(g)}
                <span className="font-normal tabular-nums">{total}</span>
              </button>
            ))}
          </div>
        )}
      </header>

      {criterios.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto border-b border-border px-4 py-2.5 sm:flex-wrap sm:overflow-visible sm:px-5">
          {criterios.map((c) => {
            const valor = ativos.includes(c) ? filtros[c.nome] : ''
            if (c.nome === 'Elemento') {
              return (
                <div key={c.nome} role="group" aria-label="Filtrar por elemento" className="flex shrink-0 gap-1.5">
                  {c.opcoes.map((o) => (
                    <button
                      key={o}
                      type="button"
                      aria-pressed={valor === o}
                      onClick={() => {
                        setFiltros({ ...filtros, [c.nome]: valor === o ? '' : o })
                        listaRef.current?.scrollTo({ top: 0 })
                      }}
                      className={`h-8 shrink-0 rounded-full border px-3 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        valor === o ? getElementStyle(o).active : getElementStyle(o).filter
                      }`}
                    >
                      {o}
                    </button>
                  ))}
                </div>
              )
            }
            return (
              <select
                key={c.nome}
                value={valor}
                onChange={(e) => {
                  setFiltros({ ...filtros, [c.nome]: e.target.value })
                  listaRef.current?.scrollTo({ top: 0 })
                }}
                aria-label={`Filtrar por ${c.nome.toLowerCase()}`}
                className={`h-8 shrink-0 rounded-full border bg-background px-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ring ${
                  valor ? 'border-primary text-primary' : 'border-border text-foreground dark:text-slate-100'
                }`}
              >
                <option value="">{c.nome}</option>
                {c.opcoes.map((o) => (
                  <option key={o} value={o}>
                    {c.nome === 'Categoria' ? `Categoria ${o}` : c.nome === 'Espaços' ? `${o} esp.` : o}
                  </option>
                ))}
              </select>
            )
          })}
          {temCategoria && (
            <button
              type="button"
              onClick={() => setOrdem(ordem === 'nome' ? 'categoria' : 'nome')}
              className="h-8 shrink-0 rounded-full px-3 text-xs font-medium text-foreground dark:text-slate-100 hover:bg-accent hover:text-foreground"
            >
              Ordem: {ordem === 'nome' ? 'nome' : 'categoria'}
            </button>
          )}
          {ativos.length > 0 && (
            <button type="button" onClick={() => setFiltros({})} className="h-8 shrink-0 rounded-full px-3 text-xs font-semibold text-primary hover:bg-accent">
              Limpar
            </button>
          )}
        </div>
      )}

      <div className="relative flex min-h-0 flex-1">
      <div ref={listaRef} className="min-h-0 min-w-0 flex-1 overflow-y-auto">
        {erro && <p role="alert" className="p-5 text-sm text-destructive">{erro} Use o formulário da seção para digitar à mão.</p>}
        {!lista && !erro && <p className="p-5 text-sm text-foreground dark:text-slate-100">Carregando o acervo…</p>}
        {lista && visiveis.length === 0 && <p className="p-5 text-center text-sm text-foreground dark:text-slate-100">Nada encontrado com esse filtro.</p>}
        <ul className={emGrade ? `grid items-stretch gap-3 p-4 sm:grid-cols-2 sm:px-5 ${noPainel ? '' : 'lg:grid-cols-3'}` : 'divide-y divide-border'}>
          {visiveis.slice(0, LIMITE_DA_LISTA).map(entrada)}
        </ul>
        {visiveis.length > LIMITE_DA_LISTA && (
          <p className="border-t border-border p-4 text-center text-xs text-foreground dark:text-slate-100">
            Mostrando {LIMITE_DA_LISTA} de {visiveis.length}. Use a busca ou os grupos para achar o resto.
          </p>
        )}
      </div>
      {noPainel && painel(noPainel)}
      </div>

      {indicador && <div className="border-t border-border bg-background px-4 py-3 sm:px-5">{indicador}</div>}

      <footer className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-foreground dark:text-slate-100 sm:px-5">
        <span aria-live="polite">{lista ? `${visiveis.length} ${visiveis.length === 1 ? 'resultado' : 'resultados'}` : ''}</span>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          className="min-h-10 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Concluir
        </button>
      </footer>
    </dialog>
  )
}
