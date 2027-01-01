'use client'

import { useEffect, useState } from 'react'
import type { Retrato, RolagemDoRetrato } from '@/lib/retrato'
import type { TemaDeRetrato } from '@/lib/retrato-temas'
import { Campanha } from './campanhas'
import RolagemNoRetrato from './RolagemNoRetrato'

/** Sem eventos chegando, a consulta sustenta o retrato sozinha. */
const CONSULTA_MS = 3_000
/** Com eventos, ela só garante o que eles não avisam. */
const CONSULTA_COM_EVENTOS_MS = 30_000
/** Pedido sem resposta é abandonado, senão o retrato ficaria parado esperando por ele. */
const LIMITE_MS = 10_000
const RECONECTAR_MS = 10_000
/** A API manda um sinal a cada 20 s: passado isto sem nada, a conexão morreu sem avisar. */
const SILENCIO_MS = 50_000

/** A página é só o retrato, com fundo transparente: some com o cabeçalho e o menu do site. */
const SO_O_RETRATO = `
  html, body { background: transparent !important; color-scheme: normal !important; overflow: hidden; }
  body > *:not(#retrato):not(script) { display: none !important; }
`

function useRetratoAoVivo(token: string, inicial: Retrato): Retrato | null {
  // Nulo quando o link é revogado: a transmissão fica sem nada na tela.
  const [retrato, setRetrato] = useState<Retrato | null>(inicial)

  useEffect(() => {
    let vivo = true
    let consulta: ReturnType<typeof setTimeout>
    let reconexao: ReturnType<typeof setTimeout>
    let silencio: ReturnType<typeof setTimeout>
    let eventos: EventSource | null = null
    let conectado = false
    /** Conta as novidades recebidas por evento: uma consulta mais antiga que eles é descartada. */
    let recebidos = 0

    function agendarConsulta() {
      clearTimeout(consulta)
      if (vivo) consulta = setTimeout(consultar, conectado ? CONSULTA_COM_EVENTOS_MS : CONSULTA_MS)
    }

    async function consultar() {
      const antes = recebidos
      try {
        const res = await fetch(`/api/retrato/${token}`, { cache: 'no-store', signal: AbortSignal.timeout(LIMITE_MS) })
        const novo = res.ok ? ((await res.json()) as Retrato) : null
        if (!vivo) return
        if (novo && antes === recebidos) setRetrato(novo)
        else if (res.status === 404) setRetrato(null)
      } catch {
        // Falha passageira (rede, tempo esgotado, resposta cortada) mantém os últimos valores.
      }
      agendarConsulta()
    }

    function desconectar() {
      eventos?.close()
      eventos = null
      clearTimeout(silencio)
      clearTimeout(reconexao)
      if (!vivo) return
      if (conectado) {
        conectado = false
        agendarConsulta()
      }
      reconexao = setTimeout(conectar, RECONECTAR_MS)
    }

    function sinalDeVida() {
      clearTimeout(silencio)
      silencio = setTimeout(desconectar, SILENCIO_MS)
    }

    function conectar() {
      eventos = new EventSource(`/api/retrato/${token}/eventos`)
      sinalDeVida()
      eventos.onopen = () => {
        conectado = true
        sinalDeVida()
        agendarConsulta()
      }
      // A reconexão do navegador desiste quando a resposta é um erro, então é feita aqui.
      eventos.onerror = desconectar
      eventos.addEventListener('vivo', sinalDeVida)
      eventos.addEventListener('retrato', (e: MessageEvent<string>) => {
        sinalDeVida()
        recebidos++
        setRetrato(JSON.parse(e.data) as Retrato)
      })
      eventos.addEventListener('rolagem', (e: MessageEvent<string>) => {
        sinalDeVida()
        recebidos++
        const nova = JSON.parse(e.data) as RolagemDoRetrato
        setRetrato((r) => r && { ...r, rolagens: [...(r.rolagens ?? []), nova] })
      })
      eventos.addEventListener('revogado', () => {
        recebidos++
        setRetrato(null)
      })
    }

    agendarConsulta()
    conectar()
    return () => {
      vivo = false
      clearTimeout(consulta)
      desconectar()
    }
  }, [token])

  return retrato
}

export default function RetratoAoVivo({ token, inicial, tema }: { token: string; inicial: Retrato; tema: TemaDeRetrato }) {
  const retrato = useRetratoAoVivo(token, inicial)

  return (
    <main id="retrato">
      <style>{SO_O_RETRATO}</style>
      {retrato && (
        <Campanha
          campanha={tema}
          retrato={retrato}
          // A versão muda quando a foto é trocada, e o endereço novo faz o OBS buscar a imagem de novo.
          foto={retrato.temAvatar ? `/api/retrato/${token}/avatar?v=${retrato.avatarVersao ?? ''}` : null}
          naFoto={<RolagemNoRetrato rolagens={retrato.rolagens} />}
        />
      )}
    </main>
  )
}
