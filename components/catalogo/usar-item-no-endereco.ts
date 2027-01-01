import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

/** Mesmo corte do `lg:` do Tailwind: abaixo dele, lista e ficha não cabem juntas. */
const telaLarga = () => window.matchMedia('(min-width: 1024px)').matches

/** Marca, no histórico, a entrada criada ao abrir um item no celular: guarda o endereço da lista que ficou atrás. */
function listaAtras(): string | null {
  const estado = window.history.state as { listaAtras?: string } | null
  return estado?.listaAtras ?? null
}

const normal = (busca: string) => new URLSearchParams(busca).toString()

interface Opcoes {
  parametro: 'item' | 'ameaca'
  /** false: outro componente da página cuida do endereço. */
  ativo?: boolean
  /** Item do endereço ao carregar a página. */
  inicial: string | null
  /** Filtros e ordem, sem o item. Valores vazios saem do endereço. */
  filtros: Record<string, string | undefined>
  /** O item passa pelos filtros atuais? */
  visivel: (chave: string) => boolean
  limparFiltros: () => void
  buscar: (q: string) => void
  /** Onde a ficha aparece, para rolar até ela no celular. */
  detalhe: React.RefObject<HTMLElement | null>
  /** 'nearest' quando a ficha abre dentro da própria lista. */
  rolagem?: 'start' | 'nearest'
  linha: (chave: string) => HTMLElement | undefined
  /** Item vindo de link ou da busca global: a página o mostra na lista. */
  aoChegar: (chave: string) => void
}

/**
 * Item aberto de um catálogo, em sincronia com o endereço nos dois sentidos.
 * No celular, abrir um item cria uma entrada no histórico: o Voltar do aparelho retorna à lista.
 */
export function useItemNoEndereco({
  parametro, ativo = true, inicial, filtros, visivel, limparFiltros, buscar, detalhe, rolagem = 'start', linha, aoChegar,
}: Opcoes) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [escolhida, setEscolhida] = useState<string | null>(inicial)
  /** Houve escolha explícita: o item vai para o endereço e, no celular, a ficha toma o lugar da lista. */
  const [aberto, setAberto] = useState(inicial !== null)
  const [chegada, setChegada] = useState(inicial === null ? null : { chave: inicial })
  const enderecoVisto = useRef<string | null>(null)
  /** Último endereço escrito aqui, que o roteador do Next ainda vai repetir. Navegação de verdade o apaga. */
  const escrito = useRef<string | null>(null)
  const atras = useRef<string | null>(null)
  const estavaAberto = useRef(false)

  const parametros = new URLSearchParams()
  for (const [k, v] of Object.entries(filtros)) if (v) parametros.set(k, v)
  const qsFiltros = parametros.toString()

  function montar(chave: string | null): string {
    const partes = [chave === null ? '' : new URLSearchParams({ [parametro]: chave }).toString(), qsFiltros].filter(Boolean)
    return partes.length ? `?${partes.join('&')}` : ''
  }
  const endereco = montar(aberto && escolhida !== null && visivel(escolhida) ? escolhida : null)

  useEffect(() => {
    // Saindo para outra página: o endereço já não é deste catálogo.
    if (!ativo || window.location.pathname !== pathname) return
    const recebido = searchParams.toString()
    const primeira = enderecoVisto.current === null
    const mudou = enderecoVisto.current !== recebido
    const listaAnterior = atras.current
    enderecoVisto.current = recebido
    atras.current = listaAtras()

    // O Next repete em useSearchParams o que replaceState escreve, às vezes quando o endereço já é outro: isso não é navegação.
    const eco = recebido === escrito.current || recebido !== normal(window.location.search)
    const doEndereco = new URLSearchParams(recebido)
    const item = doEndereco.get(parametro)
    const q = doEndereco.get('q') ?? ''
    doEndereco.delete(parametro)
    const navegou = primeira
      ? item !== escolhida || q.trim() !== (filtros.q ?? '')
      : mudou && !eco && recebido !== normal(endereco)

    if (navegou) escrito.current = null
    if (navegou && item !== null) {
      if (!visivel(item)) limparFiltros()
      setEscolhida(item)
      setAberto(true)
      setChegada({ chave: item })
      return
    }
    if (navegou) {
      setAberto(false)
      if (telaLarga()) setEscolhida(null)
      const voltouParaLista = listaAnterior !== null && normal(listaAnterior) === recebido
      if (!voltouParaLista && doEndereco.toString() !== qsFiltros) {
        limparFiltros()
        buscar(q)
      }
      return
    }

    if (window.location.search === endereco) return
    escrito.current = normal(endereco)
    window.history.replaceState(atras.current === null ? null : { listaAtras: atras.current }, '', endereco || pathname)
    // As funções e `filtros` são recriados a cada render; `endereco` já resume os filtros.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ativo, searchParams, endereco, aberto, chegada, pathname])

  useEffect(() => {
    if (ativo && chegada) aoChegar(chegada.chave)
    // Só quando chega um item novo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chegada])

  // No celular a rolagem espera a ficha (ou a lista, na volta) existir na tela.
  useEffect(() => {
    const voltou = estavaAberto.current && !aberto
    estavaAberto.current = aberto
    if (!ativo || telaLarga() || escolhida === null) return
    if (aberto) detalhe.current?.scrollIntoView({ block: rolagem })
    else if (voltou) {
      const el = linha(escolhida)
      el?.scrollIntoView({ block: 'nearest' })
      el?.focus({ preventScroll: true })
    }
    // Só quando a ficha abre, troca ou fecha.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, escolhida])

  function abrir(chave: string) {
    if (!aberto && !telaLarga()) {
      const novo = montar(chave)
      escrito.current = normal(novo)
      window.history.pushState({ listaAtras: window.location.search }, '', novo)
      atras.current = listaAtras()
    }
    setEscolhida(chave)
    setAberto(true)
  }

  /** Setas e J/K: no celular só movem o destaque; na tela larga a ficha está ao lado e já troca. */
  function destacar(chave: string) {
    setEscolhida(chave)
    if (telaLarga()) setAberto(true)
  }

  function fechar() {
    if (listaAtras() !== null) window.history.back()
    else setAberto(false)
  }

  /** A lista mudou de assunto (outra aba): nada fica aberto. */
  function soltar() {
    setEscolhida(null)
    setAberto(false)
  }

  return { escolhida, aberto, abrir, destacar, fechar, soltar }
}
