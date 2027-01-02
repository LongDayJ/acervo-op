'use client'

import type { ElementType } from 'react'
import { BarraDePe } from '@/components/barra-de-pe'
import { GiCheckedShield, GiCog, GiCrossedSwords, GiExitDoor, GiMeeple, GiPerson } from '@/components/desenhos-comuns'

export type AbaDaCampanha = 'agentes' | 'jogadores' | 'combates' | 'escudo' | 'config'

/** Nomes curtos: os das abas do computador não cabem em cinco itens. */
const ITENS: readonly { id: AbaDaCampanha; nome: string; Icone: ElementType; so?: 'mestre' | 'jogador' }[] = [
  { id: 'agentes', nome: 'Agentes', Icone: GiPerson },
  { id: 'jogadores', nome: 'Jogadores', Icone: GiMeeple },
  { id: 'combates', nome: 'Combates', Icone: GiCrossedSwords },
  { id: 'escudo', nome: 'Escudo', Icone: GiCheckedShield, so: 'mestre' },
  { id: 'config', nome: 'Ajustes', Icone: GiCog, so: 'mestre' },
  { id: 'config', nome: 'Sair', Icone: GiExitDoor, so: 'jogador' },
]

/** Com a campanha aberta no celular, fica no lugar da barra do site e das abas. */
export default function BarraDaCampanha({ aba, onAba, ehMestre }: { aba: AbaDaCampanha; onAba: (aba: AbaDaCampanha) => void; ehMestre: boolean }) {
  const papel = ehMestre ? 'mestre' : 'jogador'
  return (
    <nav aria-label="Seções da campanha" className="barra-do-celular sm:hidden print:hidden">
      <BarraDePe itens={ITENS.filter((i) => !i.so || i.so === papel)} ativo={aba}>
        {({ id }, conteudo, classe) => (
          <button type="button" aria-current={id === aba ? 'true' : undefined} onClick={() => onAba(id)} className={classe}>
            {conteudo}
          </button>
        )}
      </BarraDePe>
    </nav>
  )
}
