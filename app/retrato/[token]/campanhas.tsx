/* eslint-disable @next/next/no-img-element -- arte e foto em tamanho fixo, sem otimização do Next */
/**
 * Retratos para o OBS, montados como os do fichasop.com (posições, fontes e animações).
 * A arte fica em `public/retrato/`, que não é versionada: é de terceiros, para uso pessoal.
 *
 * Cada visual é desenhado numa tela do dobro do tamanho final e reduzido pela metade.
 */

import type { CSSProperties, ReactNode } from 'react'
import type { Recurso, Retrato } from '@/lib/retrato'
import { TEMAS_DE_RETRATO, type TemaDeRetrato } from '@/lib/retrato-temas'

const ARTE = '/retrato'
const GARAMOND = 'RetratoGaramond, Georgia, serif'

const CSS = `
  @font-face { font-family: RetratoGaramond; font-weight: 400; src: url(${ARTE}/garamond-400.woff2); }
  @font-face { font-family: RetratoGaramond; font-weight: 500 700; src: url(${ARTE}/garamond-500.woff2); }
  @font-face { font-family: RetratoGhost; src: url(${ARTE}/iknowaghost.ttf); }
  @font-face { font-family: RetratoNatal; src: url(${ARTE}/natal.woff2); }
  @font-face { font-family: RetratoOsdol; src: url(${ARTE}/osdol.woff2); }
  @font-face { font-family: RetratoVigilia; src: url(${ARTE}/vigilia.ttf); }
  .respira { transform-origin: 50% 100%; animation: respira 4.5s infinite; }
  @keyframes respira {
    0%, 100% { transform: scale(1) rotate(0deg); animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1); }
    40% { transform: scale(1.006, 1.03) rotate(-0.45deg); animation-timing-function: ease-in-out; }
    48% { transform: scale(1.006, 1.027) rotate(-0.42deg); animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1); }
    90% { transform: scale(1) rotate(0deg); }
  }
  .fumaca {
    background-image: url(${ARTE}/fumaca-osnf-0.webp), url(${ARTE}/fumaca-osnf-1.webp);
    background-repeat: no-repeat;
    animation: fumaca 2.5s steps(91) infinite;
  }
  @keyframes fumaca { from { background-position: 0 0, 11776px 0; } to { background-position: -23296px 0, -11520px 0; } }
  .entra { animation: entra 0.6s ease-out; }
  @keyframes entra { from { opacity: 0; transform: translateX(48px); } }
`

type Area = [x: number, y: number, largura: number, altura: number]

const area = ([left, top, width, height]: Area): CSSProperties => ({ position: 'absolute', left, top, width, height })

function Arte({ nome, em, style }: { nome: string; em: Area; style?: CSSProperties }) {
  return <img src={`${ARTE}/${nome}.webp`} alt="" style={{ ...area(em), maxWidth: 'none', ...style }} />
}

/** Contorno escuro seguido do brilho colorido do tema. */
const brilho = (cor: string, forte = cor) => `0 0 3px rgb(0 0 0 / 0.95), 0 0 3px rgb(0 0 0 / 0.95), 0 0 12px ${forte}, 0 0 30px ${cor}`

/** Nomes compridos encolhem para caber na mesma área. */
const ajustar = (texto: string, tamanho: number, cabem: number) => Math.round(tamanho * Math.min(1, cabem / Math.max(1, texto.length)))

interface Cena {
  retrato: Retrato
  nome: string
  /** Foto do personagem já posicionada; `mascara` e `filtro` dão o recorte de cada tema. */
  foto: (em: Area, opcoes?: { mascara?: CSSProperties; filtro?: string; sobre?: ReactNode }) => ReactNode
}

const mascaraDeImagem = (nome: string): CSSProperties => ({ maskImage: `url(${ARTE}/${nome}.webp)`, maskSize: '100% 100%' })

const mascaraSimples = (imagem: string): CSSProperties => ({ maskImage: imagem })

/** Desfaz as bordas: embaixo, dos lados e em cima. */
const bordasSuaves = (base: number): CSSProperties => ({
  maskImage: `linear-gradient(#000 ${base}%, transparent), linear-gradient(to right, transparent, #000 14%, #000 86%, transparent), linear-gradient(transparent, #000 14%)`,
  maskComposite: 'intersect',
})

/** Número solto, sem rótulo visível, como no original. */
function Numero({ valor, rotulo, tamanho, sombra, peso = 400 }: { valor: string; rotulo: string; tamanho: number; sombra: string; peso?: number }) {
  return (
    <span aria-label={`${rotulo} ${valor}`} className="whitespace-nowrap tabular-nums" style={{ fontSize: tamanho, lineHeight: 1, textShadow: sombra, fontWeight: peso }}>
      {valor}
    </span>
  )
}

const de = (r: Recurso) => `${r.atual}/${r.max}`

/** O zero da fonte da Vigília sai riscado; a letra O fica legível. */
const semZero = (r: Recurso) => de(r).replaceAll('0', 'O')

/** Canto do Esforço (ou Determinação): só o valor atual. */
function Esforco({ retrato, em, tamanho, sombra, peso }: { retrato: Retrato; em: Area; tamanho: number; sombra: string; peso?: number }) {
  return (
    <div style={{ ...area(em), zIndex: 6 }} className="flex items-center justify-center text-white">
      <Numero valor={String(retrato.pe.atual)} rotulo={retrato.pe.rotulo} tamanho={tamanho} sombra={sombra} peso={peso} />
    </div>
  )
}

/**
 * Coluna de texto dos temas em que o combate troca o nome pelos números.
 * Fora de combate só o nome; em combate só os números; sem campanha, os dois.
 */
function Coluna({ retrato, x, y, largura, fonte, sombra, tamanho, children }: { retrato: Retrato; x: number; y: number; largura: number; fonte: string; sombra: string; tamanho: number; children: ReactNode }) {
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: largura, zIndex: 5, fontFamily: fonte }} className="text-white">
      {retrato.emCombate !== true && <div className="entra">{children}</div>}
      {retrato.emCombate !== false && (
        <div className="entra flex flex-col">
          <Numero valor={de(retrato.pv)} rotulo="PV" tamanho={tamanho} sombra={brilho('rgb(220 20 40 / 0.7)', 'rgb(255 37 71 / 0.95)')} />
          {retrato.san && <Numero valor={de(retrato.san)} rotulo="SAN" tamanho={tamanho} sombra={brilho('rgb(40 90 230 / 0.7)', 'rgb(60 120 255 / 0.95)')} />}
        </div>
      )}
    </div>
  )
}

/** Barra do "Segredo na Floresta": `inicio` é onde o círculo da foto deixa de cobrir. */
function Barra({ rotulo, valor, topo, inicio, fundo, textura }: { rotulo: string; valor: Recurso; topo: number; inicio: number; fundo: string; textura: string }) {
  const largura = 1960 - inicio
  const pct = valor.max > 0 ? Math.max(0, Math.min(1, valor.atual / valor.max)) : 0
  return (
    <div style={area([500, topo, 1460, 150])} className="overflow-hidden" role="img" aria-label={`${rotulo} ${de(valor)}`}>
      <div style={{ ...area([inicio - 500, 0, largura, 150]), background: '#212529' }} />
      <div style={{ ...area([inicio - 500, 0, largura * pct, 150]), background: fundo }} className="transition-[width] duration-500" />
      <Arte nome={textura} em={[-146, -70, 1752, 291]} style={{ opacity: 0.75 }} />
      <p style={{ ...area([552, -30, 356, 210]), fontSize: 140, lineHeight: '210px' }} className="text-center tabular-nums text-white">
        {de(valor)}
      </p>
    </div>
  )
}

/** Primeiro nome grande e o resto embaixo. */
const partes = (nome: string) => {
  const [primeiro, ...resto] = nome.split(/\s+/)
  return { primeiro, resto: resto.join(' ') }
}

const VISUAIS: Record<TemaDeRetrato, (cena: Cena) => ReactNode> = {
  floresta: ({ retrato, nome, foto }) => (
    <>
      <div style={{ ...area([460, 535, 1540, retrato.san ? 380 : 230]), border: '40px solid #040404', borderImage: `url(${ARTE}/borda.webp) 40 / 40px round` }} />
      <Barra rotulo="PV" valor={retrato.pv} topo={575} inicio={843} fundo="#620000" textura="vida" />
      {retrato.san && <Barra rotulo="SAN" valor={retrato.san} topo={725} inicio={661} fundo="#000359" textura="sanidade" />}
      <h2
        style={{ ...area([960, 300, 1040, 180]), fontFamily: '"Times New Roman", serif', fontSize: ajustar(nome, 150, 14), lineHeight: '180px', textShadow: '0 0 20px #fff' }}
        className="truncate text-center font-medium text-white"
      >
        {nome}
      </h2>
      <Arte nome="fundo-osnf" em={[20, 20, 900, 900]} />
      {foto([54, 54, 835, 835], { mascara: { borderRadius: '50%', overflow: 'hidden' } })}
      <div className="fumaca" style={{ ...area([-36, 664, 256, 256]), transform: 'scale(1.5)', filter: 'drop-shadow(5px 5px 0 #000) drop-shadow(5px 5px 0 #000)' }} />
      <Esforco retrato={retrato} em={[-28, 702, 240, 180]} tamanho={80} sombra="1px 1px 10px #ffc107" />
    </>
  ),

  calamidade: ({ retrato, nome, foto }) => {
    const sombra = `0 0 3px #000, 0 0 3px #000, 0 2px 8px rgb(0 0 0 / 0.9), 0 0 24px rgb(0 0 0 / 0.65)`
    return (
      <>
        <Arte nome="fumaca-calamidade" em={[10, 7, 780, 765]} />
        {foto([122, 190, 504, 511], {
          mascara: { borderRadius: '50%', overflow: 'hidden' },
          sobre: <span className="absolute inset-0 rounded-full" style={{ background: 'radial-gradient(circle, transparent 58%, rgb(10 10 12 / 0.75))' }} />,
        })}
        <Coluna retrato={retrato} x={534} y={255} largura={660} fonte={GARAMOND} sombra={sombra} tamanho={130}>
          <p style={{ fontSize: ajustar(nome, 130, 16), lineHeight: 0.88, textShadow: sombra, color: '#e9edf0' }} className="break-words font-medium uppercase">
            {nome}
          </p>
        </Coluna>
        <Esforco retrato={retrato} em={[30, 576, 170, 150]} tamanho={140} sombra={brilho('rgb(40 200 120 / 0.45)', 'rgb(90 255 170 / 0.7)')} peso={500} />
      </>
    )
  },

  desconjuracao: ({ retrato, nome, foto }) => {
    const sombra = '0 0 2px rgb(0 0 0 / 0.7), 0 0 10px #999, 0 0 24px #999, 0 0 48px #999'
    const { primeiro, resto } = partes(nome)
    return (
      <>
        {foto([0, 100, 460, 600], {
          mascara: mascaraSimples('radial-gradient(50% 100% at 50% 100%, #000 86%, transparent)'),
          filtro: 'drop-shadow(0 0 1.5px rgb(153 153 153 / 0.55)) drop-shadow(0 0 6px rgb(153 153 153 / 0.2))',
        })}
        <Coluna retrato={retrato} x={390} y={345} largura={880} fonte="RetratoGhost, cursive" sombra={sombra} tamanho={140}>
          {[primeiro, resto].filter(Boolean).map((linha, i) => (
            <p key={i} style={{ fontSize: ajustar(linha, 150, 11), lineHeight: '142px', textShadow: sombra }} className="whitespace-nowrap">
              {linha}
            </p>
          ))}
        </Coluna>
      </>
    )
  },

  sinais: ({ retrato, nome, foto }) => {
    const sombra = '0 0 2px rgb(0 20 8 / 0.9), 0 0 8px rgb(40 255 120 / 0.9), 0 0 22px rgb(0 230 90 / 0.6)'
    return (
      <>
        <Arte nome="painel-osdol" em={[220, 50, 738, 369]} />
        {foto([148, 33, 333, 408], { mascara: mascaraSimples('radial-gradient(52% 56% at 50% 46%, #000 88%, transparent)') })}
        <Coluna retrato={retrato} x={420} y={180} largura={420} fonte={`RetratoOsdol, ${GARAMOND}`} sombra={sombra} tamanho={84}>
          <p style={{ fontSize: ajustar(nome, 66, 18), lineHeight: 1, textShadow: sombra, color: '#c9ffd9' }} className="mt-10 break-words text-center uppercase">
            {nome}
          </p>
        </Coluna>
      </>
    )
  },

  ilha: ({ retrato, nome, foto }) => {
    const sombra = '0 0 3px #000, 0 0 3px #000, 0 2px 8px rgb(0 0 0 / 0.9), 0 0 24px rgb(0 0 0 / 0.7)'
    const { primeiro, resto } = partes(nome)
    return (
      <>
        <Arte nome="fumaca-osni" em={[0, 10, 1240, 759]} />
        {foto([110, 115, 450, 525], {
          mascara: mascaraDeImagem('mascara-osni'),
          sobre: <span className="absolute inset-0" style={{ background: 'linear-gradient(to right, transparent 48%, rgb(14 14 16 / 0.8)), linear-gradient(to top, rgb(14 14 16 / 0.55), transparent 30%)' }} />,
        })}
        <Coluna retrato={retrato} x={541} y={238} largura={900} fonte={GARAMOND} sombra={sombra} tamanho={130}>
          <p style={{ fontSize: ajustar(primeiro, 150, 10), lineHeight: '135px', textShadow: sombra, color: '#f4f4f2' }} className="whitespace-nowrap uppercase">
            {primeiro}
          </p>
          {resto && (
            <p style={{ fontSize: ajustar(resto, 90, 18), lineHeight: '81px', textShadow: sombra, color: '#f4f4f2' }} className="whitespace-nowrap uppercase">
              {resto}
            </p>
          )}
        </Coluna>
        <Esforco retrato={retrato} em={[70, 535, 180, 150]} tamanho={150} sombra={brilho('rgb(160 220 255 / 0.35)', 'rgb(255 255 255 / 0.55)')} />
      </>
    )
  },

  natal: ({ retrato, nome, foto }) => {
    const sombra = '0 0 2px rgb(0 0 0 / 0.45), 0 0 12px rgb(255 37 71 / 0.9), 0 0 30px rgb(255 20 60 / 0.6)'
    const fonte = `RetratoNatal, ${GARAMOND}`
    return (
      <>
        <Arte nome="natal-v-suave" em={[88, 223, 750, 386]} />
        {foto([254, 20, 400, 590], { mascara: mascaraDeImagem('mascara-natal') })}
        <Arte nome="natal-v" em={[88, 223, 750, 386]} style={{ zIndex: 4 }} />
        <div style={{ ...area([730, 215, 540, 194]), zIndex: 5, fontFamily: fonte }} className="flex items-end text-white">
          <span className="absolute -inset-10 blur-[18px]" style={{ background: 'radial-gradient(at 42% 45%, rgb(255 30 70 / 0.45), rgb(255 30 70 / 0.15) 46%, transparent 68%)' }} />
          <p style={{ fontSize: ajustar(nome, 108, 16), lineHeight: 0.9, textShadow: sombra }} className="relative break-words uppercase">
            {nome}
          </p>
        </div>
        <div style={{ ...area([769, 405, 500, 112]), zIndex: 5, fontFamily: fonte }} className="flex gap-10 text-white">
          <Numero valor={de(retrato.pv)} rotulo="PV" tamanho={retrato.san ? 100 : 112} sombra={sombra} />
          {retrato.san && <Numero valor={de(retrato.san)} rotulo="SAN" tamanho={100} sombra={brilho('rgb(110 170 255 / 0.55)', 'rgb(190 225 255 / 0.7)')} />}
        </div>
        <Esforco retrato={retrato} em={[80, 465, 175, 140]} tamanho={140} sombra={brilho('rgb(110 170 255 / 0.55)', 'rgb(190 225 255 / 0.7)')} />
      </>
    )
  },

  quarentena: ({ retrato, nome, foto }) => {
    const sombra = '0 0 2px rgb(10 0 20 / 0.85), 0 0 10px rgb(120 60 200 / 0.7), 0 0 26px rgb(90 30 160 / 0.5)'
    return (
      <>
        <Arte nome="fumaca-roxa" em={[-10, 0, 500, 517]} style={{ filter: 'brightness(1.7) saturate(1.6)' }} />
        {foto([7, 30, 420, 420], { mascara: bordasSuaves(86) })}
        <Arte nome="rachaduras" em={[5, 150, 480, 283]} style={{ zIndex: 4, opacity: 0.6, filter: 'brightness(1.2) saturate(1.3)' }} />
        <Coluna retrato={retrato} x={440} y={150} largura={540} fonte={GARAMOND} sombra={sombra} tamanho={110}>
          <p style={{ fontSize: ajustar(nome, 96, 14), lineHeight: 0.95, textShadow: sombra }} className="break-words uppercase">
            {nome}
          </p>
        </Coluna>
        <Esforco retrato={retrato} em={[50, 400, 122, 100]} tamanho={100} sombra="0 0 3px rgb(0 0 0 / 0.9), 0 0 14px rgb(120 60 200 / 0.6)" />
      </>
    )
  },

  hexatombe: ({ retrato, nome, foto }) => {
    const sombra = '0 0 3px rgb(0 0 0 / 0.9), 0 0 8px rgb(230 10 30 / 0.95), 0 0 22px rgb(200 0 20 / 0.8)'
    const canto = retrato.san ?? retrato.pe
    return (
      <>
        {foto([85, 40, 460, 540], {
          mascara: mascaraSimples('radial-gradient(50% 50%, #000 92%, transparent)'),
          filtro: 'drop-shadow(0 0 1.5px #ff2832) drop-shadow(0 0 1.5px #ff2832) drop-shadow(0 0 9px rgb(220 0 20 / 0.5)) drop-shadow(0 0 26px rgb(210 0 15 / 0.28))',
        })}
        <Arte nome="brilho" em={[25, 334, 644, 334]} style={{ zIndex: 3 }} />
        <Arte nome="tinta" em={[41, 347, 606, 297]} style={{ zIndex: 4 }} />
        <div style={{ ...area([470, 200, 560, 354]), zIndex: 5, fontFamily: GARAMOND }} className="flex flex-col items-center justify-end text-center font-bold text-white">
          <p style={{ fontSize: ajustar(nome, 104, 14), lineHeight: 0.95, textShadow: sombra }} className="break-words uppercase">
            {nome}
          </p>
          <Numero valor={de(retrato.pv)} rotulo="PV" tamanho={165} sombra={sombra} peso={700} />
        </div>
        <div style={{ ...area([40, 515, 185, 130]), zIndex: 6, fontFamily: GARAMOND }} className="flex items-center justify-center text-white">
          <Numero
            valor={String(canto.atual)}
            rotulo={retrato.san ? 'SAN' : retrato.pe.rotulo}
            tamanho={130}
            sombra="0 0 3px rgb(0 0 0 / 0.9), 0 0 8px rgb(60 120 255 / 0.95), 0 0 20px rgb(40 90 230 / 0.7)"
            peso={700}
          />
        </div>
      </>
    )
  },

  vigilia: ({ retrato, nome, foto }) => {
    const sombra = '0 0 2px rgb(0 10 20 / 0.7), 0 0 20px rgb(160 220 255), 0 0 48px rgb(120 190 240)'
    const fonte = `RetratoVigilia, ${GARAMOND}`
    return (
      <>
        <Arte nome="fumaca-vigilia-fundo" em={[40, 115, 480, 354]} />
        {foto([50, 35, 350, 350], { mascara: bordasSuaves(82) })}
        <Arte nome="fumaca-vigilia-frente" em={[40, 115, 480, 354]} style={{ zIndex: 4, opacity: 0.45 }} />
        <div style={{ ...area([366, 105, 580, 285]), zIndex: 5, fontFamily: fonte }} className="flex flex-col justify-end text-white">
          <p style={{ fontSize: ajustar(nome, 84, 16), lineHeight: 0.95, textShadow: sombra }} className="break-words uppercase">
            {nome}
          </p>
          <div className="mt-5 flex gap-10">
            <Numero valor={semZero(retrato.pv)} rotulo="PV" tamanho={100} sombra="0 0 2px rgb(0 10 20 / 0.7), 0 0 20px #fa7171, 0 0 48px #dc5151" peso={700} />
            {retrato.san && <Numero valor={semZero(retrato.san)} rotulo="SAN" tamanho={100} sombra="0 0 2px rgb(0 10 20 / 0.7), 0 0 10px #003bff, 0 0 24px #254ae1" peso={700} />}
          </div>
        </div>
        <Esforco retrato={retrato} em={[5, 326, 126, 93]} tamanho={84} sombra={brilho('rgb(40 220 100 / 0.6)', 'rgb(60 255 120 / 0.9)')} peso={700} />
      </>
    )
  },
}

interface CampanhaProps {
  campanha: TemaDeRetrato
  retrato: Retrato
  foto: string | null
  /** Desenhado por cima da área da foto de cada tema (a rolagem de dado). */
  naFoto?: ReactNode
}

export function Campanha({ campanha, retrato, foto, naFoto }: CampanhaProps) {
  const { largura, altura } = TEMAS_DE_RETRATO[campanha]
  const nome = retrato.nome?.trim() || 'Sem nome'
  const caido = retrato.pv.max > 0 && retrato.pv.atual <= 0

  const desenharFoto: Cena['foto'] = (em, { mascara, filtro, sobre } = {}) => (
    // O brilho fica por fora da máscara, senão ela o cortaria. A respiração fica por fora do brilho:
    // assim a foto pronta só é movida, em vez de o brilho ser recalculado a cada quadro.
    <>
    <div className={caido ? undefined : 'respira'} style={{ ...area(em), zIndex: 3, filter: filtro }}>
      <div className="relative h-full w-full" style={{ ...mascara, filter: caido ? 'grayscale(1) brightness(0.3)' : undefined, transition: 'filter 2s' }}>
        {foto ? (
          <img src={foto} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full w-full items-center justify-center bg-neutral-900 text-[12rem] font-bold text-white">{nome.charAt(0).toUpperCase()}</span>
        )}
        {sobre}
      </div>
    </div>
    {naFoto && <div style={{ ...area(em), zIndex: 20 }}>{naFoto}</div>}
    </>
  )

  return (
    <div className="relative" style={{ width: largura, height: altura }}>
      <style>{CSS}</style>
      <div className="relative origin-top-left" style={{ width: largura * 2, height: altura * 2, transform: 'scale(0.5)' }}>
        {VISUAIS[campanha]({ retrato, nome, foto: desenharFoto })}
      </div>
    </div>
  )
}
