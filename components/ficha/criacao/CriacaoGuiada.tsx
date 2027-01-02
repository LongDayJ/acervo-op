'use client'

import SimboloAtributos from '../SimboloAtributos'
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { cn, getElementStyle } from '@/lib/utils'
import { AlignLeft, Crop, Trash2 } from 'lucide-react'
import { type Ajuste, CortadorImagem } from '@/components/cortador-imagem'
import { EditorMarkdown } from '@/components/editor-markdown'
import { MarkdownText } from '@/components/markdown-text'
import { apagarRascunho, chaveDoRascunho, lerRascunho, salvarRascunho } from '@/lib/rascunho-criacao'
import { CAMPOS, ModificacoesRitual } from '@/components/ritual-detail'
import { corDaClasse } from '@/components/ui-classes'
import { DESCRICAO_ATRIBUTO } from '@/lib/atributos'
import { OrigemDetail } from '@/components/origem-detail'
import { PericiasTexto, periciasDaFrase } from '@/components/pericias-badges'
import { BarraFiltros } from '@/components/catalogo/catalogo-base'
import { alternar } from '@/lib/catalogo-url'
import { PROGRESSAO } from '@/lib/progressao-classes'
import { useRouter } from 'next/navigation'
import { criarFichaGuiada } from '@/actions/fichas'
import {
  ATRIBUTOS_INICIAIS,
  ATRIBUTO_MAXIMO,
  CLASSES,
  NEX_OPCOES,
  NOME_GRAU,
  ORDEM_ATRIBUTOS,
  avaliarRequisitos,
  cabeRitual,
  classePorSlug,
  extrasValidos,
  grauMaximo,
  habilidadesLiberadas,
  maiorCirculo,
  marcosDoNex,
  montarFicha,
  normalizar,
  periciasDaOrigem,
  podeAumentar,
  podeDiminuir,
  pontosDeGrau,
  pontosDeGrauUsados,
  pontosRestantes,
  resumirPericias,
  resumirRituais,
  vagasDeRituais,
  type Atributos,
  type PoderResumo,
  type RitualResumo,
  type TrilhaResumo,
} from '@/lib/criacao'
import { ATRIBUTO_NOME, PERICIAS, nivelDeExposicao } from '@/lib/ficha-rules'
import type { Origem } from '@/lib/types'

type Chave = 'classe' | 'origem' | 'atributos' | 'pericias' | 'trilha' | 'poderes' | 'rituais' | 'aparencia' | 'revisao'
const ROTULO_PASSO: Record<Chave, string> = {
  classe: 'Classe',
  origem: 'Origem',
  atributos: 'Atributos',
  pericias: 'Perícias',
  trilha: 'Trilha',
  poderes: 'Poderes',
  rituais: 'Rituais',
  aparencia: 'Aparência',
  revisao: 'Revisão',
}
const NOME_COMPLETO = { agi: 'Agilidade', for: 'Força', int: 'Intelecto', pre: 'Presença', vig: 'Vigor' } as const
const TIPOS_IMAGEM = ['image/jpeg', 'image/png', 'image/webp']
/** Limite da foto original: o corte gera uma imagem pequena para envio. */
const MAX_IMAGEM = 15 * 1024 * 1024

const painel = 'rounded-lg border border-primary/60 bg-card p-4 text-foreground sm:p-6'
const rotulo = 'text-xs font-bold uppercase tracking-wider text-muted-foreground'
const campoTexto =
  'w-full border-0 border-b border-muted-foreground/60 bg-transparent px-0 py-1.5 text-base text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none'
const botaoPrimario = 'rounded bg-primary text-primary-foreground px-5 py-2 text-sm font-semibold hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40'
const botaoSecundario = 'rounded border border-muted-foreground/60 px-5 py-2 text-sm text-foreground hover:bg-accent disabled:opacity-40'

interface Props {
  /** Separa o rascunho de cada conta no mesmo navegador. */
  usuarioId: number
  origens: Origem[]
  trilhas: TrilhaResumo[]
  poderes: PoderResumo[]
  rituais: RitualResumo[]
  campanha: { id: number; codigo: string } | null
  /** NEX & Experiência imposta pela campanha; nulo quando a escolha é livre. */
  regraDaCampanha: boolean | null
}

/** Rituais aprendidos por elemento: cada elemento é um ritual à parte e ocupa uma vaga. */
const escolheElemento = (r: RitualResumo): boolean => r.nome === 'Amaldiçoar Arma' && r.elementos.length > 1

/** Chip de perícia: travado (veio da origem ou da classe), escolhido ou livre. */
function Chip({
  nome,
  estado,
  nota,
  onClick,
  desabilitado,
  largo,
}: {
  nome: string
  estado: 'travada' | 'escolhida' | 'livre'
  nota?: string
  onClick?: () => void
  desabilitado?: boolean
  /** Ocupa a linha toda, com a nota à direita. */
  largo?: boolean
}) {
  const cls =
    estado === 'travada'
      ? 'border-emerald-700 bg-emerald-950/40 text-emerald-300'
      : estado === 'escolhida'
        ? 'border-primary bg-primary text-primary-foreground'
        : 'border-border text-foreground hover:bg-accent'
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={desabilitado || estado === 'travada'}
      aria-pressed={estado !== 'livre'}
      className={`rounded border px-2.5 py-1 text-sm disabled:cursor-not-allowed ${largo ? 'flex w-full items-center justify-between gap-2 text-left' : ''} ${estado === 'livre' && desabilitado ? 'opacity-35' : ''} ${cls}`}
    >
      {nome}
      {nota && <span className="ml-1.5 text-xs uppercase opacity-80">{nota}</span>}
    </button>
  )
}

export default function CriacaoGuiada({ origens, trilhas, poderes, rituais, campanha, regraDaCampanha, usuarioId }: Props) {
  const router = useRouter()
  const [passo, setPasso] = useState(0)
  const [nome, setNome] = useState('')
  const [classeSlug, setClasseSlug] = useState<string | null>(null)
  const [origemSlug, setOrigemSlug] = useState<string | null>(null)
  const [busca, setBusca] = useState('')
  const [filtroPericias, setFiltroPericias] = useState<string[]>([])
  const [filtroFontes, setFiltroFontes] = useState<string[]>([])
  const [atributos, setAtributos] = useState<Atributos>({ ...ATRIBUTOS_INICIAIS })
  const [escolhasClasse, setEscolhasClasse] = useState<Record<number, string>>({})
  const [extrasOrigem, setExtrasOrigem] = useState<string[]>([])
  const [livres, setLivres] = useState<string[]>([])
  const [nex, setNex] = useState(5)
  // NEX & Experiência: `nex` passa a ser o nível x 5 (progressão) e a exposição fica à parte.
  const [regraSeparada, setRegraSeparada] = useState(regraDaCampanha === true)
  const [exposicao, setExposicao] = useState(5)
  const [trilhaSlug, setTrilhaSlug] = useState<string | null>(null)
  const [poderesSel, setPoderesSel] = useState<string[]>([])
  const [extrasGrau, setExtrasGrau] = useState<Record<string, number>>({})
  const [rituaisSel, setRituaisSel] = useState<string[]>([])
  const [buscaRitual, setBuscaRitual] = useState('')
  const [filtroCirculos, setFiltroCirculos] = useState<string[]>([])
  const [filtroElementos, setFiltroElementos] = useState<string[]>([])
  const [ritualAberto, setRitualAberto] = useState<string | null>(null)
  const [elementosArma, setElementosArma] = useState<string[]>([])
  const [aparencia, setAparencia] = useState('')
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [previa, setPrevia] = useState<string | null>(null)
  const [paraCortar, setParaCortar] = useState<{ arquivo: File; ajuste?: Ajuste } | null>(null)
  /** Foto como foi escolhida e o último enquadramento, para reeditar sem perder qualidade. */
  const [original, setOriginal] = useState<{ arquivo: File; ajuste: Ajuste } | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [criando, setCriando] = useState(false)

  const chaveRascunho = chaveDoRascunho(usuarioId, campanha?.id ?? null)
  /** Só grava depois de ler, para o estado vazio do início não apagar o que estava salvo. */
  const [rascunhoLido, setRascunhoLido] = useState(false)
  const [recuperado, setRecuperado] = useState(false)

  // Lê depois de montar: o servidor não enxerga o armazenamento do navegador.
  useEffect(() => {
    const r = lerRascunho(chaveRascunho)
    if (r) {
      setPasso(r.passo)
      setNome(r.nome)
      setClasseSlug(r.classeSlug)
      setOrigemSlug(r.origemSlug)
      setAtributos(r.atributos)
      setEscolhasClasse(r.escolhasClasse)
      setExtrasOrigem(r.extrasOrigem)
      setLivres(r.livres)
      setNex(r.nex)
      // A regra da campanha vale mais que o que ficou salvo.
      setRegraSeparada(regraDaCampanha ?? r.regraSeparada)
      setExposicao(r.exposicao)
      setTrilhaSlug(r.trilhaSlug)
      setPoderesSel(r.poderesSel)
      setExtrasGrau(r.extrasGrau)
      setRituaisSel(r.rituaisSel)
      setElementosArma(r.elementosArma)
      setAparencia(r.aparencia)
      setRecuperado(true)
    }
    setRascunhoLido(true)
  }, [chaveRascunho, regraDaCampanha])

  useEffect(() => {
    if (!rascunhoLido || criando) return
    // Nada preenchido: não há o que recuperar.
    if (!nome.trim() && !classeSlug) return apagarRascunho(chaveRascunho)
    salvarRascunho(chaveRascunho, { passo, nome, classeSlug, origemSlug, atributos, escolhasClasse, extrasOrigem, livres, nex, regraSeparada, exposicao, trilhaSlug, poderesSel, extrasGrau, rituaisSel, elementosArma, aparencia })
  }, [rascunhoLido, criando, chaveRascunho, passo, nome, classeSlug, origemSlug, atributos, escolhasClasse, extrasOrigem, livres, nex, regraSeparada, exposicao, trilhaSlug, poderesSel, extrasGrau, rituaisSel, elementosArma, aparencia])

  function descartarRascunho() {
    apagarRascunho(chaveRascunho)
    // Recarregar zera todos os campos de uma vez.
    window.location.reload()
  }

  const classe = classePorSlug(classeSlug)
  const origem = origens.find((o) => o.slug === origemSlug) ?? null
  const daOrigem = useMemo(() => (origem ? periciasDaOrigem(origem) : null), [origem])
  const resumo = useMemo(
    () => (classe && daOrigem ? resumirPericias(daOrigem, classe, atributos.int, { escolhasClasse, extrasOrigem, livres }) : null),
    [classe, daOrigem, atributos.int, escolhasClasse, extrasOrigem, livres],
  )

  const marcos = useMemo(() => marcosDoNex(nex), [nex])
  const ehOcultista = classeSlug === 'ocultista'
  const semTreino = classe?.semTreino === true
  const separado = regraSeparada
  // Progressão 0 é sem treinamento: nível 0.
  const nivel = nex === 0 ? 0 : nivelDeExposicao(nex)
  const rotuloProgressao = separado ? `nível ${nivel}` : `NEX ${nex}%`
  // Sem treinamento são 3 pontos de atributo em vez de 4.
  const aumentos = semTreino ? -1 : marcos.aumentosAtributo
  const passos = useMemo<Chave[]>(
    () => [
      'classe',
      'origem',
      'atributos',
      'pericias',
      ...(marcos.trilha ? (['trilha'] as const) : []),
      ...(marcos.poderes > 0 ? (['poderes'] as const) : []),
      ...(ehOcultista ? (['rituais'] as const) : []),
      'aparencia',
      'revisao',
    ],
    [marcos, ehOcultista],
  )
  const chave = passos[Math.min(passo, passos.length - 1)]

  const trilhasDaClasse = useMemo(() => (classe ? trilhas.filter((t) => t.classeSlug === classe.slug) : []), [trilhas, classe])
  const trilha = trilhasDaClasse.find((t) => t.slug === trilhaSlug) ?? null
  const poderesDaClasse = useMemo(
    () => (classe ? poderes.filter((p) => normalizar(p.tipo) === normalizar(classe.nome)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')) : []),
    [poderes, classe],
  )
  const vagasRituais = vagasDeRituais(nex)
  // O ritual por elemento entra uma vez para cada um escolhido; o nome fica o do catálogo, como na ficha.
  const rituaisEscolhidos = rituais.flatMap((r) => {
    if (escolheElemento(r)) return elementosArma.map((el) => ({ ...r, elementos: [el] }))
    return rituaisSel.includes(r.slug) ? [r] : []
  })
  const resumoRituais = resumirRituais(rituaisEscolhidos, nex)
  const elementosDosRituais = useMemo(() => [...new Set(rituais.flatMap((r) => r.elementos))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [rituais])
  const rituaisVisiveis = useMemo(() => {
    const termo = normalizar(buscaRitual)
    const limite = maiorCirculo(nex)
    return rituais
      .filter((r) => r.circulo >= 1 && r.circulo <= limite)
      .filter((r) => filtroCirculos.length === 0 || filtroCirculos.includes(`${r.circulo}º`))
      .filter((r) => filtroElementos.length === 0 || r.elementos.some((el) => filtroElementos.includes(el)))
      .filter((r) => (termo ? normalizar(r.nome).includes(termo) : true))
      .sort((a, b) => a.circulo - b.circulo || a.nome.localeCompare(b.nome, 'pt-BR'))
  }, [rituais, nex, buscaRitual, filtroCirculos, filtroElementos])
  const treinadas = resumo?.todas ?? new Set<string>()
  const contextoReq = { atributos, treinadas, nex }
  const poderesEscolhidos = poderesDaClasse.filter((p) => poderesSel.includes(p.slug))
  const poderesInvalidos = poderesEscolhidos.filter((p) => !avaliarRequisitos(p.requisitos, contextoReq).atende)

  const grausValidos = extrasValidos(extrasGrau, treinadas, marcos.aumentosGrau)
  const grauTotal = pontosDeGrau(classe, atributos.int, marcos.aumentosGrau)
  const grauRestantes = grauTotal - pontosDeGrauUsados(grausValidos)

  const nomeFonte = (o: Origem) => o.fonte.abreviacao ?? o.fonte.nome
  const fontesOrigem = useMemo(() => [...new Set(origens.map(nomeFonte))].sort(), [origens])
  const periciasOrigem = useMemo(() => [...new Set(origens.flatMap((o) => periciasDaFrase(o.periciasTreinadas)))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [origens])
  // Mesma busca da página Origens: nome, descrição ou poder; várias perícias afunilam.
  const origensFiltradas = useMemo(() => {
    const termo = normalizar(busca.trim())
    return origens.filter(
      (o) =>
        (!termo || [o.nome, o.descricao, o.nomeDoPoder].some((t) => normalizar(t).includes(termo))) &&
        filtroPericias.every((p) => periciasDaFrase(o.periciasTreinadas).includes(p)) &&
        (filtroFontes.length === 0 || filtroFontes.includes(nomeFonte(o))),
    )
  }, [origens, busca, filtroPericias, filtroFontes])

  /** Tudo que depende da classe, da origem ou do NEX volta ao começo quando eles mudam. */
  function limparEscolhas(inclui: { atributos?: boolean; trilha?: boolean } = {}) {
    setEscolhasClasse({})
    setExtrasOrigem([])
    setLivres([])
    setExtrasGrau({})
    setPoderesSel([])
    setRituaisSel([])
    setElementosArma([])
    if (inclui.trilha) setTrilhaSlug(null)
    if (inclui.atributos) setAtributos({ ...ATRIBUTOS_INICIAIS })
  }

  function escolherClasse(slug: string) {
    setClasseSlug(slug)
    const nova = classePorSlug(slug)
    if (nova?.semTreino) {
      // Ao cair no nível 0, a exposição também começa em 0; depois pode ser ajustada.
      if (nex !== 0) setExposicao(0)
      setNex(0)
    }
    else if (nex === 0) setNex(5)
    // Os pontos de atributo mudam entre classes com e sem treinamento.
    limparEscolhas({ trilha: true, atributos: (nova?.semTreino === true) !== semTreino })
  }

  function escolherOrigem(slug: string) {
    setOrigemSlug(slug)
    limparEscolhas()
  }

  function escolherNex(valor: number) {
    if (valor === 0 && nex !== 0) setExposicao(0)
    setNex(valor)
    // 0% é sem treinamento: a classe escolhida que não combina com o NEX é desmarcada.
    if (classe && (classe.semTreino === true) !== (valor === 0)) setClasseSlug(null)
    limparEscolhas({ atributos: true, trilha: true })
  }

  function alternarRegra() {
    // A exposição parte do NEX atual.
    if (!regraSeparada) setExposicao(nex)
    setRegraSeparada(!regraSeparada)
  }

  function ajustar(k: (typeof ORDEM_ATRIBUTOS)[number], delta: 1 | -1) {
    setAtributos((a) => {
      if (delta === 1 ? !podeAumentar(a, k, aumentos) : !podeDiminuir(a, k)) return a
      return { ...a, [k]: a[k] + delta }
    })
  }

  function alternar(lista: string[], item: string): string[] {
    return lista.includes(item) ? lista.filter((x) => x !== item) : [...lista, item]
  }

  function escolherImagem(f: File | null) {
    setErro(null)
    if (!f) {
      if (previa) URL.revokeObjectURL(previa)
      setArquivo(null)
      setOriginal(null)
      setPrevia(null)
      return
    }
    if (!TIPOS_IMAGEM.includes(f.type)) return setErro('Use uma imagem JPEG, PNG ou WebP.')
    if (f.size > MAX_IMAGEM) return setErro('A imagem passa de 15 MB.')
    setParaCortar({ arquivo: f })
  }

  function usarImagem(f: File, ajuste: Ajuste) {
    if (paraCortar) setOriginal({ arquivo: paraCortar.arquivo, ajuste })
    setParaCortar(null)
    if (previa) URL.revokeObjectURL(previa)
    setArquivo(f)
    setPrevia(URL.createObjectURL(f))
  }

  const excedeu = resumo !== null && (resumo.livresRestantes < 0 || resumo.extrasRestantes < 0)
  const poderesDemais = poderesSel.length > marcos.poderes
  const podeAvancar =
    chave === 'classe'
      ? nome.trim().length > 0 && classe !== null
      : chave === 'origem'
        ? origem !== null
        : chave === 'pericias'
          ? !excedeu && grauRestantes >= 0
          : chave === 'trilha'
            ? trilha !== null
            : chave === 'poderes'
              ? poderesInvalidos.length === 0 && !poderesDemais
              : true

  const entrada = () =>
    classe && origem && resumo
      ? { nome, classe, origem, nex, exposicao: separado ? exposicao : null, atributos, treinadas: resumo.todas, extrasGrau: grausValidos, trilha, poderes: poderesEscolhidos, rituais: rituaisEscolhidos, aparencia }
      : null

  async function criar() {
    if (!classe || !origem || !resumo) return
    setErro(null)
    setCriando(true)

    const e = entrada()
    if (!e) return setCriando(false)
    const dados = montarFicha(e)
    const res = await criarFichaGuiada(dados, campanha?.id)
    if (!res.ok) {
      setCriando(false)
      return setErro(res.error)
    }

    apagarRascunho(chaveRascunho)

    // A imagem é opcional: se o envio falhar, a ficha já existe e dá para enviar de novo na aba Descrição.
    if (arquivo) {
      const form = new FormData()
      form.append('file', arquivo)
      await fetch(`/api/fichas/${res.data.id}/avatar`, { method: 'PUT', body: form }).catch(() => null)
    }
    router.push(`/fichas/${res.data.codigo}`)
  }

  const dadosPreview = entrada()
  const preview = dadosPreview ? montarFicha(dadosPreview) : null

  return (
    <main className="px-4 py-4">
      <h1 className="sr-only">Criar agente</h1>
      {paraCortar && <CortadorImagem arquivo={paraCortar.arquivo} ajusteInicial={paraCortar.ajuste} onCancelar={() => setParaCortar(null)} onConcluir={usarImagem} />}

      <div className={painel}>
        {/* Efeito de gradiente de meta: mostrar quanto falta motiva a terminar. */}
        <div className="mb-3">
          <div className="mb-1 flex items-center justify-between gap-3 text-xs text-muted-foreground">
            <p>
              Passo {Math.min(passo, passos.length - 1) + 1} de {passos.length}
            </p>
            <Link href={campanha ? `/campanhas/${campanha.codigo}` : '/fichas'} className="-my-1.5 flex min-h-8 items-center hover:text-foreground max-sm:min-h-11">
              Cancelar
            </Link>
          </div>
          <div
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={passos.length}
            aria-valuenow={Math.min(passo, passos.length - 1) + 1}
            aria-label="Progresso da criação"
            className="h-1.5 overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full bg-primary transition-all"
              style={{ width: `${((Math.min(passo, passos.length - 1) + 1) / passos.length) * 100}%` }}
            />
          </div>
        </div>
        {recuperado && (
          <p role="status" className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-primary/50 bg-primary/10 px-3 py-2 text-xs">
            Rascunho recuperado. A imagem do avatar precisa ser enviada de novo.
            <button type="button" onClick={() => setRecuperado(false)} className="ml-auto font-bold text-primary hover:underline">
              Continuar
            </button>
            <button type="button" onClick={descartarRascunho} className="text-muted-foreground hover:text-foreground">
              Descartar e começar do zero
            </button>
          </p>
        )}
        <ol className="mb-6 flex flex-wrap gap-x-4 gap-y-1 text-xs" aria-label="Passos">
          {passos.map((k, i) => (
            <li key={k} aria-current={i === passo ? 'step' : undefined}>
              <button
                type="button"
                disabled={i > passo || criando}
                onClick={() => setPasso(i)}
                className={`flex min-h-8 items-center gap-1.5 uppercase tracking-wide max-sm:min-h-11 ${i === passo ? 'font-bold text-foreground' : i < passo ? 'text-primary hover:text-primary' : 'text-muted-foreground'}`}
              >
                <span className={`flex h-5 w-5 items-center justify-center rounded-full border text-xs ${i === passo ? 'border-primary bg-primary text-primary-foreground' : 'border-border'}`}>{i + 1}</span>
                {ROTULO_PASSO[k]}
              </button>
            </li>
          ))}
        </ol>

        {/* 1. Classe */}
        {chave === 'classe' && (
          <section className="space-y-5" aria-label="Classe">
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <label className="block">
              <span className={rotulo}>Nome do personagem</span>
              <input value={nome} maxLength={255} onChange={(e) => setNome(e.target.value)} placeholder="Como o agente se chama?" className={campoTexto} />
            </label>

            <div className="flex flex-wrap items-start gap-3">
              {separado && (
                <label className="block">
                  <span className={rotulo}>Nível</span>
                  <select value={nivel} onChange={(e) => escolherNex(Number(e.target.value) >= 20 ? 99 : Number(e.target.value) * 5)} className="mt-1 block w-32 rounded border border-border bg-background px-2 py-1.5 text-sm text-foreground max-sm:min-h-11 focus:border-primary focus:outline-none">
                    {Array.from({ length: 21 }, (_, n) => n).map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            <label className="block">
              <span className={rotulo}>{separado ? 'NEX (exposição)' : 'NEX inicial'}</span>
              {separado ? (
                // Com a regra separada a exposição sobe de 1 em 1%, como na ficha.
                <input
                  type="number"
                  min={0}
                  max={99}
                  step={1}
                  value={exposicao}
                  onChange={(e) => setExposicao(Math.min(99, Math.max(0, Math.trunc(Number(e.target.value)) || 0)))}
                  onFocus={(e) => e.target.select()}
                  className="mt-1 block w-32 rounded border border-border bg-background px-2 py-1.5 text-sm text-foreground max-sm:min-h-11 focus:border-primary focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
              ) : (
                <select value={nex} onChange={(e) => escolherNex(Number(e.target.value))} className="mt-1 block w-32 rounded border border-border bg-background px-2 py-1.5 text-sm text-foreground max-sm:min-h-11 focus:border-primary focus:outline-none">
                  {[0, ...NEX_OPCOES.filter((n) => n !== 0)].map((n) => (
                    <option key={n} value={n}>
                      {n}%
                    </option>
                  ))}
                </select>
              )}
              <span className="mt-1 block text-xs text-muted-foreground">
                {separado
                  ? nex === 0 && !semTreino
                    ? 'Nível 0 é sem treinamento: escolha Mundano ou Sobrevivente.'
                    : 'Só mede a exposição ao paranormal; a progressão vem do nível.'
                  : semTreino
                  ? 'Sem treinamento da Ordem: NEX 0%.'
                  : nex === 0
                  ? 'Sem treinamento da Ordem: escolha Mundano ou Sobrevivente.'
                  : nex === 5
                  ? 'O personagem iniciante começa com NEX 5%: ainda sem trilha nem poderes de classe.'
                  : `Neste NEX: ${[marcos.trilha && 'trilha', marcos.poderes > 0 && `${marcos.poderes} poder(es) de classe`, marcos.aumentosAtributo > 0 && `+${marcos.aumentosAtributo} em atributos`, marcos.aumentosGrau > 0 && `${marcos.aumentosGrau} aumento(s) de grau de treinamento`].filter(Boolean).join(', ')}.`}
              </span>
            </label>
                <button
                  type="button"
                  aria-pressed={separado}
                  disabled={regraDaCampanha !== null}
                  onClick={alternarRegra}
                  title={regraDaCampanha !== null ? 'Definido pelas regras da campanha' : 'Regra opcional NEX & Experiência (Sobrevivendo ao Horror)'}
                  className={`mt-5 rounded border px-3 py-1.5 text-sm max-sm:min-h-11 font-medium transition-colors disabled:cursor-default disabled:opacity-60 ${separado ? 'border-primary bg-primary/15 text-primary-forte' : 'border-border text-muted-foreground hover:bg-accent/60'}`}
                >
                  Separar NEX e nível
                </button>
            </div>
            </div>

            <fieldset>
              <legend className={`${rotulo} mb-2`}>Classe</legend>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                {CLASSES.map((c) => {
                  const progressao = PROGRESSAO[c.slug] ?? []
                  // Continua clicável: escolher uma classe treinada volta o NEX para 5%.
                  const foraDoNex = nex === 0 && c.semTreino !== true
                  return (
                    // O clique no botão sobe até aqui; o cartão todo seleciona.
                    <div
                      key={c.slug}
                      onClick={() => escolherClasse(c.slug)}
                      className={`flex cursor-pointer flex-col overflow-hidden rounded-lg border border-t-4 transition-colors xl:h-[calc(100vh-26.5rem)] xl:min-h-80 ${corDaClasse(c.nome).topo} ${foraDoNex ? 'opacity-40' : ''} ${classeSlug === c.slug ? 'bg-primary/10 ring-2 ring-primary' : 'border-border hover:bg-accent/60'}`}
                    >
                      <button type="button" aria-pressed={classeSlug === c.slug} className="flex flex-col p-4 pb-3 text-left">
                        <span className="text-lg font-bold">{c.nome}</span>
                        <span className="mt-2 text-[13px] leading-6 text-muted-foreground xl:min-h-[4.5rem]">{c.resumo}</span>
                        <span className="mt-2 text-xs text-muted-foreground xl:min-h-8">Proficiências: {c.proficiencias}.</span>
                      </button>
                      <p className="border-t border-border px-4 pb-1 pt-3 text-xs font-bold uppercase tracking-wide text-muted-foreground">Progressão</p>
                      {progressao.length === 0 ? (
                        <p className="px-4 pb-4 text-xs text-muted-foreground">Sem progressão: fica {separado ? 'no nível 0' : 'em NEX 0%'}.</p>
                      ) : (
                        <ol className="max-h-60 min-h-0 flex-1 overflow-y-auto px-4 pb-3 xl:max-h-none">
                          {progressao.map((l) => (
                            <li key={l.nex} title={l.descricao || undefined} className="flex gap-2 border-b border-border/50 py-1.5 text-xs last:border-0">
                              <span className="w-12 shrink-0 font-bold text-foreground">{c.slug === 'sobrevivente' ? `Est. ${l.nex}` : separado ? `Nv ${nivelDeExposicao(parseInt(l.nex, 10))}` : l.nex}</span>
                              <span className={l.trilha ? 'font-semibold text-primary' : 'text-muted-foreground'}>{l.habilidades}</span>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  )
                })}
              </div>
            </fieldset>
          </section>
        )}

        {/* 2. Origem */}
        {chave === 'origem' && (
          <section className="grid gap-4 lg:h-[calc(100vh-18.5rem)] lg:min-h-96 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" aria-label="Origem">
            <div className="flex min-h-0 flex-col gap-3">
              <BarraFiltros
                busca={{ valor: busca, onChange: setBusca, placeholder: 'Buscar por nome, descrição ou poder…', rotulo: 'Buscar origem' }}
                grupos={[
                  {
                    rotulo: 'Fonte',
                    opcoes: fontesOrigem.map((f) => ({ valor: f, contagem: origens.filter((o) => nomeFonte(o) === f).length })),
                    selecionados: filtroFontes,
                    onAlternar: (v) => setFiltroFontes((l) => alternar(l, v)),
                  },
                  {
                    rotulo: 'Perícia',
                    titulo: 'Perícia treinada (todas as marcadas)',
                    opcoes: periciasOrigem.map((p) => ({ valor: p, contagem: origens.filter((o) => periciasDaFrase(o.periciasTreinadas).includes(p)).length })),
                    selecionados: filtroPericias,
                    onAlternar: (v) => setFiltroPericias((l) => alternar(l, v)),
                  },
                ]}
                temFiltro={busca.trim() !== '' || filtroPericias.length > 0 || filtroFontes.length > 0}
                onLimpar={() => { setBusca(''); setFiltroPericias([]); setFiltroFontes([]) }}
              />
              <ul className="grid max-h-[22rem] min-h-0 flex-1 content-start gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:max-h-none 2xl:grid-cols-3">
                {origensFiltradas.map((o) => (
                  <li key={o.slug}>
                    <button
                      type="button"
                      onClick={() => escolherOrigem(o.slug)}
                      aria-pressed={origemSlug === o.slug}
                      className={`flex h-full w-full flex-col gap-1.5 rounded border px-3 py-2 text-left text-sm ${origemSlug === o.slug ? 'border-primary bg-primary/10' : 'border-border hover:bg-accent/60'}`}
                    >
                      <span className="font-semibold">{o.nome}</span>
                      <span className="text-xs text-muted-foreground">
                        <PericiasTexto frases={o.periciasTreinadas} />
                      </span>
                    </button>
                  </li>
                ))}
                {origensFiltradas.length === 0 && <li className="text-sm text-muted-foreground">Nenhuma origem encontrada.</li>}
              </ul>
            </div>

            <div className="min-h-0 min-w-0 overflow-y-auto rounded border border-border p-4">
              {origem && daOrigem ? (
                <div className="space-y-3">
                  <OrigemDetail origem={origem} />
                  {daOrigem.aviso && <p className="text-xs text-muted-foreground">{daOrigem.aviso}</p>}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Escolha uma origem para ver a descrição, as perícias e o poder.</p>
              )}
            </div>
          </section>
        )}

        {/* 3. Atributos */}
        {chave === 'atributos' && (
          <section className="grid items-stretch gap-4 xl:min-h-[calc(100vh-18.5rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,28rem)_minmax(0,2fr)]" aria-label="Atributos">
            <div className="flex flex-col gap-3">
              <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-border p-3 text-center" role="status">
                <h2 className="text-xl font-extrabold text-foreground">Distribua {semTreino ? 3 : 4} pontos</h2>
                <strong className={`mt-2 text-7xl font-black leading-none ${pontosRestantes(atributos, aumentos) < 0 ? 'text-red-400' : 'text-primary'}`}>{pontosRestantes(atributos, aumentos)}</strong>
                <span className="mt-1 text-sm text-muted-foreground">pontos restantes</span>
              </div>
              <div className="flex flex-1 flex-col justify-center rounded-lg border border-border p-3">
                <h3 className="text-base font-bold">Regras</h3>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-relaxed text-muted-foreground">
                  <li>Todos começam em 1.</li>
                  <li>O máximo inicial é 3.</li>
                  <li>Você pode reduzir <strong className="text-foreground">um</strong> atributo para 0 e ganhar 1 ponto a mais.</li>
                  {marcos.aumentosAtributo > 0 && (
                    <li>
                      Pelo {rotuloProgressao}, você tem <strong className="text-foreground">+{marcos.aumentosAtributo}</strong> ponto(s) de aumento, que podem levar um atributo até {ATRIBUTO_MAXIMO}.
                    </li>
                  )}
                </ul>
              </div>
              <div className="hidden flex-1 flex-col justify-center rounded-lg border border-border p-3 sm:flex [@media(pointer:coarse)]:!hidden">
                <h3 className="text-base font-bold">Como distribuir</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Clique no círculo para aumentar e use o botão direito para diminuir. No teclado, ↑ e ↓.</p>
              </div>
            </div>

            <div className="flex min-w-0 flex-col justify-center">
            {/* Celular e tela de toque (sem botão direito): lista com botões de 44 px. Com mouse, o símbolo. */}
            <ul className="space-y-2 sm:hidden [@media(pointer:coarse)]:!block">
              {ORDEM_ATRIBUTOS.map((k) => (
                <li key={k} className="flex items-center gap-3 rounded border border-border bg-background/50 px-3 py-1.5">
                  <span className="w-12 text-lg font-black">{ATRIBUTO_NOME[k]}</span>
                  <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{NOME_COMPLETO[k]}</span>
                  <button type="button" onClick={() => ajustar(k, -1)} disabled={!podeDiminuir(atributos, k)} aria-label={`Diminuir ${NOME_COMPLETO[k]}`} className="h-11 w-11 rounded border border-border text-xl hover:bg-accent disabled:opacity-30">
                    −
                  </button>
                  <span className="w-8 text-center text-2xl font-bold" aria-label={`${NOME_COMPLETO[k]}: ${atributos[k]}`}>{atributos[k]}</span>
                  <button type="button" onClick={() => ajustar(k, 1)} disabled={!podeAumentar(atributos, k, aumentos)} aria-label={`Aumentar ${NOME_COMPLETO[k]}`} className="h-11 w-11 rounded border border-border text-xl hover:bg-accent disabled:opacity-30">
                    +
                  </button>
                </li>
              ))}
            </ul>
            <div className="hidden sm:block [@media(pointer:coarse)]:!hidden">
            <SimboloAtributos
              largura="max-w-[min(30rem,calc(100vh-19.5rem))]"
              hexagono={(k) => (
                <>
                  {/* Nome e sigla já estão na arte; aqui só o valor. Clique aumenta, botão direito (ou ↓) diminui.
                      Sem `disabled`: botão desativado não recebe o botão direito e abriria o menu do navegador. */}
                  <button
                    type="button"
                    onClick={() => ajustar(k, 1)}
                    onContextMenu={(e) => { e.preventDefault(); ajustar(k, -1) }}
                    onKeyDown={(e) => {
                      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
                      e.preventDefault()
                      ajustar(k, e.key === 'ArrowUp' ? 1 : -1)
                    }}
                    title="Clique aumenta · botão direito diminui"
                    aria-label={`${NOME_COMPLETO[k]}: ${atributos[k]}. Clique ou seta para cima aumenta; botão direito ou seta para baixo diminui.`}
                    className="absolute inset-0 flex cursor-pointer select-none justify-center rounded-full pt-[11%] text-[clamp(1.1rem,4.5vw,1.8rem)] font-bold leading-none transition hover:bg-primary/15 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95 dark:text-white dark:hover:text-primary"
                  >
                    {atributos[k]}
                  </button>
                </>
              )}
            />
            </div>
            </div>

            <dl className="flex flex-col gap-2">
              {ORDEM_ATRIBUTOS.map((k) => (
                <div key={k} className="flex flex-1 items-start gap-3 rounded-lg border border-border px-3 py-1">
                  <dt className="w-12 shrink-0 text-lg font-black text-foreground">{ATRIBUTO_NOME[k]}</dt>
                  <dd className="min-w-0 flex-1 space-y-0.5">
                    <span className="block text-base font-bold">{NOME_COMPLETO[k]}</span>
                    <span className="block text-[13px] leading-snug text-muted-foreground">
                      {DESCRICAO_ATRIBUTO[k].definicao} {DESCRICAO_ATRIBUTO[k].efeito}
                    </span>
                    <span className="flex items-baseline gap-1.5 text-[13px]">
                      <span className="shrink-0 py-0.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">Perícias</span>
                      <PericiasTexto semSigla frases={PERICIAS.filter((p) => p.atributo === k).map((p) => p.nome)} />
                    </span>
                  </dd>
                  <dd className="shrink-0 text-2xl font-black text-primary">{atributos[k]}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {/* 4. Perícias */}
        {chave === 'pericias' && classe && daOrigem && resumo && (
          <section className="grid items-stretch gap-4 xl:min-h-[calc(100vh-18.5rem)] xl:grid-cols-[20rem_minmax(0,1fr)]" aria-label="Perícias">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3 rounded-lg border border-border px-4 py-3">
                <p className={rotulo}>Total de perícias</p>
                <p className="text-3xl font-black leading-none text-foreground" title="Treinadas até agora / total que o personagem terá">
                  {resumo.todas.size}
                  <span className="text-muted-foreground">/{resumo.todas.size + Math.max(0, resumo.livresRestantes) + Math.max(0, resumo.extrasRestantes) + resumo.gruposPendentes}</span>
                </p>
              </div>

              <div className="rounded-lg border border-border p-4 text-center" role="status">
                <p className={rotulo}>Perícias livres</p>
                <strong className={`mt-2 block text-7xl font-black leading-none ${resumo.livresRestantes < 0 ? 'text-red-400' : 'text-primary'}`}>{resumo.livresRestantes}</strong>
                <p className="mt-1 text-sm text-muted-foreground">restam de {resumo.livresTotal}</p>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{classe.livresBase} da classe + Intelecto ({atributos.int}). Perícia repetida com a origem vira uma escolha a mais.</p>
                {excedeu && <p className="mt-2 text-xs text-red-400">Você escolheu perícias demais. Desmarque algumas para continuar.</p>}
              </div>

            <div className="rounded-lg border border-border p-3">
              <p className={rotulo}>Da origem</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {daOrigem.fixas.map((n) => <Chip key={n} nome={n} estado="travada" nota="origem" />)}
                {daOrigem.fixas.length === 0 && <span className="text-sm text-muted-foreground">Nenhuma fixa.</span>}
              </div>
            </div>

            {(classe.fixas.length > 0 || classe.escolhas.length > 0) && (
              <div className="rounded-lg border border-border p-3">
                <p className={rotulo}>Da classe ({classe.nome})</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {classe.fixas.map((n) => (
                    <Chip key={n} nome={n} estado="travada" nota={daOrigem.fixas.includes(n) ? 'já da origem' : 'classe'} />
                  ))}
                </div>
                {classe.escolhas.map((grupo, i) => (
                  <div key={i} className="mt-3">
                    <p className="text-xs text-muted-foreground">Escolha uma:</p>
                    <div className="mt-1 flex flex-wrap gap-2">
                      {grupo.map((n) => (
                        <Chip key={n} nome={n} estado={escolhasClasse[i] === n ? 'escolhida' : 'livre'} onClick={() => setEscolhasClasse((e) => ({ ...e, [i]: n }))} />
                      ))}
                    </div>
                  </div>
                ))}
                {resumo.gruposPendentes > 0 && <p className="mt-2 text-xs text-amber-400">Falta escolher {resumo.gruposPendentes} perícia(s) da classe.</p>}
              </div>
            )}

            {daOrigem.extras > 0 && (
              <div className="rounded-lg border border-border p-3">
                <p className={rotulo}>Extras da origem: restam {resumo.extrasRestantes}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(daOrigem.opcoes ?? PERICIAS.map((p) => p.nome))
                    .filter((n) => !resumo.origem.includes(n) && !resumo.classe.includes(n))
                    .map((n) => {
                      const marcada = extrasOrigem.includes(n)
                      return <Chip key={n} nome={n} estado={marcada ? 'escolhida' : 'livre'} desabilitado={!marcada && resumo.extrasRestantes <= 0} onClick={() => setExtrasOrigem((l) => alternar(l, n))} />
                    })}
                </div>
              </div>
            )}
            </div>

            <div className="flex min-w-0 flex-col gap-3">
              <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
                {ORDEM_ATRIBUTOS.map((k) => (
                  <div key={k} className="flex flex-col rounded-lg border border-border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-foreground">{NOME_COMPLETO[k]}</h3>
                      <span className="text-lg font-black text-foreground" title={`Seu valor de ${NOME_COMPLETO[k]}`}>{atributos[k]}</span>
                    </div>
                    <div className="mt-3 flex flex-col gap-1.5">
                      {PERICIAS.filter((p) => p.atributo === k).map((p) => {
                        const travada = resumo.origem.includes(p.nome) || resumo.classe.includes(p.nome)
                        const marcada = livres.includes(p.nome)
                        const jaExtra = extrasOrigem.includes(p.nome)
                        if (travada) return <Chip largo key={p.nome} nome={p.nome} estado="travada" nota={resumo.origem.includes(p.nome) ? 'origem' : 'classe'} />
                        if (jaExtra) return <Chip largo key={p.nome} nome={p.nome} estado="travada" nota="origem" />
                        return <Chip largo key={p.nome} nome={p.nome} estado={marcada ? 'escolhida' : 'livre'} desabilitado={!marcada && resumo.livresRestantes <= 0} onClick={() => setLivres((l) => alternar(l, p.nome))} />
                      })}
                    </div>
                  </div>
                ))}
              </div>

            {marcos.aumentosGrau > 0 && (
              <div>
                <p className={rotulo}>
                  Grau de treinamento: restam <span className={grauRestantes < 0 ? 'text-red-400' : 'text-primary'}>{grauRestantes}</span> de {grauTotal}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Pelo {rotuloProgressao}: {classe?.grausBase ?? 0} + Intelecto ({atributos.int}) perícias sobem um grau em cada marco (treinado, veterano, expert).
                </p>
                <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                  {[...resumo.todas]
                    .sort((a, b) => a.localeCompare(b, 'pt-BR'))
                    .map((nomeP) => {
                      const extra = grausValidos[nomeP] ?? 0
                      const grau = 1 + extra
                      return (
                        <li key={nomeP} className="flex items-center justify-between gap-2 rounded border border-border px-2 py-1 text-sm">
                          <span>{nomeP}</span>
                          <span className="flex items-center gap-2">
                            <button type="button" aria-label={`Diminuir o grau de ${nomeP}`} disabled={extra <= 0} onClick={() => setExtrasGrau((e) => ({ ...e, [nomeP]: Math.max(0, (e[nomeP] ?? 0) - 1) }))} className="h-6 w-6 rounded border border-border hover:bg-accent disabled:opacity-30">
                              −
                            </button>
                            <span className="w-20 text-center text-xs">{NOME_GRAU[grau]}</span>
                            <button type="button" aria-label={`Aumentar o grau de ${nomeP}`} disabled={grau >= grauMaximo(marcos.aumentosGrau) || grauRestantes <= 0} onClick={() => setExtrasGrau((e) => ({ ...e, [nomeP]: (e[nomeP] ?? 0) + 1 }))} className="h-6 w-6 rounded border border-border hover:bg-accent disabled:opacity-30">
                              +
                            </button>
                          </span>
                        </li>
                      )
                    })}
                </ul>
                {grauRestantes < 0 && <p className="mt-2 text-xs text-red-400">Você usou mais aumentos de grau do que tem. Reduza alguns para continuar.</p>}
              </div>
            )}
            </div>
          </section>
        )}

        {/* Trilha */}
        {chave === 'trilha' && classe && (
          <section className="space-y-3" aria-label="Trilha">
            <p className="text-sm text-muted-foreground">A trilha é a especialização da classe, escolhida em NEX 10%. Você recebe as habilidades dela já liberadas no {rotuloProgressao}.</p>
            {trilhasDaClasse.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma trilha cadastrada para esta classe.</p>}
            <div className="grid gap-4 lg:h-[calc(100vh-20.5rem)] lg:min-h-96 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <ul className="grid auto-rows-fr gap-2 sm:grid-cols-2 xl:grid-cols-3 lg:min-h-0 lg:overflow-y-auto">
                {trilhasDaClasse.map((t) => (
                  <li key={t.slug}>
                    <button
                      type="button"
                      aria-pressed={trilhaSlug === t.slug}
                      onClick={() => setTrilhaSlug(t.slug)}
                      className={`flex h-full w-full flex-col items-center justify-center rounded-lg border px-3 py-3 text-center ${trilhaSlug === t.slug ? 'border-primary bg-primary/10' : 'border-border hover:bg-accent/60'}`}
                    >
                      <span className="block text-xl font-bold">{t.nome}</span>
                      <span className="mt-1 block text-sm text-muted-foreground">{habilidadesLiberadas(t, nex).map((h) => h.nome.replace(/\.$/, '')).join(' · ')}</span>
                      <span className="mt-2 rounded bg-muted px-1.5 py-0.5 text-xs font-bold uppercase text-muted-foreground" title={t.fonte.nome}>{t.fonte.sigla}</span>
                    </button>
                  </li>
                ))}
              </ul>

              <div className="rounded-lg border border-border p-4 lg:min-h-0 lg:overflow-y-auto" aria-live="polite">
                {!trilha && <p className="flex h-full items-center justify-center text-sm text-muted-foreground">Escolha uma trilha para ver a descrição e as habilidades.</p>}
                {trilha && (
                  <div className="space-y-4">
                    <header className="space-y-1">
                      <h2 className="text-2xl font-extrabold">{trilha.nome}</h2>
                      <p className="text-xs uppercase tracking-wider text-muted-foreground">{trilha.fonte.nome}</p>
                      {/* Algumas trilhas têm só pontuação no cadastro; aí não mostra. */}
                      {/\p{L}/u.test(trilha.descricao) && <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{trilha.descricao}</p>}
                    </header>
                    <ol className="space-y-2">
                      {[...trilha.habilidades]
                        .sort((a, b) => a.progressao - b.progressao)
                        .map((h) => {
                          const liberada = h.progressao <= nex
                          const marco = separado ? `Nível ${nivelDeExposicao(h.progressao)}` : `NEX ${h.progressao}%`
                          return (
                            <li key={h.progressao} className={`rounded-lg border p-3 ${liberada ? 'border-primary bg-primary/10' : 'border-border'}`}>
                              <p className="flex flex-wrap items-center gap-2">
                                <span className={`rounded px-1.5 py-0.5 text-xs font-bold uppercase ${liberada ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>{marco}</span>
                                <span className="text-base font-bold">{h.nome.replace(/\.$/, '')}</span>
                                {liberada && <span className="ml-auto text-xs font-semibold text-primary">Você recebe</span>}
                              </p>
                              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{h.descricao}</p>
                            </li>
                          )
                        })}
                    </ol>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Poderes de classe */}
        {chave === 'poderes' && classe && (
          <section className="space-y-3" aria-label="Poderes">
            <p className={rotulo}>
              Poderes de {classe.nome}: restam{' '}
              <span className={poderesDemais ? 'text-red-400' : 'text-primary'}>{marcos.poderes - poderesSel.length}</span> de {marcos.poderes}
            </p>
            <p className="text-xs text-muted-foreground">
              Um poder em cada marco de NEX (15%, 30%, 45%, 60%, 75%, 90%){nex >= 50 ? ' e um pela Versatilidade (50%)' : ''}.
            </p>
            {poderesDaClasse.length === 0 && (
              <p role="alert" className="rounded border border-amber-700 bg-amber-950/40 px-3 py-2 text-sm text-amber-300">
                Não foi possível carregar a lista de poderes desta classe. Recarregue a página ou escolha os poderes depois, na ficha.
              </p>
            )}
            <ul className="max-h-[26rem] space-y-2 overflow-y-auto pr-1">
              {poderesDaClasse.map((p) => {
                const marcado = poderesSel.includes(p.slug)
                const av = avaliarRequisitos(p.requisitos, contextoReq)
                const bloqueado = !marcado && (poderesSel.length >= marcos.poderes || !av.atende)
                const textoReq = (p.requisitos ?? []).filter((r) => !['nenhum', 'n/a'].includes(normalizar(r))).join(', ')
                return (
                  <li key={p.slug} className={`rounded border p-3 ${marcado ? 'border-primary bg-primary/10' : 'border-border'}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold">{p.nome}</p>
                        <p className="text-xs text-muted-foreground">Requisitos: {textoReq || 'nenhum'}</p>
                        {!av.atende && <p className="text-xs text-red-400">Não atende: {av.naoAtendidos.join('; ')}</p>}
                        {av.atende && av.naoVerificados.length > 0 && <p className="text-xs text-amber-400">Confira: {av.naoVerificados.join('; ')}</p>}
                      </div>
                      <button
                        type="button"
                        aria-pressed={marcado}
                        disabled={bloqueado}
                        onClick={() => setPoderesSel((l) => (l.includes(p.slug) ? l.filter((x) => x !== p.slug) : [...l, p.slug]))}
                        className={`shrink-0 rounded border px-3 py-1 text-xs disabled:opacity-35 ${marcado ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:bg-accent'}`}
                      >
                        {marcado ? 'Escolhido' : 'Escolher'}
                      </button>
                    </div>
                    <details className="mt-1">
                      <summary className="cursor-pointer text-xs text-primary">Ver descrição</summary>
                      <MarkdownText text={p.descricao} quebras className="mt-1 [&_p]:text-xs" />
                    </details>
                  </li>
                )
              })}
            </ul>
            {poderesInvalidos.length > 0 && (
              <p className="text-xs text-red-400">
                Você escolheu poder(es) cujos requisitos deixaram de ser atendidos ({poderesInvalidos.map((p) => p.nome).join(', ')}). Desmarque para continuar.
              </p>
            )}
          </section>
        )}

        {/* Rituais (Ocultista) */}
        {chave === 'rituais' && (() => {
          const aberto = rituaisVisiveis.find((r) => r.slug === ritualAberto) ?? rituaisVisiveis[0] ?? null
          const estaEscolhido = (r: RitualResumo) => (escolheElemento(r) ? elementosArma.length > 0 : rituaisSel.includes(r.slug))
          const marcado = aberto !== null && estaEscolhido(aberto)
          const semVaga = aberto !== null && !marcado && !cabeRitual(rituaisEscolhidos, aberto.circulo, nex)
          const campos = aberto
            ? CAMPOS.map((f) => ({ ...f, valor: aberto[f.chave as keyof RitualResumo] as string | null | undefined })).filter((f) => f.valor && f.valor !== '-')
            : []
          return (
          <section className="space-y-3" aria-label="Rituais">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-lg border border-border px-4 py-3">
              <p className="flex items-center gap-3" role="status">
                <strong className="text-5xl font-black leading-none text-primary">{resumoRituais.restantes}</strong>
                <span className="text-sm leading-tight text-muted-foreground">
                  <span className="block font-bold text-foreground">rituais por escolher</span>
                  de {vagasRituais.total} conhecidos
                </span>
              </p>
              <p className="min-w-0 flex-1 text-sm text-muted-foreground">Você começa com 3 rituais de 1º círculo e aprende um a cada avanço de NEX, de qualquer círculo que já lance.</p>
              <ul className="flex flex-wrap gap-2" aria-label="Círculos">
                {([[1, 5, vagasRituais.total], [2, 25, vagasRituais.ate2], [3, 55, vagasRituais.ate3], [4, 85, vagasRituais.ate4]] as const).map(([c, desde, vagas]) => {
                  const liberado = c <= maiorCirculo(nex)
                  return (
                    <li key={c} className={`rounded-lg border px-3 py-1.5 text-center ${liberado ? 'border-primary bg-primary/10' : 'border-border opacity-60'}`}>
                      <span className="block text-sm font-bold">{c}º círculo</span>
                      <span className="block text-xs text-muted-foreground">{liberado ? `${resumoRituais.porCirculo[c]} de até ${vagas}` : `NEX ${desde}%`}</span>
                    </li>
                  )
                })}
              </ul>
            </div>

            <div className="grid gap-4 lg:h-[calc(100vh-24.5rem)] lg:min-h-96 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <div className="flex min-w-0 flex-col gap-3 lg:min-h-0">
                <BarraFiltros
                  busca={{ valor: buscaRitual, onChange: setBuscaRitual, placeholder: 'Buscar ritual por nome…', rotulo: 'Buscar ritual' }}
                  grupos={[
                    {
                      rotulo: 'Círculo',
                      opcoes: Array.from({ length: maiorCirculo(nex) }, (_, n) => `${n + 1}º`).map((v) => ({ valor: v, contagem: rituais.filter((r) => `${r.circulo}º` === v).length })),
                      selecionados: filtroCirculos,
                      onAlternar: (v) => setFiltroCirculos((l) => alternar(l, v)),
                    },
                    {
                      rotulo: 'Elemento',
                      opcoes: elementosDosRituais.map((el) => ({ valor: el, contagem: rituais.filter((r) => r.circulo <= maiorCirculo(nex) && r.elementos.includes(el)).length })),
                      selecionados: filtroElementos,
                      onAlternar: (v) => setFiltroElementos((l) => alternar(l, v)),
                    },
                  ]}
                  temFiltro={buscaRitual.trim() !== '' || filtroCirculos.length > 0 || filtroElementos.length > 0}
                  onLimpar={() => { setBuscaRitual(''); setFiltroCirculos([]); setFiltroElementos([]) }}
                />
            {rituais.length === 0 && (
              <p role="alert" className="rounded border border-amber-700 bg-amber-950/40 px-3 py-2 text-sm text-amber-300">
                Não foi possível carregar a lista de rituais. Recarregue a página ou adicione os rituais depois, na ficha.
              </p>
            )}
                <ul className="grid content-start gap-2 sm:grid-cols-2 xl:grid-cols-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto p-0.5">
                  {rituaisVisiveis.map((r) => {
                    const escolhido = estaEscolhido(r)
                    return (
                      <li key={r.slug}>
                        <button
                          type="button"
                          aria-current={aberto?.slug === r.slug}
                          onClick={() => setRitualAberto(r.slug)}
                          className={`flex h-full w-full flex-col items-start gap-1.5 rounded-lg border p-3 text-left ${escolhido ? 'border-primary bg-primary/10' : 'border-border hover:bg-accent/60'} ${aberto?.slug === r.slug ? 'ring-2 ring-ring' : ''}`}
                        >
                          <span className="flex w-full items-start justify-between gap-2">
                            <span className="text-base font-bold">{r.nome}</span>
                            {escolhido && <span className="rounded bg-primary px-1.5 py-0.5 text-xs font-bold uppercase text-primary-foreground">{escolheElemento(r) && elementosArma.length > 1 ? `Escolhido ×${elementosArma.length}` : 'Escolhido'}</span>}
                          </span>
                          <span className="text-xs text-muted-foreground">{r.circulo}º círculo{r.fonte ? ` · ${r.fonte}` : ''}</span>
                          <span className="flex flex-wrap gap-1">
                            {r.elementos.map((el) => (
                              <span key={el} className={`rounded px-1.5 py-0.5 text-xs font-bold uppercase ${getElementStyle(el).pill}`}>{el}</span>
                            ))}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                  {rituais.length > 0 && rituaisVisiveis.length === 0 && <li className="text-sm text-muted-foreground">Nenhum ritual encontrado com esses filtros.</li>}
                </ul>
              </div>

              <div className="rounded-lg border border-border p-4 lg:min-h-0 lg:overflow-y-auto" aria-live="polite">
                {aberto && (
                  <div className="space-y-4">
                    <header className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="text-2xl font-extrabold">{aberto.nome}</h2>
                        <p className="text-xs uppercase tracking-wider text-muted-foreground">{aberto.circulo}º círculo{aberto.fonte ? ` · ${aberto.fonte}` : ''}</p>
                      </div>
                      {!escolheElemento(aberto) && (
                        <button
                          type="button"
                          aria-pressed={marcado}
                          disabled={semVaga}
                          title={semVaga ? 'Sem vaga para este círculo' : undefined}
                          onClick={() => setRituaisSel((l) => alternar(l, aberto.slug))}
                          className={`rounded border px-4 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-35 ${marcado ? 'border-border hover:bg-accent' : 'border-primary bg-primary text-primary-foreground'}`}
                        >
                          {marcado ? 'Remover' : 'Escolher'}
                        </button>
                      )}
                    </header>

                    {escolheElemento(aberto) ? (
                      <fieldset className="rounded-lg border border-border p-3">
                        <legend className="px-1 text-xs font-bold uppercase text-muted-foreground">Escolha os elementos (um ritual cada)</legend>
                        <div className="flex flex-wrap gap-2">
                          {aberto.elementos.map((el) => {
                            const ativo = elementosArma.includes(el)
                            const semLugar = !ativo && !cabeRitual(rituaisEscolhidos, aberto.circulo, nex)
                            return (
                              <button key={el} type="button" aria-pressed={ativo} disabled={semLugar} title={semLugar ? 'Sem vaga para este círculo' : ativo ? `Remover ${el}` : `Aprender com ${el}`} onClick={() => setElementosArma((l) => alternar(l, el))} className={`rounded px-3 py-1.5 text-xs font-bold uppercase disabled:cursor-not-allowed ${getElementStyle(el).pill} ${ativo ? 'ring-2 ring-ring' : 'opacity-50 enabled:hover:opacity-100'}`}>
                                {ativo ? '✓ ' : ''}{el}
                              </button>
                            )
                          })}
                        </div>
                      </fieldset>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {aberto.elementos.map((el) => (
                          <span key={el} className={`rounded px-2 py-1 text-xs font-bold uppercase ${getElementStyle(el).pill}`}>{el}</span>
                        ))}
                      </div>
                    )}

                    <dl className="space-y-1 text-sm">
                      {campos.map(({ rotulo: nomeCampo, chave: campo, Icone, valor }) => (
                        <div key={campo} className="flex gap-2">
                          <dt className="flex h-5 w-28 shrink-0 items-center gap-1.5 font-bold">
                            <Icone aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
                            {nomeCampo}
                          </dt>
                          <dd className="leading-5 text-muted-foreground">{valor}</dd>
                        </div>
                      ))}
                    </dl>
                    <div className="space-y-1">
                      <h3 className="flex items-center gap-1.5 text-sm font-bold">
                        <AlignLeft aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
                        Descrição:
                      </h3>
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{aberto.descricao}</p>
                    </div>
                    {aberto.modificacoes.length > 0 && <ModificacoesRitual modificacoes={aberto.modificacoes} />}
                  </div>
                )}
              </div>
            </div>
          </section>
          )
        })()}

        {/* Aparência */}
        {chave === 'aparencia' && (
          <section className="grid items-stretch gap-4 lg:min-h-[calc(100vh-18.5rem)] lg:grid-cols-[24rem_minmax(0,1fr)]" aria-label="Aparência">
            <div className="flex flex-col items-center gap-3 rounded-lg border border-border p-4">
              <h2 className="self-start text-base font-bold">Avatar</h2>
              <label className="group relative flex aspect-square w-full cursor-pointer items-center justify-center overflow-hidden rounded-lg border-2 border-dashed border-border bg-muted text-8xl font-semibold text-muted-foreground hover:border-primary focus-within:ring-2 focus-within:ring-ring">
                {previa ? (
                  // eslint-disable-next-line @next/next/no-img-element -- prévia local (blob), sem otimizador
                  <img src={previa} alt="Prévia do avatar" className="h-full w-full object-cover" />
                ) : (
                  (nome.trim().charAt(0) || '?').toUpperCase()
                )}
                <span className="absolute inset-x-0 bottom-0 bg-black/60 py-2 text-center text-sm font-medium text-white opacity-80 group-hover:opacity-100">
                  {arquivo ? 'Trocar imagem' : 'Enviar imagem'}
                </span>
                <input type="file" accept={TIPOS_IMAGEM.join(',')} className="sr-only" onChange={(e) => {
                  escolherImagem(e.target.files?.[0] ?? null)
                  // Permite escolher o mesmo arquivo de novo depois de cancelar.
                  e.target.value = ''
                }} />
              </label>
              <p className="text-center text-xs text-muted-foreground">Opcional. JPEG, PNG ou WebP. A imagem é comprimida para menos de 2 MB.</p>
              {arquivo && (
                <div className="grid w-full grid-cols-2 gap-2">
                  <button type="button" onClick={() => original && setParaCortar(original)} className="flex h-10 items-center justify-center gap-2 rounded-full border border-border text-sm font-medium transition-colors hover:border-primary hover:bg-primary/10">
                    <Crop aria-hidden="true" className="h-4 w-4" />
                    Ajustar
                  </button>
                  <button type="button" onClick={() => escolherImagem(null)} className="flex h-10 items-center justify-center gap-2 rounded-full border border-border text-sm font-medium text-muted-foreground transition-colors hover:border-destructive hover:bg-destructive/10 hover:text-destructive">
                    <Trash2 aria-hidden="true" className="h-4 w-4" />
                    Remover
                  </button>
                </div>
              )}
            </div>

            <div className="flex min-w-0 flex-col gap-3 rounded-lg border border-border p-4">
              <div>
                <h2 className="text-base font-bold">Aparência de {nome.trim() || 'seu personagem'}</h2>
                <p className="text-sm text-muted-foreground">É o que os outros jogadores da campanha enxergam.</p>
              </div>
              <ul className="flex flex-wrap gap-2 text-xs text-muted-foreground" aria-label="Ideias do que descrever">
                {['Idade', 'Altura e porte', 'Cabelo e olhos', 'Roupas', 'Marcas ou cicatrizes', 'Jeito de agir'].map((ideia) => (
                  <li key={ideia} className="rounded border border-border px-2 py-1">{ideia}</li>
                ))}
              </ul>
              <EditorMarkdown valor={aparencia} onChange={setAparencia} rotulo="Aparência" dica="Descrição física do personagem." maxLength={5000} className="flex-1" />
              <p className="self-end text-xs text-muted-foreground">{aparencia.length} / 5000</p>
            </div>
          </section>
        )}

        {/* Revisão */}
        {chave === 'revisao' && classe && origem && resumo && preview && (
          <section className="flex flex-col gap-3 xl:min-h-[calc(100vh-18.5rem)]" aria-label="Revisão">
            <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border p-3">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-4xl font-semibold text-muted-foreground">
                {previa ? (
                  // eslint-disable-next-line @next/next/no-img-element -- prévia local (blob), sem otimizador
                  <img src={previa} alt="Avatar" className="h-full w-full object-cover" />
                ) : (
                  ((preview.nome ?? '').trim().charAt(0) || '?').toUpperCase()
                )}
              </div>
              <div className="min-w-0 flex-1 basis-60">
                <h2 className="break-words text-3xl font-bold">{preview.nome}</h2>
                <dl className="mt-2 flex flex-wrap gap-y-2 divide-x divide-border">
                  {[
                    ['Classe', classe.nome],
                    ['Origem', origem.nome],
                    ['Nível', separado ? String(nivel) : null],
                    ['NEX', `${separado ? exposicao : nex}%`],
                    ['Trilha', trilha?.nome ?? null],
                  ]
                    .filter((par): par is [string, string] => par[1] !== null)
                    .map(([nomeDoCampo, valor]) => (
                      <div key={nomeDoCampo} className="px-4 first:pl-0">
                        <dt className={rotulo}>{nomeDoCampo}</dt>
                        <dd className="text-base font-semibold">{valor}</dd>
                      </div>
                    ))}
                </dl>
              </div>
              <dl className="grid w-full grid-cols-2 gap-2 sm:w-auto sm:grid-cols-4">
                {[
                  { nomeDoValor: 'PV', valor: preview.pvMax, cor: 'bg-red-600', barra: true },
                  { nomeDoValor: 'SAN', valor: preview.sanMax, cor: 'bg-sky-600', barra: true },
                  { nomeDoValor: 'PE', valor: preview.peMax, cor: 'bg-orange-500', barra: true },
                  { nomeDoValor: 'Defesa', valor: preview.defesa, cor: 'border border-border bg-muted/50', barra: false },
                ].map(({ nomeDoValor, valor, cor, barra }) => (
                  <div key={nomeDoValor} className={cn('rounded-lg px-4 py-2 text-center sm:min-w-32', cor, barra && 'text-white')}>
                    <dt className={cn(rotulo, barra && 'text-white/85')}>{nomeDoValor}</dt>
                    <dd className="text-2xl font-bold tabular-nums">{barra ? `${valor} / ${valor}` : valor}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {(resumo.livresRestantes > 0 || resumo.extrasRestantes > 0 || resumo.gruposPendentes > 0 || (ehOcultista && resumoRituais.restantes > 0)) && (
              <div role="status" className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm text-amber-700 dark:text-amber-300">
                {(resumo.livresRestantes > 0 || resumo.extrasRestantes > 0 || resumo.gruposPendentes > 0) && <p>Ainda há escolhas de perícia em aberto. Você poderá completar na ficha.</p>}
                {ehOcultista && resumoRituais.restantes > 0 && <p>Ainda há {resumoRituais.restantes} ritual(is) por escolher. Você poderá adicionar na ficha.</p>}
              </div>
            )}

            <div className="grid gap-3 md:grid-cols-2 xl:flex-1 xl:grid-cols-3 xl:grid-rows-[auto_1fr]">
              <div className="rounded-lg border border-border p-4">
                <h3 className={rotulo}>Atributos</h3>
                <dl className="mt-3 grid grid-cols-5 gap-2">
                  {ORDEM_ATRIBUTOS.map((k) => (
                    <div key={k} title={NOME_COMPLETO[k]} className="rounded-lg bg-muted py-3 text-center text-foreground">
                      <dd className="text-2xl font-bold">{atributos[k]}</dd>
                      <dt className="text-xs font-bold uppercase">{ATRIBUTO_NOME[k]}</dt>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="rounded-lg border border-border p-4">
                <h3 className={rotulo}>Perícias treinadas ({resumo.todas.size})</h3>
                <dl className="mt-3 space-y-2">
                  {ORDEM_ATRIBUTOS.map((k) => {
                    const nomes = PERICIAS.filter((x) => x.atributo === k && resumo.todas.has(x.nome))
                      .map((x) => x.nome)
                      .sort((a, b) => a.localeCompare(b, 'pt-BR'))
                    if (nomes.length === 0) return null
                    return (
                      <div key={k} className="flex items-start gap-3">
                        <dt className="w-8 shrink-0 pt-1 text-xs font-bold uppercase text-muted-foreground" title={NOME_COMPLETO[k]}>
                          {ATRIBUTO_NOME[k]}
                        </dt>
                        <dd className="flex min-w-0 flex-wrap gap-1.5">
                          {nomes.map((n) => {
                            const grau = grausValidos[n] ?? 0
                            return (
                              <span key={n} className="rounded bg-muted px-2 py-1 text-xs font-medium text-foreground">
                                {n}
                                {grau > 0 && <span className="ml-1 opacity-75">· {NOME_GRAU[1 + grau]}</span>}
                              </span>
                            )
                          })}
                        </dd>
                      </div>
                    )
                  })}
                </dl>
              </div>

              <div className="rounded-lg border border-border p-4 md:col-span-2 xl:col-span-1">
                <h3 className={rotulo}>Habilidades</h3>
                <ul className="mt-3 divide-y divide-border text-sm">
                  {[
                    { origemDaHabilidade: 'Origem', nomes: origem.nomeDoPoder ? [origem.nomeDoPoder] : [] },
                    { origemDaHabilidade: 'Trilha', nomes: trilha ? habilidadesLiberadas(trilha, nex).map((h) => h.nome) : [] },
                    { origemDaHabilidade: classe.nome, nomes: poderesEscolhidos.map((x) => x.nome) },
                  ].flatMap(({ origemDaHabilidade, nomes }) =>
                    nomes.map((habilidade) => (
                      <li key={`${origemDaHabilidade}:${habilidade}`} className="flex items-center justify-between gap-3 py-2">
                        <span className="font-medium">{habilidade.replace(/\.$/, '')}</span>
                        <span className={cn('shrink-0 rounded px-1.5 py-0.5 text-xs font-bold uppercase', origemDaHabilidade === 'Origem' ? 'bg-teal-500/15 text-teal-700 dark:text-teal-300' : origemDaHabilidade === 'Trilha' ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300' : 'bg-primary/15 text-primary-forte')}>{origemDaHabilidade}</span>
                      </li>
                    )),
                  )}
                </ul>
              </div>

              {rituaisEscolhidos.length > 0 && (
                <div className="rounded-lg border border-border p-4">
                  <h3 className={rotulo}>Rituais ({rituaisEscolhidos.length})</h3>
                  <ul className="mt-3 divide-y divide-border text-sm">
                    {[...rituaisEscolhidos]
                      .sort((a, b) => (a.elementos[0] ?? '').localeCompare(b.elementos[0] ?? '', 'pt-BR') || a.circulo - b.circulo || a.nome.localeCompare(b.nome, 'pt-BR'))
                      .map((r) => (
                      <li key={`${r.slug}-${r.elementos.join()}`} className="flex flex-wrap items-center justify-between gap-2 py-2">
                        <span className="font-medium">{r.nome}</span>
                        <span className="flex items-center gap-1">
                          {r.elementos.map((el) => (
                            <span key={el} className={`rounded px-1.5 py-0.5 text-xs font-bold uppercase ${getElementStyle(el).pill}`}>{el}</span>
                          ))}
                          <span className="ml-1 text-xs text-muted-foreground">{r.circulo}º</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className={cn('rounded-lg border border-border p-4 md:col-span-2', rituaisEscolhidos.length > 0 ? 'xl:col-span-2' : 'xl:col-span-3')}>
                <h3 className={cn(rotulo, 'mb-3')}>Aparência</h3>
                {aparencia.trim() ? <MarkdownText text={aparencia.trim()} quebras /> : <p className="text-sm text-muted-foreground">Sem descrição.</p>}
              </div>
            </div>

            <p className="mt-auto text-xs text-muted-foreground">PV, PE e SAN já somam os bônus de origem, trilha e poderes. Você ajusta tudo na ficha depois.</p>
          </section>
        )}

        {erro && (
          <p role="alert" className="mt-4 rounded border border-red-800 bg-red-950/50 px-3 py-2 text-sm text-red-300">
            {erro}
          </p>
        )}

        <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
          <button type="button" onClick={() => setPasso((p) => p - 1)} disabled={passo === 0 || criando} className={botaoSecundario}>
            Voltar
          </button>
          {passo < passos.length - 1 ? (
            <div className="flex items-center gap-3">
              {!podeAvancar && (
                <span className="text-xs text-muted-foreground">Complete este passo para continuar</span>
              )}
              <button type="button" onClick={() => { setErro(null); setPasso((p) => p + 1) }} disabled={!podeAvancar} className={botaoPrimario}>
                Próximo
              </button>
            </div>
          ) : (
            <button type="button" onClick={criar} disabled={criando || !classe || !origem} className={botaoPrimario}>
              {criando ? 'Criando…' : 'Criar ficha'}
            </button>
          )}
        </div>
      </div>
    </main>
  )
}
