'use client'

import { GiBackpack, GiCrossedSwords, GiDiceTwentyFacesTwenty, GiPerson, GiPowerLightning } from 'react-icons/gi'
import { BarraDePe, type ItemDaBarra } from '@/components/barra-de-pe'
import type { AbaDoCelular } from './use-aba-do-celular'

const ITENS: readonly ItemDaBarra<AbaDoCelular>[] = [
  { id: 'agente', nome: 'Agente', Icone: GiPerson },
  { id: 'pericias', nome: 'Perícias', Icone: GiDiceTwentyFacesTwenty },
  { id: 'combate', nome: 'Combate', Icone: GiCrossedSwords },
  { id: 'poderes', nome: 'Poderes', Icone: GiPowerLightning },
  { id: 'inventario', nome: 'Inventário', Icone: GiBackpack },
]

/** Com a ficha aberta no celular, fica no lugar da barra do site. */
export default function BarraDaFicha({ aba, onAba }: { aba: AbaDoCelular; onAba: (aba: AbaDoCelular) => void }) {
  return (
    <nav aria-label="Partes da ficha" className="barra-do-celular sm:hidden print:hidden">
      <BarraDePe itens={ITENS} ativo={aba}>
        {({ id }, conteudo, classe) => (
          <button type="button" aria-current={id === aba ? 'true' : undefined} onClick={() => onAba(id)} className={classe}>
            {conteudo}
          </button>
        )}
      </BarraDePe>
    </nav>
  )
}
