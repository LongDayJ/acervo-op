'use client'

/** Cena de tela cheia ao transcender: curta para um poder, longa quando a afinidade desperta. */

import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { ALTURA_DO_SIMBOLO, cenaDe, type Cena } from './motor-da-cena'
import css from './Manifestacao.module.css'

export interface CenaDoElemento {
  elemento: string
  /** Poder que acabou de entrar na ficha. */
  poder: string
  /** A afinidade com `elemento` despertou agora. */
  afinidade: boolean
}

const SEGUNDOS = { longa: 6.4, curta: 3.6 }

/** Em milissegundos. */
export const duracaoDaCena = (afinidade: boolean): number => (afinidade ? SEGUNDOS.longa : SEGUNDOS.curta) * 1000

/** Quadro mostrado a quem pediu menos movimento: o símbolo inteiro, sem nada piscando. */
const QUADRO_PARADO = 0.76

/** Elementos com símbolo próprio em /public/elementos. */
const COM_SIMBOLO = ['Sangue', 'Morte', 'Conhecimento', 'Energia', 'Medo']

const simboloDe = (elemento: string) => (COM_SIMBOLO.includes(elemento) ? `/elementos/${elemento.toLowerCase()}-384.webp` : '/elementos/circulo.png')

/** Chamar assim que o elemento for conhecido, para a cena não fazer esperar. */
export function prepararCena(elemento: string, afinidade: boolean) {
  void cenaDe(elemento, simboloDe(elemento), afinidade)
}

/** Resolução usada, da melhor para a pior. Começa na que a placa aguenta e desce se o aparelho não acompanhar. */
const QUALIDADES = [1, 0.7, 0.5, 0.35, 0.25]
const QUADROS_POR_MEDIDA = 10
const MS_POR_QUADRO_ACEITO = 24
/** Mais apertado que o aceito: o resto do quadro é da página. */
const MS_POR_QUADRO_PREVISTO = 20

/** Chamar com a cena já na resolução inteira. */
function nivelInicial({ canvas, msPorPixel }: Cena): number {
  const inteira = msPorPixel * canvas.width * canvas.height
  const nivel = QUALIDADES.findIndex((q) => inteira * q * q <= MS_POR_QUADRO_PREVISTO)
  return nivel < 0 ? QUALIDADES.length - 1 : nivel
}

/** Roda a cena até o fim. Devolve a função que para. */
function rodar(cena: Cena, segundos: number, curta: boolean, aoTerminar: () => void): () => void {
  let quadro = 0
  let nivel = nivelInicial(cena)
  let contados = 0
  let inicio = 0
  let medida = 0
  const passo = (agora: number) => {
    inicio ||= agora
    medida ||= agora
    if (++contados > QUADROS_POR_MEDIDA) {
      if ((agora - medida) / QUADROS_POR_MEDIDA > MS_POR_QUADRO_ACEITO && nivel < QUALIDADES.length - 1) cena.medir(QUALIDADES[++nivel], curta)
      contados = 1
      medida = agora
    }
    const t = (agora - inicio) / 1000
    if (t >= segundos) return aoTerminar()
    cena.desenhar(t / segundos, t)
    quadro = requestAnimationFrame(passo)
  }
  const aoRedimensionar = () => cena.medir(QUALIDADES[nivel], curta)
  addEventListener('resize', aoRedimensionar)
  if (nivel > 0) cena.medir(QUALIDADES[nivel], curta)
  cena.desenhar(0, 0)
  quadro = requestAnimationFrame(passo)
  return () => {
    cancelAnimationFrame(quadro)
    removeEventListener('resize', aoRedimensionar)
  }
}

export default function Manifestacao({ elemento, poder, afinidade, onFim }: CenaDoElemento & { onFim: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const palco = useRef<HTMLDivElement>(null)
  const titulo = useId()
  const [estado, setEstado] = useState<'preparando' | 'rodando' | 'parada' | 'semWebgl'>('preparando')
  const segundos = afinidade ? SEGUNDOS.longa : SEGUNDOS.curta
  const simbolo = simboloDe(elemento)

  useEffect(() => {
    const dialogo = ref.current
    if (!dialogo || !palco.current) return
    // Onde o navegador conhece, barra também o gesto de voltar do celular.
    dialogo.setAttribute('closedby', 'none')
    if (!dialogo.open) dialogo.showModal()

    const lugar = palco.current
    const fechar = () => dialogo.close()
    let saiu = false
    let parar = () => {}
    let cena: Cena | null = null
    // Parada não tem o que esperar: fica só o tempo de ler.
    const esperarParada = () => {
      const fim = setTimeout(fechar, SEGUNDOS.curta * 1000)
      parar = () => clearTimeout(fim)
    }

    cenaDe(elemento, simbolo, afinidade).then((pronta) => {
      if (saiu) return
      cena = pronta
      if (!cena) {
        setEstado('semWebgl')
        return esperarParada()
      }
      cena.canvas.className = css.canvas
      lugar.append(cena.canvas)
      cena.medir(1, !afinidade)
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        cena.desenhar(QUADRO_PARADO, QUADRO_PARADO * segundos)
        setEstado('parada')
        return esperarParada()
      }
      parar = rodar(cena, segundos, !afinidade, fechar)
      setEstado('rodando')
    })

    return () => {
      saiu = true
      parar()
      cena?.canvas.remove()
    }
  }, [elemento, simbolo, afinidade, segundos])

  const mascara = `url(${simbolo}) center / contain no-repeat`
  const { base, altura } = afinidade ? { base: '72vw', altura: '42vh' } : { base: '88vw', altura: '50vh' }

  return (
    <dialog
      ref={ref}
      onClose={onFim}
      onCancel={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        // Só impedir o cancelamento não basta: no segundo Esc o navegador fecha mesmo assim.
        if (e.key === 'Escape') e.preventDefault()
      }}
      aria-labelledby={titulo}
      data-estado={estado}
      className={css.cena}
      style={{ '--t': `${segundos}s`, '--y': `${ALTURA_DO_SIMBOLO * 100}vh`, '--lado': `min(${base}, ${altura})` } as CSSProperties}
    >
      <div ref={palco} aria-hidden="true" />
      {estado === 'semWebgl' && <div aria-hidden="true" className={css.simbolo} style={{ mask: mascara, WebkitMask: mascara }} />}
      <div className={css.texto}>
        {afinidade ? (
          <>
            <p aria-hidden="true" className={`${css.sobre} text-sm font-semibold uppercase`}>
              Afinidade com
            </p>
            <h2 id={titulo} className={`${css.nome} font-titulo text-5xl font-bold uppercase sm:text-7xl`}>
              <span className="sr-only">Afinidade com </span>
              {elemento}
            </h2>
            <p className={`${css.poder} mt-3 text-base`}>{poder}</p>
          </>
        ) : (
          <h2 id={titulo} className={`${css.nome} font-titulo text-3xl font-bold uppercase sm:text-5xl`}>
            {poder}
          </h2>
        )}
      </div>
    </dialog>
  )
}
