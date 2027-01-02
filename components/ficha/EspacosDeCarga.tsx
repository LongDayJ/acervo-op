/** Um lugar por espaço, sempre dez por linha: o ícone do item que o ocupa ou, se livre, só o contorno. */

import { lazy, Suspense, type ReactNode } from 'react'
import { Bomb, Package, Pill, Shield, Skull, Smartphone, Sparkles, Wrench } from 'lucide-react'
import { NOMES_DE_ARMA, NOMES_DE_EQUIPAMENTO, NOMES_DE_ITEM, type NomeComDesenho, type NomeDeArma } from './nomes-de-itens'
import { lerItemDePericia } from '@/lib/kit'
import { lerComponente } from '@/lib/componentes'

export type IconeDeItem = keyof typeof GERAIS | NomeComDesenho

export interface Ocupante {
  nome: string
  icone: IconeDeItem
  espacos: number
}

/** O Lucide não tem faca, pistola, arco nem bala: desenhos próprios. */
const desenho = (formas: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6">
    {formas}
  </svg>
)

const GERAIS = {
  'corpo-a-corpo': desenho(
    <>
      <path d="M22 2c-6 1-10.5 4.5-13.5 10l3.5 3.5C17.500 12.500 21 8 22 2z" />
      <path d="m6.3 11.6 6.1 6.1-1.6 1.6-6.1-6.1z" />
      <path d="m5.8 15.6 2.6 2.6-3.6 3.6a1.83 1.83 0 0 1-2.6-2.6z" />
    </>,
  ),
  'arma-de-fogo': desenho(<path d="M2 6h19v2h1v4h-8v1a3 3 0 0 1-3 3h-1l-1.5 5H3.500L5 12H2V6zm8.500 6-.5 2h1a1 1 0 0 0 1-1v-1z" />),
  'arma-de-disparo': desenho(
    <>
      <path d="M5 2c8 1.500 13 5 13 10s-5 8.500-13 10v-2.500c6-1.500 10.500-4 10.500-7.500S11 6 5 4.500z" />
      <path d="M2 11h16v-2l5 3-5 3v-2H2z" />
    </>,
  ),
  municao: desenho(
    <>
      <path d="M7 9c0-4 2-7 3-8 1 1 3 4 3 8z" transform="translate(2 0)" />
      <path d="M9 10h6v9H9zM8.500 20h7v3h-7z" />
    </>,
  ),
  protecao: <Shield className="h-6 w-6" />,
  explosivo: <Bomb className="h-6 w-6" />,
  medicamento: <Pill className="h-6 w-6" />,
  amaldicoado: <Skull className="h-6 w-6" />,
  paranormal: <Sparkles className="h-6 w-6" />,
  operacional: <Wrench className="h-6 w-6" />,
  acessorio: <Smartphone className="h-6 w-6" />,
  geral: <Package className="h-6 w-6" />,
} satisfies Record<string, ReactNode>

const DesenhoDoItem = lazy(() => import('./icones-de-itens'))

/** Nome renomeado pelo jogador: usa o da família. A primeira regra que casar vence. */
const POR_FAMILIA: readonly (readonly [RegExp, NomeDeArma])[] = [
  [/lanca-chamas/, 'lanca-chamas'],
  [/bazuca/, 'bazuca'],
  [/espingarda/, 'espingarda'],
  [/metralhadora/, 'metralhadora'],
  [/fuzil/, 'fuzil de assalto'],
  [/revolver/, 'revolver'],
  [/pistola/, 'pistola'],
  [/balestra/, 'balestra'],
  [/\bbesta\b/, 'besta'],
  [/\barco\b/, 'arco'],
  [/motosserra/, 'motosserra'],
  [/corrente/, 'corrente'],
  [/gancho/, 'gancho de carne'],
  [/foice|gadanho/, 'gadanho'],
  [/\blanca\b/, 'lanca'],
  [/bastao/, 'bastao'],
  [/martelo/, 'martelo'],
  [/machad/, 'machado'],
  [/espada/, 'espada'],
  [/faca/, 'faca'],
]

const DE_ARMA: ReadonlySet<string> = new Set(NOMES_DE_ARMA)
const COM_DESENHO: ReadonlySet<string> = new Set([...NOMES_DE_EQUIPAMENTO, ...NOMES_DE_ITEM])
const eArma = (nome: string): nome is NomeDeArma => DE_ARMA.has(nome)
const eItem = (nome: string): nome is Exclude<NomeComDesenho, NomeDeArma> => COM_DESENHO.has(nome)
const eGeral = (icone: IconeDeItem): icone is keyof typeof GERAIS => Object.hasOwn(GERAIS, icone)

/** Amarras e scanner têm um desenho só, qualquer que seja o elemento. */
const MESMO_DESENHO = ['amarras de', 'scanner de manifestacao paranormal de', 'componentes ritualisticos de'] as const

const semAcento = (nome: string) =>
  nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ \(\d+\)$/, '').trim()

/** Ícone de qualquer item que não é arma, pelo nome; null se não for do livro. */
export function iconeDoEquipamentoPorNome(nome: string): IconeDeItem | null {
  const limpo = semAcento(nome).replace(/’/g, "'")
  if (eItem(limpo)) return limpo
  // Item de uma perícia sem desenho próprio (vestimenta) usa o do item.
  const dePericia = lerItemDePericia(nome)
  if (dePericia?.pericia) return iconeDoEquipamentoPorNome(dePericia.noCatalogo)
  const lido = lerComponente(nome)
  // Catalisador: o desenho é do elemento, o mesmo para os quatro efeitos.
  if (lido?.tipo === 'catalisador' && lido.elemento) {
    const chave = `catalisador de ${lido.elemento.toLowerCase()}`
    if (eItem(chave)) return chave
  }
  return MESMO_DESENHO.find((base) => limpo.startsWith(`${base} `)) ?? null
}

/** Ícone da arma pelo nome ("Pistola (2)" vale como Pistola); null se não for reconhecido. */
export function iconeDaArmaPorNome(nome: string): IconeDeItem | null {
  const limpo = semAcento(nome)
  if (eArma(limpo)) return limpo
  return POR_FAMILIA.find(([padrao]) => padrao.test(limpo))?.[1] ?? null
}

/** O mesmo ícone da barra de carga, para mostrar junto do item. */
export function Icone({ icone }: { icone: IconeDeItem }) {
  if (eGeral(icone)) return GERAIS[icone]
  return (
    // O vazio tem o tamanho do desenho: a linha não pula quando ele chega.
    <Suspense fallback={<span className="block h-6 w-6" />}>
      <DesenhoDoItem nome={icone} />
    </Suspense>
  )
}

export default function EspacosDeCarga({ ocupantes, usados, limite }: { ocupantes: Ocupante[]; usados: number; limite: number }) {
  // Acima do limite os blocos continuam, em outra cor (âmbar até o dobro, vermelho depois).
  const total = Math.max(limite, Math.ceil(usados))
  // Itens com meio espaço vão por último: assim o meio ícone do fim é o deles.
  const emOrdem = [...ocupantes].sort((a, b) => Number(a.espacos % 1 !== 0) - Number(b.espacos % 1 !== 0))
  // Trecho da carga que cada item ocupa: um bloco pode ser dividido entre dois.
  let fim = 0
  const trechos = emOrdem.map((o) => ({ ...o, de: fim, ate: (fim += o.espacos) }))

  return (
    // O número já vai escrito ao lado: para leitor de tela o desenho é enfeite.
    <div className="grid grid-cols-10 gap-1" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => {
        const donos = trechos.filter((t) => t.ate > i && t.de < i + 1)
        const cor = i < limite ? 'text-primary' : i < limite * 2 ? 'text-amber-500' : 'text-red-500'
        return (
          <div key={i} className="flex h-7 items-center justify-center">
            {donos.length > 0 ? (
              <span className={`relative h-6 w-6 ${cor}`}>
                {donos.map((t) => (
                  // Cada dono mostra só a fatia do ícone que corresponde ao espaço dele.
                  <span
                    key={t.de}
                    title={`${t.nome} (${t.espacos} esp.)`}
                    className="absolute inset-0"
                    style={{ clipPath: `inset(0 ${(1 - Math.min(1, t.ate - i)) * 100}% 0 ${Math.max(0, t.de - i) * 100}%)` }}
                  >
                    <Icone icone={t.icone} />
                  </span>
                ))}
              </span>
            ) : (
              <span title="Espaço livre" className="h-full w-full rounded border border-slate-500" />
            )}
          </div>
        )
      })}
    </div>
  )
}
