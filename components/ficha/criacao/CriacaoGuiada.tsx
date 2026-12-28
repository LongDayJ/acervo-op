'use client'

import SimboloAtributos from '../SimboloAtributos'
import { useMemo, useState } from 'react'
import Link from 'next/link'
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
import { ATRIBUTO_NOME, PERICIAS } from '@/lib/ficha-rules'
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
const MAX_IMAGEM = 2 * 1024 * 1024

const painel = 'rounded-lg border border-primary/60 bg-card p-4 text-foreground sm:p-6'
const rotulo = 'text-[11px] font-bold uppercase tracking-wider text-muted-foreground'
const campoTexto =
  'w-full border-0 border-b border-muted-foreground/60 bg-transparent px-0 py-1.5 text-base text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none'
const botaoPrimario = 'rounded bg-primary text-primary-foreground px-5 py-2 text-sm font-semibold hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40'
const botaoSecundario = 'rounded border border-muted-foreground/60 px-5 py-2 text-sm text-foreground hover:bg-accent disabled:opacity-40'

interface Props {
  origens: Origem[]
  trilhas: TrilhaResumo[]
  poderes: PoderResumo[]
  rituais: RitualResumo[]
  campanhaId: number | null
}

/** Chip de perícia: travado (veio da origem ou da classe), escolhido ou livre. */
function Chip({
  nome,
  estado,
  nota,
  onClick,
  desabilitado,
}: {
  nome: string
  estado: 'travada' | 'escolhida' | 'livre'
  nota?: string
  onClick?: () => void
  desabilitado?: boolean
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
      className={`rounded border px-2.5 py-1 text-sm disabled:cursor-not-allowed ${estado === 'livre' && desabilitado ? 'opacity-35' : ''} ${cls}`}
    >
      {nome}
      {nota && <span className="ml-1.5 text-[11px] uppercase opacity-80">{nota}</span>}
    </button>
  )
}

export default function CriacaoGuiada({ origens, trilhas, poderes, rituais, campanhaId }: Props) {
  const router = useRouter()
  const [passo, setPasso] = useState(0)
  const [nome, setNome] = useState('')
  const [classeSlug, setClasseSlug] = useState<string | null>(null)
  const [origemSlug, setOrigemSlug] = useState<string | null>(null)
  const [busca, setBusca] = useState('')
  const [atributos, setAtributos] = useState<Atributos>({ ...ATRIBUTOS_INICIAIS })
  const [escolhasClasse, setEscolhasClasse] = useState<Record<number, string>>({})
  const [extrasOrigem, setExtrasOrigem] = useState<string[]>([])
  const [livres, setLivres] = useState<string[]>([])
  const [nex, setNex] = useState(5)
  const [trilhaSlug, setTrilhaSlug] = useState<string | null>(null)
  const [poderesSel, setPoderesSel] = useState<string[]>([])
  const [extrasGrau, setExtrasGrau] = useState<Record<string, number>>({})
  const [rituaisSel, setRituaisSel] = useState<string[]>([])
  const [buscaRitual, setBuscaRitual] = useState('')
  const [circuloRitual, setCirculoRitual] = useState<number | null>(null)
  const [elementoRitual, setElementoRitual] = useState<string | null>(null)
  const [aparencia, setAparencia] = useState('')
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [previa, setPrevia] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [criando, setCriando] = useState(false)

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
  const rituaisEscolhidos = rituais.filter((r) => rituaisSel.includes(r.slug))
  const resumoRituais = resumirRituais(rituaisEscolhidos, nex)
  const elementosDosRituais = useMemo(() => [...new Set(rituais.flatMap((r) => r.elementos))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [rituais])
  const rituaisVisiveis = useMemo(() => {
    const termo = normalizar(buscaRitual)
    const limite = maiorCirculo(nex)
    return rituais
      .filter((r) => r.circulo >= 1 && r.circulo <= limite)
      .filter((r) => (circuloRitual === null ? true : r.circulo === circuloRitual))
      .filter((r) => (elementoRitual === null ? true : r.elementos.includes(elementoRitual)))
      .filter((r) => (termo ? normalizar(r.nome).includes(termo) : true))
      .sort((a, b) => a.circulo - b.circulo || a.nome.localeCompare(b.nome, 'pt-BR'))
  }, [rituais, nex, buscaRitual, circuloRitual, elementoRitual])
  const treinadas = resumo?.todas ?? new Set<string>()
  const contextoReq = { atributos, treinadas, nex }
  const poderesEscolhidos = poderesDaClasse.filter((p) => poderesSel.includes(p.slug))
  const poderesInvalidos = poderesEscolhidos.filter((p) => !avaliarRequisitos(p.requisitos, contextoReq).atende)

  const grausValidos = extrasValidos(extrasGrau, treinadas, marcos.aumentosGrau)
  const grauTotal = pontosDeGrau(atributos.int, marcos.aumentosGrau)
  const grauRestantes = grauTotal - pontosDeGrauUsados(grausValidos)

  const origensFiltradas = useMemo(() => {
    const termo = normalizar(busca)
    return termo ? origens.filter((o) => normalizar(o.nome).includes(termo)) : origens
  }, [origens, busca])

  /** Tudo que depende da classe, da origem ou do NEX volta ao começo quando eles mudam. */
  function limparEscolhas(inclui: { atributos?: boolean; trilha?: boolean } = {}) {
    setEscolhasClasse({})
    setExtrasOrigem([])
    setLivres([])
    setExtrasGrau({})
    setPoderesSel([])
    setRituaisSel([])
    if (inclui.trilha) setTrilhaSlug(null)
    if (inclui.atributos) setAtributos({ ...ATRIBUTOS_INICIAIS })
  }

  function escolherClasse(slug: string) {
    setClasseSlug(slug)
    const nova = classePorSlug(slug)
    if (nova?.semTreino) setNex(0)
    else if (nex === 0) setNex(5)
    // Os pontos de atributo mudam entre classes com e sem treinamento.
    limparEscolhas({ trilha: true, atributos: (nova?.semTreino === true) !== semTreino })
  }

  function escolherOrigem(slug: string) {
    setOrigemSlug(slug)
    limparEscolhas()
  }

  function escolherNex(valor: number) {
    setNex(valor)
    limparEscolhas({ atributos: true, trilha: true })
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
    if (previa) URL.revokeObjectURL(previa)
    if (!f) {
      setArquivo(null)
      setPrevia(null)
      return
    }
    if (!TIPOS_IMAGEM.includes(f.type)) return setErro('Use uma imagem JPEG, PNG ou WebP.')
    if (f.size > MAX_IMAGEM) return setErro('A imagem passa de 2 MB.')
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
      ? { nome, classe, origem, nex, atributos, treinadas: resumo.todas, extrasGrau: grausValidos, trilha, poderes: poderesEscolhidos, rituais: rituaisEscolhidos, aparencia }
      : null

  async function criar() {
    if (!classe || !origem || !resumo) return
    setErro(null)
    setCriando(true)

    const e = entrada()
    if (!e) return setCriando(false)
    const dados = montarFicha(e)
    const res = await criarFichaGuiada(dados, campanhaId ?? undefined)
    if (!res.ok) {
      setCriando(false)
      return setErro(res.error)
    }

    // A imagem é opcional: se o envio falhar, a ficha já existe e dá para enviar de novo na aba Descrição.
    if (arquivo) {
      const form = new FormData()
      form.append('file', arquivo)
      await fetch(`/api/fichas/${res.data.id}/avatar`, { method: 'PUT', body: form }).catch(() => null)
    }
    router.push(`/fichas/${res.data.id}`)
  }

  const dadosPreview = entrada()
  const preview = dadosPreview ? montarFicha(dadosPreview) : null

  return (
    <main className="mx-auto max-w-4xl px-3 py-6">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-foreground">Criar agente</h1>
        <Link href={campanhaId ? `/campanhas/${campanhaId}` : '/fichas'} className="text-xs text-muted-foreground hover:text-foreground">
          Cancelar
        </Link>
      </div>

      <div className={painel}>
        {/* Efeito de gradiente de meta: mostrar quanto falta motiva a terminar. */}
        <div className="mb-3">
          <p className="mb-1 text-xs text-muted-foreground">
            Passo {Math.min(passo, passos.length - 1) + 1} de {passos.length}
          </p>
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
        <ol className="mb-6 flex flex-wrap gap-x-4 gap-y-2 text-xs" aria-label="Passos">
          {passos.map((k, i) => (
            <li key={k} aria-current={i === passo ? 'step' : undefined}>
              <button
                type="button"
                disabled={i > passo || criando}
                onClick={() => setPasso(i)}
                className={`flex items-center gap-1.5 uppercase tracking-wide ${i === passo ? 'font-bold text-foreground' : i < passo ? 'text-primary hover:text-primary' : 'text-muted-foreground'}`}
              >
                <span className={`flex h-5 w-5 items-center justify-center rounded-full border text-[11px] ${i === passo ? 'border-primary bg-primary text-primary-foreground' : 'border-border'}`}>{i + 1}</span>
                {ROTULO_PASSO[k]}
              </button>
            </li>
          ))}
        </ol>

        {/* 1. Classe */}
        {chave === 'classe' && (
          <section className="space-y-5" aria-label="Classe">
            <label className="block">
              <span className={rotulo}>Nome do personagem</span>
              <input value={nome} maxLength={255} onChange={(e) => setNome(e.target.value)} placeholder="Como o agente se chama?" className={campoTexto} />
            </label>

            <label className="block">
              <span className={rotulo}>NEX inicial</span>
              <select value={nex} disabled={semTreino} onChange={(e) => escolherNex(Number(e.target.value))} className="mt-1 block w-32 rounded border border-border bg-background px-2 py-1.5 text-sm text-foreground focus:border-primary focus:outline-none">
                {(semTreino ? [0] : NEX_OPCOES).map((n) => (
                  <option key={n} value={n}>
                    {n}%
                  </option>
                ))}
              </select>
              <span className="mt-1 block text-xs text-muted-foreground">
                {semTreino
                  ? 'Sem treinamento da Ordem: NEX 0%.'
                  : nex === 5
                  ? 'O personagem iniciante começa com NEX 5%: ainda sem trilha nem poderes de classe.'
                  : `Neste NEX: ${[marcos.trilha && 'trilha', marcos.poderes > 0 && `${marcos.poderes} poder(es) de classe`, marcos.aumentosAtributo > 0 && `+${marcos.aumentosAtributo} em atributos`, marcos.aumentosGrau > 0 && `${marcos.aumentosGrau} aumento(s) de grau de treinamento`].filter(Boolean).join(', ')}.`}
              </span>
            </label>

            <fieldset>
              <legend className={`${rotulo} mb-2`}>Classe</legend>
              <div className="grid gap-3 sm:grid-cols-3">
                {CLASSES.map((c) => (
                  <button
                    key={c.slug}
                    type="button"
                    onClick={() => escolherClasse(c.slug)}
                    aria-pressed={classeSlug === c.slug}
                    className={`rounded border p-3 text-left transition-colors ${classeSlug === c.slug ? 'border-primary bg-primary/10' : 'border-border hover:bg-accent/60'}`}
                  >
                    <p className="text-base font-bold">{c.nome}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{c.resumo}</p>
                    <p className="mt-2 text-[11px] text-muted-foreground">Proficiências: {c.proficiencias}.</p>
                  </button>
                ))}
              </div>
            </fieldset>
          </section>
        )}

        {/* 2. Origem */}
        {chave === 'origem' && (
          <section className="grid gap-4 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]" aria-label="Origem">
            <div className="space-y-2">
              <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar origem" aria-label="Buscar origem" className={campoTexto} />
              <ul className="max-h-[22rem] space-y-1 overflow-y-auto pr-1">
                {origensFiltradas.map((o) => {
                  const p = periciasDaOrigem(o)
                  return (
                    <li key={o.slug}>
                      <button
                        type="button"
                        onClick={() => escolherOrigem(o.slug)}
                        aria-pressed={origemSlug === o.slug}
                        className={`w-full rounded border px-3 py-2 text-left text-sm ${origemSlug === o.slug ? 'border-primary bg-primary/10' : 'border-border hover:bg-accent/60'}`}
                      >
                        <span className="font-semibold">{o.nome}</span>
                        <span className="block text-[11px] text-muted-foreground">{p.fixas.join(' · ') || 'Perícias à escolha'}</span>
                      </button>
                    </li>
                  )
                })}
                {origensFiltradas.length === 0 && <li className="text-sm text-muted-foreground">Nenhuma origem encontrada.</li>}
              </ul>
            </div>

            <div className="min-w-0 rounded border border-border p-4">
              {origem && daOrigem ? (
                <div className="space-y-3">
                  <h2 className="text-lg font-bold">{origem.nome}</h2>
                  <p className="whitespace-pre-wrap text-sm text-muted-foreground">{origem.descricao}</p>
                  <p className="text-sm">
                    <span className="text-primary">Perícias treinadas:</span> {daOrigem.fixas.join(' e ') || '—'}
                    {daOrigem.extras > 0 && ` + ${daOrigem.extras} à escolha`}
                  </p>
                  {daOrigem.aviso && <p className="text-xs text-muted-foreground">{daOrigem.aviso}</p>}
                  {origem.nomeDoPoder && (
                    <div className="rounded bg-[#1f1f1f] p-3">
                      <p className="font-bold">{origem.nomeDoPoder}</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{origem.poderDeOrigem}</p>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Escolha uma origem para ver a descrição, as perícias e o poder.</p>
              )}
            </div>
          </section>
        )}

        {/* 3. Atributos */}
        {chave === 'atributos' && (
          <section className="space-y-4" aria-label="Atributos">
            <p className="text-sm text-muted-foreground">
              Todos começam em 1 e você tem <strong>{semTreino ? 3 : 4} pontos</strong> para distribuir. O máximo inicial é 3. Você pode reduzir{' '}
              <strong>um</strong> atributo para 0 e ganhar 1 ponto a mais. Intelecto dá perícias treinadas extras.
              {marcos.aumentosAtributo > 0 && (
                <>
                  {' '}
                  Pelo NEX {nex}%, você tem <strong>+{marcos.aumentosAtributo}</strong> ponto(s) de aumento de atributo, que podem levar um atributo até {ATRIBUTO_MAXIMO}.
                </>
              )}
            </p>
            <p className="text-sm" role="status">
              Pontos restantes: <strong className={pontosRestantes(atributos, aumentos) < 0 ? 'text-red-400' : 'text-primary'}>{pontosRestantes(atributos, aumentos)}</strong>
            </p>
            {/* Celular: lista com botões grandes (alvo de toque de 44 px). A partir de sm, o símbolo. */}
            <ul className="space-y-2 sm:hidden">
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
            <div className="hidden sm:block">
            <SimboloAtributos
              largura="max-w-[34rem]"
              hexagono={(k) => (
                <>
                  {/* Nome e sigla já estão na arte; aqui só o valor, com − e + nos lados, na metade de cima do círculo. */}
                  <span className="flex items-center gap-1">
                    <button type="button" onClick={() => ajustar(k, -1)} disabled={!podeDiminuir(atributos, k)} aria-label={`Diminuir ${NOME_COMPLETO[k]}`} className="flex h-6 w-6 items-center justify-center rounded border border-border bg-card text-sm leading-none hover:bg-accent disabled:opacity-30">
                      −
                    </button>
                    <span className="min-w-[1.6ch] text-center text-[clamp(1.1rem,4.5vw,1.8rem)] font-bold leading-none dark:text-white" aria-label={`${NOME_COMPLETO[k]}: ${atributos[k]}`}>{atributos[k]}</span>
                    <button type="button" onClick={() => ajustar(k, 1)} disabled={!podeAumentar(atributos, k, aumentos)} aria-label={`Aumentar ${NOME_COMPLETO[k]}`} className="flex h-6 w-6 items-center justify-center rounded border border-border bg-card text-sm leading-none hover:bg-accent disabled:opacity-30">
                      +
                    </button>
                  </span>
                </>
              )}
            />
            </div>
          </section>
        )}

        {/* 4. Perícias */}
        {chave === 'pericias' && classe && daOrigem && resumo && (
          <section className="space-y-5" aria-label="Perícias">
            <div>
              <p className={rotulo}>Da origem</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {daOrigem.fixas.map((n) => <Chip key={n} nome={n} estado="travada" nota="origem" />)}
                {daOrigem.fixas.length === 0 && <span className="text-sm text-muted-foreground">Nenhuma fixa.</span>}
              </div>
            </div>

            {(classe.fixas.length > 0 || classe.escolhas.length > 0) && (
              <div>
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
              <div>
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

            <div>
              <p className={rotulo}>
                Perícias livres: restam <span className={resumo.livresRestantes < 0 ? 'text-red-400' : 'text-primary'}>{resumo.livresRestantes}</span> de {resumo.livresTotal}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">{classe.livresBase} da classe + Intelecto ({atributos.int}). Perícia repetida com a origem vira uma escolha a mais.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {PERICIAS.map((p) => {
                  const travada = resumo.origem.includes(p.nome) || resumo.classe.includes(p.nome)
                  const marcada = livres.includes(p.nome)
                  const jaExtra = extrasOrigem.includes(p.nome)
                  if (travada) return <Chip key={p.nome} nome={p.nome} estado="travada" nota={resumo.origem.includes(p.nome) ? 'origem' : 'classe'} />
                  if (jaExtra) return <Chip key={p.nome} nome={p.nome} estado="travada" nota="origem" />
                  return <Chip key={p.nome} nome={p.nome} estado={marcada ? 'escolhida' : 'livre'} desabilitado={!marcada && resumo.livresRestantes <= 0} onClick={() => setLivres((l) => alternar(l, p.nome))} />
                })}
              </div>
              {excedeu && <p className="mt-2 text-xs text-red-400">Você escolheu perícias demais. Desmarque algumas para continuar.</p>}
            </div>

            {marcos.aumentosGrau > 0 && (
              <div>
                <p className={rotulo}>
                  Grau de treinamento: restam <span className={grauRestantes < 0 ? 'text-red-400' : 'text-primary'}>{grauRestantes}</span> de {grauTotal}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Pelo NEX {nex}%: 2 + Intelecto ({atributos.int}) perícias sobem um grau em cada marco (treinado, veterano, expert).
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
          </section>
        )}

        {/* Trilha */}
        {chave === 'trilha' && classe && (
          <section className="space-y-3" aria-label="Trilha">
            <p className="text-sm text-muted-foreground">A trilha é a especialização da classe, escolhida em NEX 10%. Você recebe as habilidades dela já liberadas no NEX {nex}%.</p>
            {trilhasDaClasse.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma trilha cadastrada para esta classe.</p>}
            <div className="grid gap-3 sm:grid-cols-2">
              {trilhasDaClasse.map((t) => (
                <button
                  key={t.slug}
                  type="button"
                  aria-pressed={trilhaSlug === t.slug}
                  onClick={() => setTrilhaSlug(t.slug)}
                  className={`rounded border p-3 text-left ${trilhaSlug === t.slug ? 'border-primary bg-primary/10' : 'border-border hover:bg-accent/60'}`}
                >
                  <p className="text-base font-bold">{t.nome}</p>
                  <p className="mt-1 line-clamp-3 text-xs text-muted-foreground">{t.descricao}</p>
                  <ul className="mt-2 space-y-0.5 text-[11px] text-muted-foreground">
                    {habilidadesLiberadas(t, nex).map((h) => (
                      <li key={h.progressao}>
                        NEX {h.progressao}%: <span className="text-foreground">{h.nome}</span>
                      </li>
                    ))}
                  </ul>
                </button>
              ))}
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
            <p className="text-[11px] text-muted-foreground">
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
                        <p className="text-[11px] text-muted-foreground">Requisitos: {textoReq || 'nenhum'}</p>
                        {!av.atende && <p className="text-[11px] text-red-400">Não atende: {av.naoAtendidos.join('; ')}</p>}
                        {av.atende && av.naoVerificados.length > 0 && <p className="text-[11px] text-amber-400">Confira: {av.naoVerificados.join('; ')}</p>}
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
                      <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">{p.descricao}</p>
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
        {chave === 'rituais' && (
          <section className="space-y-3" aria-label="Rituais">
            <p className={rotulo}>
              Rituais conhecidos: restam <span className="text-primary">{resumoRituais.restantes}</span> de {vagasRituais.total}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Você começa com 3 rituais de 1º círculo e aprende um a cada avanço de NEX, de qualquer círculo que já lance
              (2º em NEX 25%, 3º em 55% e 4º em 85%). Neste NEX: 1º círculo
              {vagasRituais.ate2 > 0 ? ` (${resumoRituais.porCirculo[1]}), 2º até ${vagasRituais.ate2}` : ''}
              {vagasRituais.ate3 > 0 ? `, 3º até ${vagasRituais.ate3}` : ''}
              {vagasRituais.ate4 > 0 ? `, 4º até ${vagasRituais.ate4}` : ''}.
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <input value={buscaRitual} onChange={(e) => setBuscaRitual(e.target.value)} placeholder="Buscar ritual" aria-label="Buscar ritual" className={`${campoTexto} max-w-xs`} />
              {Array.from({ length: maiorCirculo(nex) }, (_, i) => i + 1).map((c) => (
                <button key={c} type="button" aria-pressed={circuloRitual === c} onClick={() => setCirculoRitual((atual) => (atual === c ? null : c))} className={`rounded border px-2 py-1 text-xs ${circuloRitual === c ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:bg-accent'}`}>
                  {c}º círculo ({resumoRituais.porCirculo[c as 1 | 2 | 3 | 4]})
                </button>
              ))}
              {elementosDosRituais.map((el) => (
                <button key={el} type="button" aria-pressed={elementoRitual === el} onClick={() => setElementoRitual((atual) => (atual === el ? null : el))} className={`rounded border px-2 py-1 text-xs ${elementoRitual === el ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:bg-accent'}`}>
                  {el}
                </button>
              ))}
            </div>

            {rituais.length === 0 && (
              <p role="alert" className="rounded border border-amber-700 bg-amber-950/40 px-3 py-2 text-sm text-amber-300">
                Não foi possível carregar a lista de rituais. Recarregue a página ou adicione os rituais depois, na ficha.
              </p>
            )}
            <ul className="max-h-[26rem] space-y-2 overflow-y-auto pr-1">
              {rituaisVisiveis.map((r) => {
                const marcado = rituaisSel.includes(r.slug)
                const bloqueado = !marcado && !cabeRitual(rituaisEscolhidos, r.circulo, nex)
                return (
                  <li key={r.slug} className={`rounded border p-3 ${marcado ? 'border-primary bg-primary/10' : 'border-border'}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold">
                          {r.nome} <span className="ml-1 text-[11px] font-normal text-muted-foreground">{r.circulo}º círculo{r.fonte ? ` · ${r.fonte}` : ''}</span>
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {[r.elementos.join(', '), r.execucao, r.alcance, r.duracao].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-pressed={marcado}
                        disabled={bloqueado}
                        title={bloqueado ? 'Sem vaga para este círculo' : undefined}
                        onClick={() => setRituaisSel((l) => (l.includes(r.slug) ? l.filter((x) => x !== r.slug) : [...l, r.slug]))}
                        className={`shrink-0 rounded border px-3 py-1 text-xs disabled:opacity-35 ${marcado ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:bg-accent'}`}
                      >
                        {marcado ? 'Escolhido' : 'Escolher'}
                      </button>
                    </div>
                    <details className="mt-1">
                      <summary className="cursor-pointer text-xs text-primary">Ver descrição</summary>
                      <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">{r.descricao}</p>
                    </details>
                  </li>
                )
              })}
              {rituais.length > 0 && rituaisVisiveis.length === 0 && <li className="text-sm text-muted-foreground">Nenhum ritual encontrado com esses filtros.</li>}
            </ul>
          </section>
        )}

        {/* Aparência */}
        {chave === 'aparencia' && (
          <section className="grid gap-5 sm:grid-cols-[10rem_minmax(0,1fr)]" aria-label="Aparência">
            <div className="space-y-2">
              <div className="flex h-40 w-40 items-center justify-center overflow-hidden rounded-lg bg-muted text-4xl font-semibold text-muted-foreground">
                {previa ? (
                  // eslint-disable-next-line @next/next/no-img-element -- prévia local (blob), sem otimizador
                  <img src={previa} alt="Prévia do avatar" className="h-full w-full object-cover" />
                ) : (
                  (nome.trim().charAt(0) || '?').toUpperCase()
                )}
              </div>
              <label className="inline-block cursor-pointer rounded border border-muted-foreground/60 px-3 py-1.5 text-xs hover:bg-accent">
                {arquivo ? 'Trocar imagem' : 'Enviar imagem'}
                <input type="file" accept={TIPOS_IMAGEM.join(',')} className="sr-only" onChange={(e) => escolherImagem(e.target.files?.[0] ?? null)} />
              </label>
              {arquivo && (
                <button type="button" onClick={() => escolherImagem(null)} className="ml-2 text-xs text-muted-foreground hover:text-foreground">
                  Remover
                </button>
              )}
            </div>
            <label className="block">
              <span className={rotulo}>Aparência</span>
              <textarea value={aparencia} maxLength={5000} rows={7} onChange={(e) => setAparencia(e.target.value)} placeholder="Descrição física do personagem. É o que os outros jogadores da campanha enxergam." className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none" />
            </label>
          </section>
        )}

        {/* Revisão */}
        {chave === 'revisao' && classe && origem && resumo && preview && (
          <section className="space-y-4" aria-label="Revisão">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className={rotulo}>Agente</p>
                <p className="text-lg font-bold">{preview.nome}</p>
                <p className="text-sm text-muted-foreground">{classe.nome} · {origem.nome} · NEX {nex}%{trilha ? ` · ${trilha.nome}` : ''}</p>
              </div>
              <div>
                <p className={rotulo}>Recursos iniciais</p>
                <p className="text-sm">PV {preview.pvMax} · PE {preview.peMax} · SAN {preview.sanMax} · Defesa {preview.defesa}</p>
              </div>
              <div>
                <p className={rotulo}>Atributos</p>
                <p className="text-sm">{ORDEM_ATRIBUTOS.map((k) => `${ATRIBUTO_NOME[k]} ${atributos[k]}`).join(' · ')}</p>
              </div>
              <div>
                <p className={rotulo}>Poder de origem</p>
                <p className="text-sm">{origem.nomeDoPoder || '—'}</p>
              </div>
              {trilha && (
                <div>
                  <p className={rotulo}>Trilha: {trilha.nome}</p>
                  <p className="text-sm">{habilidadesLiberadas(trilha, nex).map((h) => h.nome).join(', ') || '—'}</p>
                </div>
              )}
              {rituaisEscolhidos.length > 0 && (
                <div>
                  <p className={rotulo}>Rituais ({rituaisEscolhidos.length})</p>
                  <p className="text-sm">{rituaisEscolhidos.map((r) => `${r.nome} (${r.circulo}º)`).join(', ')}</p>
                </div>
              )}
              {poderesEscolhidos.length > 0 && (
                <div>
                  <p className={rotulo}>Poderes de {classe.nome}</p>
                  <p className="text-sm">{poderesEscolhidos.map((p) => p.nome).join(', ')}</p>
                </div>
              )}
            </div>
            <div>
              <p className={rotulo}>Perícias treinadas ({resumo.todas.size})</p>
              <p className="mt-1 text-sm text-emerald-300">{[...resumo.todas]
                  .sort((a, b) => a.localeCompare(b, 'pt-BR'))
                  .map((n) => ((grausValidos[n] ?? 0) > 0 ? `${n} (${NOME_GRAU[1 + (grausValidos[n] ?? 0)]})` : n))
                  .join(', ') || '—'}</p>
              {ehOcultista && resumoRituais.restantes > 0 && (
                <p className="mt-1 text-xs text-amber-400">Ainda há {resumoRituais.restantes} ritual(is) por escolher. Você poderá adicionar na ficha.</p>
              )}
              {(resumo.livresRestantes > 0 || resumo.extrasRestantes > 0 || resumo.gruposPendentes > 0) && (
                <p className="mt-1 text-xs text-amber-400">Ainda há escolhas de perícia em aberto. Você poderá completar na ficha.</p>
              )}
            </div>
            {aparencia.trim() && <p className="whitespace-pre-wrap text-sm text-muted-foreground">{aparencia.trim()}</p>}
            <p className="text-xs text-muted-foreground">Bônus de origem, trilha e poderes não entram no cálculo de PV, PE e SAN. Você ajusta tudo na ficha depois.</p>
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
