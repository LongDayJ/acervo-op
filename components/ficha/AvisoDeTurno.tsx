'use client'

import { useState } from 'react'
import type { AcaoDeEspera } from '@/actions/combates'
import EsperaDoTurno from '@/components/campanhas/EsperaDoTurno'
import { useFicha } from './FichaContext'
import { useCondicoes } from './CondicoesContext'

/** Faixa no topo da ficha com o andamento do combate. Fora de combate, não aparece. */
export default function AvisoDeTurno({ ehDono }: { ehDono: boolean }) {
  const { ficha, podeEditar } = useFicha()
  const { combate, esperar } = useCondicoes()
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const { turno } = combate
  if (!turno) return null

  const nome = ficha.nome?.trim() || 'este agente'
  const minha = turno.vez === 'minha'
  let titulo: string
  let detalhe: string | null = null
  if (!turno.iniciado) {
    titulo = 'O combate vai começar'
  } else if (minha) {
    titulo = ehDono ? 'Sua vez' : `Vez de ${nome}`
  } else {
    titulo = turno.quem === null ? 'Turno do mestre' : `Vez de ${turno.quem}`
    if (turno.surpreendido) detalhe = ehDono ? 'Você foi surpreendido: só age na 2ª rodada.' : `${nome} foi surpreendido: só age na 2ª rodada.`
    else if (turno.vez === 'proxima') detalhe = ehDono ? 'Você é o próximo.' : `${nome} é o próximo.`
  }

  if (turno.semIniciativa && !minha) detalhe = ehDono ? 'Role sua Iniciativa nas perícias.' : 'A iniciativa ainda não foi rolada.'

  const { espera } = turno
  if (espera?.tipo === 'atrasar' && !minha && turno.vez !== 'proxima') detalhe = ehDono ? 'Você atrasou a vez.' : `${nome} atrasou a vez.`
  const preparada = espera?.tipo === 'preparar' ? `Ação preparada${espera.texto ? `: ${espera.texto}` : ''}.${minha ? ' Vale depois deste turno.' : ''}` : null

  async function aoEsperar(acao: AcaoDeEspera, texto?: string) {
    setOcupado(true)
    setErro(await esperar(acao, texto))
    setOcupado(false)
  }

  return (
    <div
      className={`mb-2 flex flex-wrap items-center gap-x-3 gap-y-0.5 rounded border px-3 py-2 text-sm shadow ${
        minha ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-foreground'
      }`}
    >
      <div role="status" className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
        <strong className={minha ? 'text-base' : ''}>{titulo}</strong>
        {detalhe && <span className={turno.vez === 'proxima' ? 'font-medium text-primary' : 'text-muted-foreground'}>{detalhe}</span>}
        {preparada && <span className="min-w-0 break-words text-xs">{preparada}</span>}
      </div>
      {turno.iniciado && <span className={`ml-auto text-xs ${minha ? '' : 'text-muted-foreground'}`}>Rodada {turno.rodada}</span>}
      {turno.iniciado && podeEditar && (minha || espera) && (
        <div className="flex w-full flex-wrap items-center gap-1.5 pt-1">
          <EsperaDoTurno agindo={minha} espera={espera ?? undefined} nome={nome} passaAVez={false} ocupado={ocupado} onEspera={(acao, texto) => void aoEsperar(acao, texto)} />
        </div>
      )}
      {erro && <p role="alert" className="w-full text-xs font-semibold">{erro}</p>}
    </div>
  )
}
