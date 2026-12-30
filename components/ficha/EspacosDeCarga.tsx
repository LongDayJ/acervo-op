/** Um lugar por espaço: o ícone do item que o ocupa ou, se livre, só o contorno. */

import type { ReactNode } from 'react'
import { Bomb, Package, Pill, Shield, Skull, Smartphone, Sparkles, Wrench } from 'lucide-react'
import {
  GiAk47,
  GiBarbedSpear,
  GiBattleAxe,
  GiBayonet,
  GiBlunderbuss,
  GiBowieKnife,
  GiChainsaw,
  GiClawHammer,
  GiCrossbow,
  GiDesertEagle,
  GiFlamethrower,
  GiFlatHammer,
  GiHeavyArrow,
  GiHighShot,
  GiKatana,
  GiLeeEnfield,
  GiMachete,
  GiMachineGun,
  GiMeatHook,
  GiMissileLauncher,
  GiNails,
  GiNinjaStar,
  GiNunchaku,
  GiPiercingSword,
  GiPistolGun,
  GiPocketBow,
  GiPointySword,
  GiRevolver,
  GiSawedOffShotgun,
  GiScythe,
  GiSharpAxe,
  GiSlingshot,
  GiSpikedMace,
  GiStiletto,
  GiTelescopicBaton,
  GiTrenchKnife,
  GiTwoHandedSword,
  GiUzi,
  GiWaltherPpk,
  GiWarPick,
  GiWavyChains,
  GiWinchesterRifle,
  GiWizardStaff,
  GiWoodAxe,
  GiWoodClub,
  GiLeatherVest,
  GiBreastplate,
  GiRiotShield,
  GiBullets,
  GiHeavyBullets,
  GiShotgunRounds,
  GiQuiver,
  GiJerrycan,
  GiIncomingRocket,
} from 'react-icons/gi'
import { DE_ITEM } from './icones-de-itens'
import { lerItemDePericia } from '@/lib/kit'
import { lerComponente } from '@/lib/componentes'

export type IconeDeItem = keyof typeof ICONES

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

/** Um desenho por arma do livro (Game Icons, CC BY 3.0), pela chave do nome sem acento. */
const DE_ARMA = {
  faca: <GiBowieKnife className="h-6 w-6" />,
  martelo: <GiClawHammer className="h-6 w-6" />,
  punhal: <GiStiletto className="h-6 w-6" />,
  bastao: <GiWoodClub className="h-6 w-6" />,
  machete: <GiMachete className="h-6 w-6" />,
  lanca: <GiBarbedSpear className="h-6 w-6" />,
  cajado: <GiWizardStaff className="h-6 w-6" />,
  arco: <GiHighShot className="h-6 w-6" />,
  besta: <GiCrossbow className="h-6 w-6" />,
  pistola: <GiPistolGun className="h-6 w-6" />,
  revolver: <GiRevolver className="h-6 w-6" />,
  'fuzil de caca': <GiWinchesterRifle className="h-6 w-6" />,
  machadinha: <GiWoodAxe className="h-6 w-6" />,
  nunchaku: <GiNunchaku className="h-6 w-6" />,
  corrente: <GiWavyChains className="h-6 w-6" />,
  espada: <GiPointySword className="h-6 w-6" />,
  florete: <GiPiercingSword className="h-6 w-6" />,
  machado: <GiBattleAxe className="h-6 w-6" />,
  maca: <GiSpikedMace className="h-6 w-6" />,
  acha: <GiSharpAxe className="h-6 w-6" />,
  gadanho: <GiScythe className="h-6 w-6" />,
  katana: <GiKatana className="h-6 w-6" />,
  marreta: <GiFlatHammer className="h-6 w-6" />,
  montante: <GiTwoHandedSword className="h-6 w-6" />,
  motosserra: <GiChainsaw className="h-6 w-6" />,
  'arco composto': <GiHeavyArrow className="h-6 w-6" />,
  balestra: <GiPocketBow className="h-6 w-6" />,
  submetralhadora: <GiUzi className="h-6 w-6" />,
  espingarda: <GiBlunderbuss className="h-6 w-6" />,
  'fuzil de assalto': <GiAk47 className="h-6 w-6" />,
  'fuzil de precisao': <GiLeeEnfield className="h-6 w-6" />,
  bazuca: <GiMissileLauncher className="h-6 w-6" />,
  'lanca-chamas': <GiFlamethrower className="h-6 w-6" />,
  metralhadora: <GiMachineGun className="h-6 w-6" />,
  'pregador pneumatico': <GiNails className="h-6 w-6" />,
  estilingue: <GiSlingshot className="h-6 w-6" />,
  'revolver compacto': <GiWaltherPpk className="h-6 w-6" />,
  baioneta: <GiBayonet className="h-6 w-6" />,
  'faca tatica': <GiTrenchKnife className="h-6 w-6" />,
  'gancho de carne': <GiMeatHook className="h-6 w-6" />,
  'bastao policial': <GiTelescopicBaton className="h-6 w-6" />,
  picareta: <GiWarPick className="h-6 w-6" />,
  shuriken: <GiNinjaStar className="h-6 w-6" />,
  'pistola pesada': <GiDesertEagle className="h-6 w-6" />,
  'espingarda de cano duplo': <GiSawedOffShotgun className="h-6 w-6" />,
}

/** Proteções e pacotes de munição do livro, também com desenho próprio. */
const DE_EQUIPAMENTO = {
  'protecao leve': <GiLeatherVest className="h-6 w-6" />,
  'protecao pesada': <GiBreastplate className="h-6 w-6" />,
  escudo: <GiRiotShield className="h-6 w-6" />,
  'balas curtas': <GiBullets className="h-6 w-6" />,
  'balas longas': <GiHeavyBullets className="h-6 w-6" />,
  cartuchos: <GiShotgunRounds className="h-6 w-6" />,
  flechas: <GiQuiver className="h-6 w-6" />,
  combustivel: <GiJerrycan className="h-6 w-6" />,
  foguete: <GiIncomingRocket className="h-6 w-6" />,
}

const ICONES = { ...GERAIS, ...DE_ARMA, ...DE_EQUIPAMENTO, ...DE_ITEM }

/** Nome renomeado pelo jogador: usa o da família. A primeira regra que casar vence. */
const POR_FAMILIA: readonly (readonly [RegExp, keyof typeof DE_ARMA])[] = [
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

const eArma = (nome: string): nome is keyof typeof DE_ARMA => Object.hasOwn(DE_ARMA, nome)
const eEquipamento = (nome: string): nome is keyof typeof DE_EQUIPAMENTO => Object.hasOwn(DE_EQUIPAMENTO, nome)
const eItem = (nome: string): nome is keyof typeof DE_ITEM => Object.hasOwn(DE_ITEM, nome)

/** Amarras e scanner têm um desenho só, qualquer que seja o elemento. */
const MESMO_DESENHO = ['amarras de', 'scanner de manifestacao paranormal de', 'componentes ritualisticos de'] as const

const semAcento = (nome: string) =>
  nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ \(\d+\)$/, '').trim()

/** Ícone de qualquer item que não é arma, pelo nome; null se não for do livro. */
export function iconeDoEquipamentoPorNome(nome: string): IconeDeItem | null {
  const limpo = semAcento(nome).replace(/’/g, "'")
  if (eEquipamento(limpo)) return limpo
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
export const Icone = ({ icone }: { icone: IconeDeItem }) => ICONES[icone]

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
    <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${Math.min(20, Math.max(1, total))}, minmax(0, 1fr))` }} aria-hidden="true">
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
                    {ICONES[t.icone]}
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
