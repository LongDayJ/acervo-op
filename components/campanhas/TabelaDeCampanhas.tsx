'use client'

import Link from 'next/link'
import { useState } from 'react'
import { TabelaOrdenavel, type ColunaOrdenavel } from '@/components/tabela-ordenavel'
import { badgeCls } from '@/components/ui-classes'
import type { CampanhaResumo } from '@/lib/types'

export interface LinhaDeCampanha extends CampanhaResumo {
  /** Datas já formatadas no servidor: o fuso do navegador não muda o texto na hidratação. */
  criada: string
  mudanca: string
}

/** Miniatura da capa, via proxy autenticado; sem capa, a inicial do nome. */
function CapaMini({ campanha }: { campanha: CampanhaResumo }) {
  const [falhou, setFalhou] = useState(false)
  if (!campanha.temCapa || falhou) {
    return (
      <span aria-hidden="true" className="flex h-9 w-16 shrink-0 items-center justify-center rounded-lg bg-muted text-xl font-semibold text-muted-foreground">
        {campanha.nome.trim().charAt(0).toUpperCase() || '?'}
      </span>
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- imagem autenticada via proxy, sem otimizador
    <img
      src={`/api/campanhas/${campanha.id}/capa`}
      alt=""
      width={64}
      height={36}
      className="h-9 w-16 shrink-0 rounded-lg object-cover"
      onError={() => setFalhou(true)}
      // Imagem do SSR pode falhar antes da hidratação, quando o onError ainda não existe.
      ref={(img) => { if (img?.complete && img.naturalWidth === 0) setFalhou(true) }}
    />
  )
}

const COLUNAS: ColunaOrdenavel<LinhaDeCampanha>[] = [
  {
    campo: 'nome',
    rotulo: 'Nome',
    inicial: 'asc',
    valor: (c) => c.nome,
    celula: (c) => (
      <span className="flex items-center gap-3">
        <CapaMini campanha={c} />
        <Link href={`/campanhas/${c.codigo}`} className="min-w-0 truncate rounded py-3 font-semibold text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {c.nome}
        </Link>
      </span>
    ),
  },
  {
    campo: 'descricao',
    rotulo: 'Descrição',
    inicial: 'asc',
    soLarga: true,
    className: 'max-w-[28rem] truncate',
    valor: (c) => c.descricao,
    celula: (c) => (c.descricao ? <span title={c.descricao}>{c.descricao}</span> : <span className="text-muted-foreground">—</span>),
  },
  {
    campo: 'papel',
    rotulo: 'Seu papel',
    // Alfabético ao contrário: o primeiro clique traz as que a pessoa mestra.
    inicial: 'desc',
    valor: (c) => c.papel,
    celula: (c) => (c.papel === 'mestre' ? <span className={badgeCls}>Mestre</span> : 'Jogador'),
  },
  { campo: 'jogadores', rotulo: 'Jogadores', inicial: 'desc', className: 'tabular-nums', valor: (c) => c.totalJogadores, celula: (c) => c.totalJogadores },
  { campo: 'criada', rotulo: 'Criada em', inicial: 'desc', className: 'tabular-nums text-muted-foreground', valor: (c) => Date.parse(c.createdAt), celula: (c) => c.criada },
  { campo: 'mudanca', rotulo: 'Última mudança', inicial: 'desc', className: 'tabular-nums text-muted-foreground', valor: (c) => Date.parse(c.updatedAt), celula: (c) => c.mudanca },
]

export function TabelaDeCampanhas({ campanhas, ordemInicial }: { campanhas: LinhaDeCampanha[]; ordemInicial?: string }) {
  return <TabelaOrdenavel colunas={COLUNAS} linhas={campanhas} padrao={{ campo: 'mudanca', direcao: 'desc' }} ordemInicial={ordemInicial} destino="/campanhas" />
}
