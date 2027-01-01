'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { esperarTurno, marcarCondicao, type AcaoDeEspera } from '@/actions/combates'
import { combateDaFicha, SEM_COMBATE, type CombateDaFicha } from '@/lib/combate-da-ficha'
import { comQueda } from '@/lib/sem-conexao'
import { calcularEfeitos, SEM_EFEITOS, type Efeitos } from '@/lib/condicoes-efeitos'

const MAX_CONDICOES = 30

interface CondicoesValue {
  combate: CombateDaFicha
  receberDoCombate: (combate: CombateDaFicha) => void
  /** Marca ou tira no combate ativo; devolve a mensagem de erro, se houver. */
  marcarNoCombate: (nome: string, marcada: boolean) => Promise<string | null>
  /** Atrasa a vez ou prepara ação; devolve a mensagem de erro, se houver. */
  esperar: (acao: AcaoDeEspera, texto?: string) => Promise<string | null>
  /** Anotadas pelo jogador; ficam só neste navegador, por ficha. */
  anotacoes: string[]
  anotar: (nome: string) => void
  apagar: (nome: string) => void
  /** false = a ficha mostra as condições, mas não mexe nos números. */
  calcular: boolean
  alternarCalculo: () => void
  efeitos: Efeitos
}

const nada = () => {}

const CondicoesContext = createContext<CondicoesValue>({
  combate: SEM_COMBATE,
  receberDoCombate: nada,
  marcarNoCombate: async () => null,
  esperar: async () => null,
  anotacoes: [],
  anotar: nada,
  apagar: nada,
  calcular: true,
  alternarCalculo: nada,
  efeitos: SEM_EFEITOS,
})

export function useCondicoes(): CondicoesValue {
  return useContext(CondicoesContext)
}

function guardar(chave: string, valor: string) {
  try {
    localStorage.setItem(chave, valor)
  } catch {
    /* armazenamento indisponível: vale só até fechar a página */
  }
}

export function CondicoesProvider({ fichaId, children }: { fichaId: number; children: React.ReactNode }) {
  const chave = `ficha-condicoes-${fichaId}`
  const chaveDoCalculo = `${chave}-sem-calculo`
  const [combate, setCombate] = useState<CombateDaFicha>(SEM_COMBATE)
  const [anotacoes, setAnotacoes] = useState<string[]>([])
  const [calcular, setCalcular] = useState(true)

  // Lê após montar para não divergir do HTML do servidor.
  useEffect(() => {
    try {
      const dados: unknown = JSON.parse(localStorage.getItem(chave) ?? '[]')
      if (Array.isArray(dados)) setAnotacoes(dados.filter((d): d is string => typeof d === 'string').slice(0, MAX_CONDICOES))
      setCalcular(localStorage.getItem(chaveDoCalculo) !== '1')
    } catch {
      /* armazenamento indisponível ou JSON inválido: começa vazio */
    }
  }, [chave, chaveDoCalculo])

  // Mantém a mesma lista quando nada mudou: a consulta se repete e não precisa redesenhar a ficha.
  const receberDoCombate = useCallback((novo: CombateDaFicha) => {
    setCombate((atual) => (JSON.stringify(atual) === JSON.stringify(novo) ? atual : novo))
  }, [])

  const marcarNoCombate = useCallback(
    async (nome: string, marcada: boolean) => {
      const { vaga } = combate
      if (!vaga) return null
      const r = await marcarCondicao(vaga.campanhaId, vaga.combateId, vaga.participanteId, nome, marcada)
      if (!r.ok) return r.error
      receberDoCombate(combateDaFicha([r.data], vaga.campanhaId, fichaId))
      return null
    },
    [combate, fichaId, receberDoCombate],
  )

  const esperar = useCallback(
    async (acao: AcaoDeEspera, texto?: string) => {
      const { vaga } = combate
      if (!vaga) return null
      const r = await comQueda(esperarTurno(vaga.campanhaId, vaga.combateId, vaga.participanteId, acao, texto))
      if (!r.ok) return r.error
      receberDoCombate(combateDaFicha([r.data], vaga.campanhaId, fichaId))
      return null
    },
    [combate, fichaId, receberDoCombate],
  )

  const anotar = useCallback(
    (nome: string) =>
      setAnotacoes((atual) => {
        if (atual.length >= MAX_CONDICOES || atual.some((c) => c.toLowerCase() === nome.toLowerCase())) return atual
        const novas = [...atual, nome]
        guardar(chave, JSON.stringify(novas))
        return novas
      }),
    [chave],
  )

  const apagar = useCallback(
    (nome: string) =>
      setAnotacoes((atual) => {
        const novas = atual.filter((c) => c !== nome)
        guardar(chave, JSON.stringify(novas))
        return novas
      }),
    [chave],
  )

  const alternarCalculo = useCallback(
    () =>
      setCalcular((atual) => {
        guardar(chaveDoCalculo, atual ? '1' : '0')
        return !atual
      }),
    [chaveDoCalculo],
  )

  const efeitos = useMemo(
    () => (calcular ? calcularEfeitos([...combate.doMestre, ...combate.doJogador, ...anotacoes]) : SEM_EFEITOS),
    [calcular, combate, anotacoes],
  )

  const valor = useMemo(
    () => ({ combate, receberDoCombate, marcarNoCombate, esperar, anotacoes, anotar, apagar, calcular, alternarCalculo, efeitos }),
    [combate, receberDoCombate, marcarNoCombate, esperar, anotacoes, anotar, apagar, calcular, alternarCalculo, efeitos],
  )

  return <CondicoesContext.Provider value={valor}>{children}</CondicoesContext.Provider>
}
