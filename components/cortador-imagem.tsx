'use client'

import { FlipHorizontal2, FlipVertical2, type LucideIcon, Minus, Plus, RotateCcw, RotateCw, Undo2, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

/** Lado, em pixels, da imagem gerada. */
const LADO = 512
/** Lado do palco: o quadrado que fica mais uma margem mostrando o que será cortado. */
const PALCO = 704
const MARGEM = (PALCO - LADO) / 2
const ZOOM_MAXIMO = 5

export interface Ajuste {
  zoom: number
  /** Deslocamento do centro, em pixels do canvas. */
  x: number
  y: number
  /** Graus: 0, 90, 180 ou 270. */
  giro: number
  espelhoH: boolean
  espelhoV: boolean
}

const INICIAL: Ajuste = { zoom: 1, x: 0, y: 0, giro: 0, espelhoH: false, espelhoV: false }

const limitar = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v))

/** Mantém o zoom dentro da faixa e a imagem cobrindo o quadrado inteiro. */
function conter(a: Ajuste, img: HTMLImageElement): Ajuste {
  const zoom = limitar(a.zoom, 1, ZOOM_MAXIMO)
  const escala = (LADO / Math.min(img.naturalWidth, img.naturalHeight)) * zoom
  const deitada = a.giro % 180 !== 0
  const folgaX = ((deitada ? img.naturalHeight : img.naturalWidth) * escala - LADO) / 2
  const folgaY = ((deitada ? img.naturalWidth : img.naturalHeight) * escala - LADO) / 2
  return { ...a, zoom, x: limitar(a.x, -folgaX, folgaX), y: limitar(a.y, -folgaY, folgaY) }
}

/** Desenha a imagem ajustada com o centro do enquadramento em `centro`. */
function desenhar(ctx: CanvasRenderingContext2D, img: HTMLImageElement, a: Ajuste, centro: number) {
  const escala = (LADO / Math.min(img.naturalWidth, img.naturalHeight)) * a.zoom
  ctx.save()
  ctx.imageSmoothingQuality = 'high'
  ctx.translate(centro + a.x, centro + a.y)
  // O espelho vem antes do giro na pilha: vale sobre o que a pessoa está vendo.
  ctx.scale(a.espelhoH ? -1 : 1, a.espelhoV ? -1 : 1)
  ctx.rotate((a.giro * Math.PI) / 180)
  ctx.scale(escala, escala)
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2)
  ctx.restore()
}

/** Escurece o que será cortado e marca o quadrado que fica; a grade de terços só aparece ao arrastar. */
function desenharMoldura(ctx: CanvasRenderingContext2D, grade: boolean) {
  const raio = 28
  ctx.save()
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
  ctx.beginPath()
  ctx.rect(0, 0, PALCO, PALCO)
  ctx.roundRect(MARGEM, MARGEM, LADO, LADO, raio)
  ctx.fill('evenodd')

  if (grade) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)'
    ctx.lineWidth = 1
    ctx.beginPath()
    for (const t of [1 / 3, 2 / 3]) {
      const p = MARGEM + LADO * t
      ctx.moveTo(p, MARGEM)
      ctx.lineTo(p, MARGEM + LADO)
      ctx.moveTo(MARGEM, p)
      ctx.lineTo(MARGEM + LADO, p)
    }
    ctx.stroke()
  }

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(MARGEM, MARGEM, LADO, LADO, raio)
  ctx.stroke()
  ctx.restore()
}

interface Props {
  arquivo: File
  /** Enquadramento anterior, para continuar de onde parou. */
  ajusteInicial?: Ajuste
  onCancelar: () => void
  onConcluir: (cortada: File, ajuste: Ajuste) => void
}

/** Janela para enquadrar uma imagem em um quadrado antes do envio: arrastar, zoom, giro e espelho. */
export function CortadorImagem({ arquivo, ajusteInicial, onCancelar, onConcluir }: Props) {
  const janela = useRef<HTMLDialogElement>(null)
  const tela = useRef<HTMLCanvasElement>(null)
  /** Dedos (ou o mouse) pressionados sobre a imagem. */
  const ponteiros = useRef(new Map<number, { x: number; y: number }>())
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [ajuste, setAjuste] = useState<Ajuste>(INICIAL)
  const [erro, setErro] = useState<string | null>(null)
  const [arrastando, setArrastando] = useState(false)
  /** Endereço local da foto, usado também no fundo desfocado. */
  const [fonte, setFonte] = useState<string | null>(null)

  useEffect(() => {
    janela.current?.showModal()
  }, [])

  useEffect(() => {
    const url = URL.createObjectURL(arquivo)
    const nova = new Image()
    nova.onload = () => {
      setAjuste(ajusteInicial ?? INICIAL)
      setImg(nova)
    }
    nova.onerror = () => setErro('Não foi possível abrir a imagem.')
    nova.src = url
    setFonte(url)
    return () => {
      nova.onload = null
      nova.onerror = null
      URL.revokeObjectURL(url)
    }
  }, [arquivo, ajusteInicial])

  useEffect(() => {
    const ctx = tela.current?.getContext('2d')
    if (!ctx || !img) return
    ctx.clearRect(0, 0, PALCO, PALCO)
    desenhar(ctx, img, ajuste, PALCO / 2)
    desenharMoldura(ctx, arrastando)
  }, [img, ajuste, arrastando])

  const mudar = useCallback(
    (f: (a: Ajuste) => Ajuste) => {
      if (img) setAjuste((a) => conter(f(a), img))
    },
    [img],
  )
  const aproximar = useCallback(
    // O deslocamento acompanha o zoom para o centro do quadro continuar no mesmo ponto.
    (fator: number) =>
      mudar((a) => {
        const zoom = limitar(a.zoom * fator, 1, ZOOM_MAXIMO)
        const r = zoom / a.zoom
        return { ...a, zoom, x: a.x * r, y: a.y * r }
      }),
    [mudar],
  )

  // A roda do mouse precisa de ouvinte não passivo para não rolar a página junto.
  useEffect(() => {
    const el = tela.current
    if (!el) return
    const roda = (e: WheelEvent) => {
      e.preventDefault()
      aproximar(e.deltaY < 0 ? 1.08 : 1 / 1.08)
    }
    el.addEventListener('wheel', roda, { passive: false })
    return () => el.removeEventListener('wheel', roda)
  }, [aproximar])

  function mover(e: React.PointerEvent<HTMLCanvasElement>) {
    const antes = ponteiros.current.get(e.pointerId)
    if (!antes) return
    const agora = { x: e.clientX, y: e.clientY }
    const outro = [...ponteiros.current].find(([id]) => id !== e.pointerId)?.[1]
    ponteiros.current.set(e.pointerId, agora)
    if (outro) {
      // Pinça: a razão entre as distâncias dos dois dedos é o fator de zoom.
      const distancia = Math.hypot(antes.x - outro.x, antes.y - outro.y)
      if (distancia > 0) aproximar(Math.hypot(agora.x - outro.x, agora.y - outro.y) / distancia)
      return
    }
    const porPixel = PALCO / e.currentTarget.getBoundingClientRect().width
    mudar((a) => ({ ...a, x: a.x + (agora.x - antes.x) * porPixel, y: a.y + (agora.y - antes.y) * porPixel }))
  }

  function soltar(e: React.PointerEvent) {
    ponteiros.current.delete(e.pointerId)
    if (ponteiros.current.size === 0) setArrastando(false)
  }

  function teclado(e: React.KeyboardEvent) {
    const passo = 16
    const setas: Record<string, [number, number]> = { ArrowLeft: [-passo, 0], ArrowRight: [passo, 0], ArrowUp: [0, -passo], ArrowDown: [0, passo] }
    const seta = setas[e.key]
    if (seta) mudar((a) => ({ ...a, x: a.x + seta[0], y: a.y + seta[1] }))
    else if (e.key === '+' || e.key === '=') aproximar(1.1)
    else if (e.key === '-') aproximar(1 / 1.1)
    else return
    e.preventDefault()
  }

  function girar(sentido: 1 | -1) {
    mudar((a) => {
      // Com um único espelho ligado o giro da tela inverte de sentido.
      const real = a.espelhoH !== a.espelhoV ? -sentido : sentido
      return { ...a, giro: (a.giro + real * 90 + 360) % 360, x: -sentido * a.y, y: sentido * a.x }
    })
  }

  function concluir() {
    if (!img) return
    // A saída é desenhada à parte: o palco tem margem e moldura.
    const saida = document.createElement('canvas')
    saida.width = LADO
    saida.height = LADO
    const ctx = saida.getContext('2d')
    if (!ctx) return setErro('Não foi possível gerar a imagem.')
    desenhar(ctx, img, ajuste, LADO / 2)
    saida.toBlob(
      (blob) => {
        if (!blob) return setErro('Não foi possível gerar a imagem.')
        // Navegador sem WebP no canvas devolve PNG; a API aceita os dois.
        const extensao = blob.type === 'image/webp' ? 'webp' : 'png'
        onConcluir(new File([blob], `avatar.${extensao}`, { type: blob.type }), ajuste)
      },
      'image/webp',
      0.9,
    )
  }

  const botoes: { nome: string; Icone: LucideIcon; acao: () => void }[] = [
    { nome: 'Girar para a esquerda', Icone: RotateCcw, acao: () => girar(-1) },
    { nome: 'Girar para a direita', Icone: RotateCw, acao: () => girar(1) },
    { nome: 'Inverter na horizontal', Icone: FlipHorizontal2, acao: () => mudar((a) => ({ ...a, espelhoH: !a.espelhoH, x: -a.x })) },
    { nome: 'Inverter na vertical', Icone: FlipVertical2, acao: () => mudar((a) => ({ ...a, espelhoV: !a.espelhoV, y: -a.y })) },
  ]

  const preenchido = ((ajuste.zoom - 1) / (ZOOM_MAXIMO - 1)) * 100
  const botaoRedondo = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-30'

  return (
    <dialog
      ref={janela}
      aria-label="Ajustar imagem"
      onCancel={(e) => {
        e.preventDefault()
        onCancelar()
      }}
      className="m-auto max-h-[calc(100dvh-1rem)] w-[min(30rem,calc(100vw-1rem))] overflow-y-auto rounded-2xl border border-white/10 bg-card p-0 text-foreground shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm"
    >
      <header className="flex items-center justify-between gap-3 py-2 pl-5 pr-2">
        <h2 className="text-base font-semibold">Ajustar imagem</h2>
        <button type="button" onClick={onCancelar} aria-label="Fechar" className={botaoRedondo}>
          <X aria-hidden="true" className="h-5 w-5" />
        </button>
      </header>

      <div className="relative mx-auto aspect-square w-full max-w-[58dvh] overflow-hidden bg-neutral-950">
        {fonte && (
          // eslint-disable-next-line @next/next/no-img-element -- prévia local (blob), sem otimizador
          <img src={fonte} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-60 blur-2xl" />
        )}
        <canvas
          ref={tela}
          width={PALCO}
          height={PALCO}
          tabIndex={0}
          aria-label="Enquadramento: o quadrado é o que vai ficar. Arraste ou use as setas para mover; + e - mudam o zoom."
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            ponteiros.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
            setArrastando(true)
          }}
          onPointerMove={mover}
          onPointerUp={soltar}
          onPointerCancel={soltar}
          onKeyDown={teclado}
          className="relative block h-full w-full cursor-grab touch-none select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring active:cursor-grabbing"
        />
      </div>

      <div className="space-y-1 px-4 pt-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => aproximar(1 / 1.15)} disabled={!img || ajuste.zoom <= 1} aria-label="Diminuir o zoom" className={botaoRedondo}>
            <Minus aria-hidden="true" className="h-4 w-4" />
          </button>
          <input
            type="range"
            min={1}
            max={ZOOM_MAXIMO}
            step={0.01}
            value={ajuste.zoom}
            aria-label="Zoom"
            onChange={(e) => aproximar(Number(e.target.value) / ajuste.zoom)}
            style={{ backgroundImage: `linear-gradient(to right, currentColor ${preenchido}%, rgb(127 127 127 / 0.35) ${preenchido}%)`, backgroundSize: '100% 4px', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' }}
            className="h-10 min-w-0 flex-1 cursor-pointer appearance-none rounded-full bg-transparent text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:shadow-md [&::-moz-range-track]:bg-transparent [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-md"
          />
          <button type="button" onClick={() => aproximar(1.15)} disabled={!img || ajuste.zoom >= ZOOM_MAXIMO} aria-label="Aumentar o zoom" className={botaoRedondo}>
            <Plus aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <div className="mx-auto flex w-fit items-center gap-1 rounded-full bg-white/5 p-1">
          {botoes.map(({ nome, Icone, acao }) => (
            <button key={nome} type="button" onClick={acao} disabled={!img} title={nome} aria-label={nome} className={botaoRedondo}>
              <Icone aria-hidden="true" className="h-5 w-5" />
            </button>
          ))}
          <span aria-hidden="true" className="mx-1 h-5 w-px bg-border" />
          <button type="button" onClick={() => setAjuste(INICIAL)} disabled={!img} title="Redefinir" aria-label="Redefinir" className={botaoRedondo}>
            <Undo2 aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        {erro && (
          <p role="alert" className="text-center text-sm text-destructive">
            {erro}
          </p>
        )}
      </div>

      <footer className="flex justify-end gap-2 p-4">
        <button type="button" onClick={onCancelar} className="h-10 rounded-full px-4 text-sm font-medium text-muted-foreground hover:bg-white/10 hover:text-foreground">
          Cancelar
        </button>
        <button type="button" onClick={concluir} disabled={!img} className="h-10 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-35">
          Usar imagem
        </button>
      </footer>
    </dialog>
  )
}
