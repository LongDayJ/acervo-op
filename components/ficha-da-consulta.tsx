'use client'

import { FichaAmeaca } from '@/components/ameacas-client'
import { FichaDoCatalogo } from '@/components/equipamentos-client'
import { OrigemDetail } from '@/components/origem-detail'
import { PoderDetail } from '@/components/poder-detail'
import { RitualDetail } from '@/components/ritual-detail'
import { FichaTrilha } from '@/components/trilhas-client'
import type { Consulta } from '@/lib/consulta'

/** O mesmo cartão da página do acervo, para cada tipo de resultado. */
export function FichaDaConsulta({ consulta: c }: { consulta: Consulta }) {
  switch (c.tipo) {
    case 'rituais':
      return <RitualDetail ritual={c.dados} />
    case 'poderes':
      return <PoderDetail poder={c.dados} />
    case 'origens':
      return <OrigemDetail origem={c.dados} />
    case 'trilhas':
      return <FichaTrilha trilha={c.dados} />
    case 'ameacas':
      return <FichaAmeaca a={c.dados} />
    case 'armas':
      return <FichaDoCatalogo armas={[c.dados]} />
    case 'itens':
      return <FichaDoCatalogo itens={[c.dados]} />
    case 'protecoes':
      return <FichaDoCatalogo protecoes={[c.dados]} />
    case 'modificacoes':
      return <FichaDoCatalogo modificacoes={[c.dados]} />
  }
}
