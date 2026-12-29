/** Um lugar por espaço: o ícone do item que o ocupa ou, se livre, só o contorno. */

import type { ReactNode } from 'react'
import { Bomb, Package, Pill, Shield, Skull, Smartphone, Sparkles, Wrench } from 'lucide-react'

export type IconeDeItem = 'corpo-a-corpo' | 'arma-de-fogo' | 'arco' | 'municao' | 'protecao' | 'explosivo' | 'medicamento' | 'amaldicoado' | 'paranormal' | 'operacional' | 'acessorio' | 'geral'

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

const ICONES: Record<IconeDeItem, ReactNode> = {
  'corpo-a-corpo': desenho(
    <>
      <path d="M22 2c-6 1-10.5 4.5-13.5 10l3.5 3.5C17.500 12.500 21 8 22 2z" />
      <path d="m6.3 11.6 6.1 6.1-1.6 1.6-6.1-6.1z" />
      <path d="m5.8 15.6 2.6 2.6-3.6 3.6a1.83 1.83 0 0 1-2.6-2.6z" />
    </>,
  ),
  'arma-de-fogo': desenho(<path d="M2 6h19v2h1v4h-8v1a3 3 0 0 1-3 3h-1l-1.5 5H3.500L5 12H2V6zm8.500 6-.5 2h1a1 1 0 0 0 1-1v-1z" />),
  arco: desenho(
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
}

export default function EspacosDeCarga({ ocupantes, usados, limite }: { ocupantes: Ocupante[]; usados: number; limite: number }) {
  // Acima do limite os blocos continuam, em outra cor (âmbar até o dobro, vermelho depois).
  const total = Math.max(limite, Math.ceil(usados))
  // Em que ponto da carga cada item termina, para saber de quem é cada bloco.
  const fins = ocupantes.reduce<number[]>((lista, o) => [...lista, (lista.at(-1) ?? 0) + o.espacos], [])

  return (
    // O número já vai escrito ao lado: para leitor de tela o desenho é enfeite.
    <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${Math.min(20, Math.max(1, total))}, minmax(0, 1fr))` }} aria-hidden="true">
      {Array.from({ length: total }, (_, i) => {
        const cheio = Math.max(0, Math.min(1, usados - i))
        const dono = ocupantes[fins.findIndex((fim) => fim > i)]
        const cor = i < limite ? 'text-primary' : i < limite * 2 ? 'text-amber-500' : 'text-red-500'
        return (
          <div key={i} title={dono?.nome ?? 'Espaço livre'} className="flex h-7 items-center justify-center">
            {dono ? (
              // Meio espaço mostra meio ícone.
              <span className={cor} style={cheio < 1 ? { clipPath: `inset(0 ${(1 - cheio) * 100}% 0 0)` } : undefined}>
                {ICONES[dono.icone]}
              </span>
            ) : (
              <span className="h-full w-full rounded border border-slate-500" />
            )}
          </div>
        )
      })}
    </div>
  )
}
