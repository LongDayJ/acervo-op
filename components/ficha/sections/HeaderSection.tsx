'use client'

import { estadoDaFicha } from '@/lib/ficha-rules'
import FichaAvatarImg from '../FichaAvatarImg'
import { useAvatar } from '../AvatarContext'
import { useFicha } from '../FichaContext'
import type { FichaPersonagem } from '@/lib/types'

type TextoField = 'nome' | 'origem' | 'classe' | 'trilha'

const rotuloCls = 'text-[11px] font-semibold uppercase leading-none tracking-wider text-foreground dark:text-slate-100'

/** Campo de texto com o rótulo em caixa alta em cima e o valor sublinhado embaixo, como numa ficha de papel. */
function Campo({ rotulo, campo, dica, maxLength = 100 }: { rotulo: string; campo: TextoField; dica: string; maxLength?: number }) {
  const { ficha, update } = useFicha()
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className={rotuloCls}>{rotulo}</span>
      <input
        type="text"
        value={ficha[campo] ?? ''}
        placeholder={dica}
        maxLength={maxLength}
        onChange={(e) => update({ [campo]: e.target.value || null } as Partial<FichaPersonagem>)}
        className="h-8 min-w-0 border-0 border-b border-muted-foreground/60 bg-transparent px-0 text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none"
      />
    </label>
  )
}

/** Campo só de leitura (o Jogador vem da conta dona da ficha, não é editável aqui). */
function CampoFixo({ rotulo, valor }: { rotulo: string; valor: string | null }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className={rotuloCls}>{rotulo}</span>
      <span className="flex h-8 min-w-0 items-center truncate border-b border-muted-foreground/60 text-sm text-foreground">
        {valor ?? <span className="text-muted-foreground">—</span>}
      </span>
    </div>
  )
}

/** Retrato (reage a PV/SAN) ao lado de personagem e jogador; origem, classe e trilha em grade embaixo. */
export default function HeaderSection({ donoNome }: { donoNome: string | null }) {
  const { ficha } = useFicha()
  const { temAvatar, versao } = useAvatar()

  return (
    <section className="space-y-3">
      <div className="flex items-end gap-3">
        <FichaAvatarImg
          fichaId={ficha.id}
          temAvatar={temAvatar}
          nome={ficha.nome}
          size={64}
          version={versao}
          estado={estadoDaFicha(ficha)}
        />
        <div className="grid min-w-0 flex-1 grid-cols-2 gap-x-3 gap-y-3">
          <div className="col-span-2">
            <Campo rotulo="Personagem" campo="nome" dica="Nome do personagem" maxLength={255} />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-3">
        <Campo rotulo="Origem" campo="origem" dica="Ex.: Universitário" />
        <Campo rotulo="Classe" campo="classe" dica="Classe do agente" />
        <Campo rotulo="Trilha" campo="trilha" dica="Definida no NEX 10%" />
        <CampoFixo rotulo="Jogador" valor={donoNome} />
      </div>
    </section>
  )
}
