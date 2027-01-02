'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Lightbulb } from 'lucide-react'

const semMudanca = () => () => {}

interface Props {
  className: string
  onFalha: (mensagem: string) => void
  /** Texto ao lado do ícone. */
  rotulo?: React.ReactNode
}

/** Impede a tela de apagar enquanto estiver ligado. Começa desligado e só aparece onde o navegador permite (HTTPS). */
export function BotaoTelaAcesa({ className, onFalha, rotulo }: Props) {
  const permitido = useSyncExternalStore(semMudanca, () => 'wakeLock' in navigator, () => false)
  const [ligado, setLigado] = useState(false)
  const falhou = useRef(onFalha)
  falhou.current = onFalha

  useEffect(() => {
    if (!ligado) return
    let trava: WakeLockSentinel | null = null
    let acabou = false
    async function pedir() {
      // O sistema solta a trava quando a aba some: na volta, pede de novo.
      if (document.visibilityState !== 'visible' || (trava && !trava.released)) return
      try {
        const nova = await navigator.wakeLock.request('screen')
        if (acabou) void nova.release()
        else trava = nova
      } catch {
        if (acabou) return
        setLigado(false)
        falhou.current('O aparelho não deixou manter a tela acesa. Veja se a economia de bateria está ligada.')
      }
    }
    void pedir()
    document.addEventListener('visibilitychange', pedir)
    return () => {
      acabou = true
      document.removeEventListener('visibilitychange', pedir)
      void trava?.release()
    }
  }, [ligado])

  if (!permitido) return null
  return (
    <button
      type="button"
      onClick={() => setLigado((v) => !v)}
      aria-pressed={ligado}
      aria-label="Manter a tela acesa"
      title={ligado ? 'A tela não apaga. Toque para desligar.' : 'Manter a tela acesa'}
      className={`${className} ${ligado ? 'text-primary!' : ''}`}
    >
      <Lightbulb aria-hidden="true" className="h-5 w-5 shrink-0" fill={ligado ? 'currentColor' : 'none'} />
      {rotulo}
    </button>
  )
}
