'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { updateFicha } from '@/actions/fichas'
import { limitar, recalculoAutomatico } from '@/lib/ficha-rules'
import { semElementoNoNome } from '@/lib/rituais-ficha'
import type { FichaPersonagem } from '@/lib/types'
import { nomeDoCampo, novaVariacaoDePv, salvarPorPartes, variacaoDoPv, type VariacaoDePv } from './salvar-ficha'

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

const ESPERA_PARA_SALVAR_MS = 1500
const ESPERA_APOS_ERRO_MS = 8000
/** Edição feita enquanto outra era salva. */
const ESPERA_DA_FILA_MS = 300

interface FichaContextValue {
  ficha: FichaPersonagem
  /** false = só leitura: `update` não faz nada e as seções escondem ou travam o que muda a ficha. */
  podeEditar: boolean
  /** false = em campanha, só sobe de nível com subida liberada pelo mestre. */
  subidaLivre: boolean
  saveStatus: SaveStatus
  /** Motivo do último erro de salvamento, como a API respondeu. */
  erroSalvar: string | null
  /** Devolve tudo o que mudou, com o que foi recalculado junto. */
  update: (patch: Partial<FichaPersonagem>) => Partial<FichaPersonagem>
  /** Valor que veio do servidor: entra na tela sem ser salvo de volta. `pedidoEm` é quando a consulta saiu. */
  receber: (patch: Partial<FichaPersonagem>, pedidoEm: number) => void
  /** Tenta salvar de novo o que ficou pendente (após erro de rede ou da API). */
  salvarAgora: () => void
  /** Grava tudo de uma vez ou nada, e só então muda a tela. Devolve o motivo da recusa. */
  salvarJunto: (patch: Partial<FichaPersonagem>) => Promise<string | null>
}

const FichaContext = createContext<FichaContextValue | null>(null)

export function useFicha() {
  const ctx = useContext(FichaContext)
  if (!ctx) throw new Error('useFicha must be used inside FichaProvider')
  return ctx
}

const vazio = (o: object) => Object.keys(o).length === 0

interface Props {
  initialFicha: FichaPersonagem
  podeEditar: boolean
  subidaLivre: boolean
  children: React.ReactNode
}

export function FichaProvider({ initialFicha, podeEditar, subidaLivre, children }: Props) {
  // Fichas antigas da criação guiada são lidas já com o nome certo; o próximo salvamento de rituais grava.
  const [inicial] = useState(() => ({ ...initialFicha, rituais: semElementoNoNome(initialFicha.rituais) }))
  const [ficha, setFicha] = useState<FichaPersonagem>(inicial)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [erroSalvar, setErroSalvar] = useState<string | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingRef = useRef<Partial<FichaPersonagem>>({})
  // Estado mais recente, para o recálculo enxergar edições feitas antes do próximo render.
  const fichaRef = useRef<FichaPersonagem>(inicial)
  const montadoRef = useRef(true)

  /** Última vez que cada campo mudou aqui ou terminou de ser salvo: consulta anterior a isso está velha. */
  const mudouEmRef = useRef(new Map<string, number>())
  const salvandoRef = useRef<Partial<FichaPersonagem>>({})
  /** Campos que a API não aceitou: só voltam a ser enviados se mudarem ou se o usuário pedir. */
  const recusadosRef = useRef(new Map<string, { valor: unknown; motivo: string }>())

  /** Variação de PV ainda não enviada. `pvAtual` nos pendentes só marca que há o que enviar. */
  const variacaoDePvRef = useRef(0)
  /** Variação já enviada e sem resposta certa: repete igual, com o mesmo id, até a API responder. */
  const envioDePvRef = useRef<VariacaoDePv | null>(null)

  const flush = useCallback(async () => {
    const patch = pendingRef.current
    // Um salvamento por vez: ao terminar, ele mesmo agenda o que chegou depois.
    if (vazio(patch) || !vazio(salvandoRef.current)) return
    if (debounceRef.current) clearTimeout(debounceRef.current)
    pendingRef.current = {}
    salvandoRef.current = patch
    setSaveStatus('saving')

    if ('pvAtual' in patch && !envioDePvRef.current && variacaoDePvRef.current !== 0) {
      envioDePvRef.current = novaVariacaoDePv(variacaoDePvRef.current)
      variacaoDePvRef.current = 0
    }
    const envio = envioDePvRef.current
    let pvNoServidor: number | null | undefined
    let morrendoNoServidor: boolean | undefined
    let subidasNoServidor: number | undefined

    const { recusados, faltam, erro } = await salvarPorPartes(async ({ pvAtual, ...campos }) => {
      const comPv = pvAtual !== undefined && envio !== null
      const r = await updateFicha(ficha.id, comPv ? { ...campos, pvVariacao: envio.variacao, pvEnvio: envio.id } : campos)
      if (r.ok) {
        pvNoServidor = r.pvAtual
        morrendoNoServidor = r.morrendo
        subidasNoServidor = r.subidasLiberadas
      }
      return r
    }, patch)
    salvandoRef.current = {}
    for (const campo of Object.keys(patch)) mudouEmRef.current.set(campo, Date.now())

    for (const [campo, motivo] of recusados) {
      if (!(campo in pendingRef.current)) recusadosRef.current.set(campo, { valor: patch[campo as keyof FichaPersonagem], motivo })
    }
    if (envio && 'pvAtual' in patch && !('pvAtual' in faltam)) {
      envioDePvRef.current = null
      // Recusada não entrou no banco: soma com o que vier depois.
      if (recusados.has('pvAtual')) variacaoDePvRef.current += envio.variacao
      else if (variacaoDePvRef.current !== 0) pendingRef.current = { pvAtual: fichaRef.current.pvAtual, ...pendingRef.current }
    }
    if (pvNoServidor !== undefined) {
      // O mestre pode ter mudado o PV: a tela fica com o do banco mais o que falta enviar.
      const falta = variacaoDePvRef.current + (envioDePvRef.current?.variacao ?? 0)
      const { pvAtual, pvMax } = fichaRef.current
      const pv = pvNoServidor === null && falta === 0 ? null : limitar((pvNoServidor ?? pvMax) + falta, 0, pvMax)
      if (pv !== pvAtual) {
        fichaRef.current = { ...fichaRef.current, pvAtual: pv }
        setFicha(fichaRef.current)
      }
    }
    // Dano do mestre pode ter derrubado o personagem nesse meio tempo.
    if (morrendoNoServidor !== undefined && !('morrendo' in pendingRef.current) && !('morrendo' in faltam) && morrendoNoServidor !== fichaRef.current.morrendo) {
      fichaRef.current = { ...fichaRef.current, morrendo: morrendoNoServidor }
      setFicha(fichaRef.current)
    }
    // Mudar o nível gasta ou devolve a liberação do mestre.
    if (subidasNoServidor !== undefined && subidasNoServidor !== fichaRef.current.subidasLiberadas) {
      mudouEmRef.current.set('subidasLiberadas', Date.now())
      fichaRef.current = { ...fichaRef.current, subidasLiberadas: subidasNoServidor }
      setFicha(fichaRef.current)
    }
    // Não perde a edição: devolve ao pendente (o que o usuário mexeu depois vence) e tenta de novo.
    // Com a ficha já fechada não: ela pode ter sido aberta e alterada de novo.
    if (montadoRef.current) pendingRef.current = { ...faltam, ...pendingRef.current }

    const semSalvar = [...recusadosRef.current].map(([campo, r]) => `${nomeDoCampo(campo)} (${r.motivo})`).join('; ')
    setErroSalvar(erro ?? (semSalvar || null))
    const temPendente = !vazio(pendingRef.current)
    setSaveStatus(erro ? 'error' : temPendente ? 'saving' : semSalvar ? 'error' : 'saved')
    if (!temPendente) return
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(flush, erro ? ESPERA_APOS_ERRO_MS : ESPERA_DA_FILA_MS)
  }, [ficha.id])

  const update = useCallback(
    (patch: Partial<FichaPersonagem>) => {
      if (!podeEditar) return {}
      // Classe, NEX, VIG ou PRE mudaram: PV, PE e SAN máximos acompanham (se não foram personalizados)
      const completo = { ...patch, ...recalculoAutomatico(fichaRef.current, patch) }
      // Chegou a 0 PV: fica morrendo até ser estabilizado, mesmo que a cura venha antes de salvar.
      if (completo.pvAtual !== undefined) {
        const { pvAtual, pvMax, morrendo } = { ...fichaRef.current, ...completo }
        if (pvMax > 0 && (pvAtual ?? pvMax) <= 0 && (!morrendo || 'morrendo' in completo)) completo.morrendo = true
      }
      variacaoDePvRef.current += variacaoDoPv(fichaRef.current, completo)
      fichaRef.current = { ...fichaRef.current, ...completo }

      // Optimistic update
      setFicha(fichaRef.current)

      // Accumulate patch for debounced save
      pendingRef.current = { ...pendingRef.current, ...completo }
      for (const campo of Object.keys(completo)) recusadosRef.current.delete(campo)
      setSaveStatus('saving')

      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(flush, ESPERA_PARA_SALVAR_MS)
      return completo
    },
    [flush, podeEditar],
  )

  const receber = useCallback((patch: Partial<FichaPersonagem>, pedidoEm: number) => {
    const novos = Object.entries(patch).filter(
      ([campo, valor]) =>
        !(campo in pendingRef.current) &&
        !(campo in salvandoRef.current) &&
        !recusadosRef.current.has(campo) &&
        (mudouEmRef.current.get(campo) ?? 0) < pedidoEm &&
        fichaRef.current[campo as keyof FichaPersonagem] !== valor,
    )
    if (novos.length === 0) return
    fichaRef.current = { ...fichaRef.current, ...Object.fromEntries(novos) }
    setFicha(fichaRef.current)
  }, [])

  const salvarAgora = useCallback(() => {
    // Pedido do usuário: os recusados também tentam mais uma vez.
    const recusados = Object.fromEntries([...recusadosRef.current].map(([campo, r]) => [campo, r.valor]))
    recusadosRef.current.clear()
    pendingRef.current = { ...recusados, ...pendingRef.current }
    void flush()
  }, [flush])

  const salvarJunto = useCallback(
    async (patch: Partial<FichaPersonagem>): Promise<string | null> => {
      if (!podeEditar) return 'Você não pode editar esta ficha.'
      if (!vazio(pendingRef.current) || !vazio(salvandoRef.current)) return 'A ficha ainda está salvando. Tente de novo em instantes.'
      salvandoRef.current = patch
      setSaveStatus('saving')
      const variacao = variacaoDoPv(fichaRef.current, patch)
      const envio = variacao !== 0 ? novaVariacaoDePv(variacao) : null
      const { pvAtual: _pv, ...campos } = patch
      const r = await updateFicha(ficha.id, envio ? { ...campos, pvVariacao: envio.variacao, pvEnvio: envio.id } : campos).catch(
        () => ({ ok: false as const, error: 'Servidor indisponível', recusado: false }),
      )
      salvandoRef.current = {}
      if (r.ok) {
        const novo = { ...patch, pvAtual: r.pvAtual, morrendo: r.morrendo, subidasLiberadas: r.subidasLiberadas }
        for (const campo of Object.keys(novo)) mudouEmRef.current.set(campo, Date.now())
        // O que foi editado durante o envio vence e é salvo em seguida.
        fichaRef.current = { ...fichaRef.current, ...novo, ...pendingRef.current }
        setFicha(fichaRef.current)
      }
      const temPendente = !vazio(pendingRef.current)
      setSaveStatus(temPendente ? 'saving' : r.ok ? 'saved' : 'idle')
      if (temPendente) {
        if (debounceRef.current) clearTimeout(debounceRef.current)
        debounceRef.current = setTimeout(flush, ESPERA_DA_FILA_MS)
      }
      return r.ok ? null : r.error
    },
    [ficha.id, flush, podeEditar],
  )

  // Ao esconder a aba (trocar de app no celular, fechar), salva na hora em vez de esperar o debounce.
  // Se ainda houver algo sem salvar ao sair, o navegador avisa.
  useEffect(() => {
    function aoEsconder() {
      if (document.visibilityState === 'hidden') void flush()
    }
    function aviso(e: BeforeUnloadEvent) {
      if (!vazio(pendingRef.current) || !vazio(salvandoRef.current) || recusadosRef.current.size > 0) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    document.addEventListener('visibilitychange', aoEsconder)
    window.addEventListener('beforeunload', aviso)
    return () => {
      document.removeEventListener('visibilitychange', aoEsconder)
      window.removeEventListener('beforeunload', aviso)
    }
  }, [flush])

  // Flush on unmount
  useEffect(() => {
    montadoRef.current = true
    return () => {
      montadoRef.current = false
      void flush()
    }
  }, [flush])

  const valor = useMemo(
    () => ({ ficha, podeEditar, subidaLivre, saveStatus, erroSalvar, update, receber, salvarAgora, salvarJunto }),
    [ficha, podeEditar, subidaLivre, saveStatus, erroSalvar, update, receber, salvarAgora, salvarJunto],
  )

  return <FichaContext.Provider value={valor}>{children}</FichaContext.Provider>
}
