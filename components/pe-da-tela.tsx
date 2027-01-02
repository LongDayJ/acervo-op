'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'

const ID = 'pe-da-tela'

/** De cima para baixo: rolagem, avisos (esquerda) e dados (direita). Sem espaço, os avisos sobem uma linha. */
const LUGAR = {
  rolagem: 'order-1 flex basis-full justify-center',
  aviso: 'order-2 min-w-0',
  dados: 'order-3 ml-auto',
} as const

/** Pilha única do que flutua no pé da tela: um aviso nunca cobre o outro. Fica uma vez só, no layout. */
export function PeDaTela() {
  return (
    <div
      id={ID}
      className="pointer-events-none fixed inset-x-4 bottom-[calc(1rem+var(--pe)+var(--barra-fixa,0px))] z-50 flex flex-wrap items-end gap-2 *:pointer-events-auto print:hidden"
    />
  )
}

const semMudanca = () => () => {}

/** Leva o conteúdo para a pilha do pé da tela. */
export function NoPeDaTela({ lugar, children }: { lugar: keyof typeof LUGAR; children: React.ReactNode }) {
  const pilha = useSyncExternalStore(semMudanca, () => document.getElementById(ID), () => null)
  return pilha && createPortal(<div className={`${LUGAR[lugar]} empty:hidden`}>{children}</div>, pilha)
}

/** Para uma barra presa ao pé da página: sobe a pilha pela altura dela enquanto existir. */
export function useBarraFixa<T extends HTMLElement>(ativa: boolean) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const barra = ref.current
    if (!ativa || !barra) return
    const raiz = document.documentElement
    const medir = new ResizeObserver(() => raiz.style.setProperty('--barra-fixa', `${barra.offsetHeight}px`))
    medir.observe(barra)
    return () => {
      medir.disconnect()
      raiz.style.removeProperty('--barra-fixa')
    }
  }, [ativa])
  return ref
}
