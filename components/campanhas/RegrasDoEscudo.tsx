import type { ReactNode } from 'react'
import {
  GiArcheryTarget, GiBackpack, GiBackstab, GiBrickWall, GiBroadsword, GiBullHorns, GiBus, GiChargingBull, GiCityCar, GiCowboyHolster, GiCrossedSwords,
  GiDominoMask, GiEmptyHourglass, GiFootTrip, GiGate, GiGrapple, GiGuillotine, GiHammerBreak, GiHandcuffs, GiHidden, GiHighGrass, GiHourglass, GiInvisible,
  GiKneeling, GiMagicSwirl, GiPaper, GiPlainDagger, GiPush, GiRopeCoil, GiRun, GiRunningNinja, GiShieldReflect, GiStairs, GiSteelDoor, GiSurroundedShield,
  GiSwordClash, GiSwordSlice, GiTalk, GiTwoHandedSword, GiWalk, GiWoodCabin, GiWoodenChair, GiWoodenCrate, GiWoodenDoor,
} from './desenhos-do-escudo'
import type { IconType } from 'react-icons'
import {
  ACOES_POR_TURNO, GRUPOS_DE_ACAO, RD_DA_ARMA,
  type Acao, type ARMAS, type BlocoDeSituacoes, type GrupoDeAcao, type Objeto, type TabelaDeRegra,
} from '@/lib/regras-rapidas'
import { cn } from '@/lib/utils'
import TextoComLigacoes, { iconeNoTextoCls, ligacaoCls } from './TextoComLigacoes'

const foco = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'
const celula = 'border-t border-border py-1.5 pr-3 last:pr-0'
const cabecalho = 'pb-1 pr-3 text-[13px] font-semibold text-muted-foreground last:pr-0'

function Notas({ notas }: { notas: readonly string[] }) {
  return (
    <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-muted-foreground">
      {notas.map((n) => (
        <li key={n}><TextoComLigacoes texto={n} /></li>
      ))}
    </ul>
  )
}

// ——— Tabela simples ———

/** Em painel estreito, cada linha vira um bloco: nome em cima, texto embaixo. */
export function Tabela({ tabela }: { tabela: TabelaDeRegra }) {
  return (
    <>
      {tabela.linhas.length > 0 && (
        <table className="w-full text-left text-[15px] leading-snug">
          <thead className="@max-lg:hidden">
            <tr>
              {tabela.colunas.map((c) => <th key={c} scope="col" className={cabecalho}>{c}</th>)}
            </tr>
          </thead>
          <tbody>
            {tabela.linhas.map((linha) => (
              <tr key={linha.join('|')} className="align-top @max-lg:block @max-lg:border-t @max-lg:border-border @max-lg:py-2">
                {linha.map((texto, i) => (
                  <td
                    key={tabela.colunas[i]}
                    className={cn(celula, tabela.id === 'medo' && '@lg:py-1', '@max-lg:block @max-lg:border-0 @max-lg:p-0', i === 0 ? 'font-semibold text-foreground' : 'text-muted-foreground')}
                  >
                    {i === 0 ? texto : <TextoComLigacoes texto={texto} />}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {tabela.notas && tabela.notas.length > 0 && <Notas notas={tabela.notas} />}
    </>
  )
}

// ——— Ações do turno ———

const ICONE_DA_ACAO: Record<string, IconType> = {
  Agredir: GiCrossedSwords,
  Agarrar: GiGrapple,
  Derrubar: GiFootTrip,
  Desarmar: GiSwordSlice,
  Empurrar: GiPush,
  Quebrar: GiHammerBreak,
  Atropelar: GiChargingBull,
  'Conjurar ritual': GiMagicSwirl,
  Fintar: GiDominoMask,
  Preparar: GiHourglass,
  'Movimentar-se': GiWalk,
  'Levantar-se': GiKneeling,
  'Sacar ou guardar': GiCowboyHolster,
  'Manipular item': GiBackpack,
  Mirar: GiArcheryTarget,
  Investida: GiBullHorns,
  'Golpe de misericórdia': GiGuillotine,
  Corrida: GiRun,
  'Falar, largar item, jogar-se no chão': GiTalk,
  Atrasar: GiEmptyHourglass,
  Bloqueio: GiShieldReflect,
  Esquiva: GiRunningNinja,
  'Contra-ataque': GiSwordClash,
}

export function IconeDaAcao({ nome, className }: { nome: string; className?: string }) {
  const Icone = ICONE_DA_ACAO[nome] ?? GiCrossedSwords
  return <Icone aria-hidden="true" className={className} />
}

/** Fileiras de seis quadros (movimento tem cinco, mais largos): nenhuma termina com buraco. */
const FILEIRAS: readonly GrupoDeAcao[][] = [['padrao', 'livre'], ['manobra'], ['movimento'], ['completa', 'reacao']]

export function Acoes({ acoes, aberta, resumida, onAbrir }: { acoes: readonly Acao[]; aberta: string | null; resumida: boolean; onAbrir: (nome: string) => void }) {
  return (
    <div className="flex grow flex-col">
      {!resumida && <p className="text-[15px] text-muted-foreground">{ACOES_POR_TURNO}</p>}
      {FILEIRAS.map((fileira) => {
        const grupos = fileira.map((id) => ({ id, itens: acoes.filter((a) => a.grupo === id) })).filter((g) => g.itens.length > 0)
        if (grupos.length === 0) return null
        return (
          <div key={fileira.join()} className="flex flex-col @lg:max-h-40 @lg:grow @lg:flex-row">
            {grupos.map((g) => (
              <div
                key={g.id}
                style={{ flexGrow: g.itens.length }}
                className="flex basis-0 flex-col @max-lg:basis-auto @lg:not-first:ml-4 @lg:not-first:border-l @lg:not-first:border-border @lg:not-first:pl-4"
              >
                <p className="mb-1 mt-3 text-[15px] font-bold text-foreground">{GRUPOS_DE_ACAO[g.id].titulo}</p>
                <ul className={cn('grid grow gap-2 @lg:auto-cols-fr @lg:grid-flow-col @lg:grid-cols-none', g.itens.length % 2 === 0 && g.itens.length < 6 ? 'grid-cols-2' : 'grid-cols-3')}>
                  {g.itens.map((a) => (
                    <li key={a.nome}>
                      <button
                        type="button"
                        onClick={() => onAbrir(a.nome)}
                        aria-pressed={aberta === a.nome}
                        className={cn(
                          'flex h-full min-h-18 w-full flex-col items-center justify-center gap-1 rounded border border-border px-1 py-1.5 text-center text-sm leading-tight text-foreground hover:bg-accent',
                          foco,
                          aberta === a.nome && 'border-primary bg-primary/15',
                        )}
                      >
                        <IconeDaAcao nome={a.nome} className="h-8 w-8 shrink-0 text-muted-foreground" />
                        <span>{a.curto ?? a.nome}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )
      })}
    </div>
  )
}

// ——— Situações no ataque ———

/** As que não são condição; as outras trazem o ícone do catálogo pela ligação. */
const ICONE_DA_SITUACAO: Record<string, IconType> = {
  'Posição elevada': GiStairs,
  Flanqueando: GiBackstab,
  Invisível: GiInvisible,
  'Camuflagem leve': GiHighGrass,
  'Camuflagem total': GiHidden,
  'Cobertura leve': GiSurroundedShield,
  'Cobertura total': GiBrickWall,
}

function NomeDaSituacao({ nome }: { nome: string }) {
  const Icone = ICONE_DA_SITUACAO[nome]
  if (!Icone) return <TextoComLigacoes texto={nome} />
  return (
    <>
      <span aria-hidden="true" className={iconeNoTextoCls}><Icone /></span>
      {nome}
    </>
  )
}

function BlocoDoAtaque({ bloco }: { bloco: BlocoDeSituacoes }) {
  return (
    <section>
      <h4 className="font-titulo text-[17px] font-bold text-foreground">
        {bloco.titulo} <span className="font-sans text-sm font-normal text-muted-foreground">{bloco.sobre}</span>
      </h4>
      <ul className="mt-1">
        {bloco.situacoes.map((s) => (
          <li key={s.nome} className="grid min-h-[42px] grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)] items-center gap-x-3 border-t border-border py-1.5 text-[15px]">
            <p className="font-semibold text-foreground"><NomeDaSituacao nome={s.nome} /></p>
            <div>
              {s.efeitos.map((e) => (
                <p key={`${e.numero}${e.texto}`} className={e.numero ? 'text-foreground' : 'font-semibold text-foreground'}>
                  {e.numero && <b className="font-titulo text-[21px] leading-tight">{e.numero}</b>} {e.texto && <TextoComLigacoes texto={e.texto} />}
                </p>
              ))}
            </div>
            {s.tambem && <p className="col-span-full text-sm text-muted-foreground">Também: <TextoComLigacoes texto={s.tambem} /></p>}
          </li>
        ))}
      </ul>
      {bloco.nota && <p className="mt-1.5 text-sm text-muted-foreground"><TextoComLigacoes texto={bloco.nota} /></p>}
    </section>
  )
}

export function Situacoes({ blocos }: { blocos: readonly BlocoDeSituacoes[] }) {
  const [primeiro, ...resto] = blocos
  return (
    <div className="grid items-start gap-x-7 gap-y-5 @xl:grid-cols-2">
      {primeiro && <BlocoDoAtaque bloco={primeiro} />}
      {resto.length > 0 && <div className="space-y-5">{resto.map((b) => <BlocoDoAtaque key={b.titulo} bloco={b} />)}</div>}
    </div>
  )
}

// ——— Quebrar objetos ———

const ICONE_DO_OBJETO: Record<string, IconType> = {
  'Folha de papel': GiPaper,
  Corda: GiRopeCoil,
  Algemas: GiHandcuffs,
  Cadeira: GiWoodenChair,
  Caixote: GiWoodenCrate,
  'Porta de madeira': GiWoodenDoor,
  'Porta de metal': GiSteelDoor,
  'Portão de grades': GiGate,
  Carro: GiCityCar,
  Ônibus: GiBus,
  'Cabana de madeira': GiWoodCabin,
  Leve: GiPlainDagger,
  'Uma mão': GiBroadsword,
  'Duas mãos': GiTwoHandedSword,
}

function TabelaDeNumeros({ colunas, linhas }: { colunas: readonly string[]; linhas: { nome: string; valores: readonly ReactNode[] }[] }) {
  return (
    <table className="w-full text-left text-base tabular-nums @2xl:text-lg">
      <thead>
        <tr>{colunas.map((c) => <th key={c} scope="col" className={cn(cabecalho, 'whitespace-nowrap')}>{c}</th>)}</tr>
      </thead>
      <tbody>
        {linhas.map((l) => {
          const Icone = ICONE_DO_OBJETO[l.nome]
          return (
            <tr key={l.nome}>
              <th scope="row" className={cn(celula, 'h-9 font-semibold text-foreground @2xl:h-[63px]')}>
                <span className="flex items-center gap-2.5 @2xl:gap-3.5">
                  {Icone && <Icone aria-hidden="true" className="h-6 w-6 shrink-0 text-muted-foreground @2xl:h-9 @2xl:w-9" />}
                  {l.nome}
                </span>
              </th>
              {l.valores.map((v, i) => <td key={colunas[i + 1]} className={cn(celula, 'whitespace-nowrap text-muted-foreground')}>{v}</td>)}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

export function Objetos({ objetos, armas, onQuebrar }: { objetos: readonly Objeto[]; armas: readonly (typeof ARMAS)[number][]; onQuebrar: () => void }) {
  return (
    <div className="grid items-start gap-x-7 gap-y-5 @2xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      {objetos.length > 0 && (
        <TabelaDeNumeros colunas={['Objeto', 'Defesa', 'RD', 'PV']} linhas={objetos.map((o) => ({ nome: o.nome, valores: [o.defesa, o.rd, o.pv] }))} />
      )}
      <div>
        {armas.length > 0 && (
          <TabelaDeNumeros
            colunas={['Arma', `Madeira, RD ${RD_DA_ARMA.madeira}`, `Metal, RD ${RD_DA_ARMA.metal}`]}
            linhas={armas.map((a) => ({ nome: a.nome, valores: [`${a.madeira} PV`, `${a.metal} PV`] }))}
          />
        )}
        <dl className="mt-4 text-[15px] text-muted-foreground @2xl:text-base [&_dt]:mt-2 [&_dt]:font-semibold [&_dt]:text-foreground @2xl:[&_dt]:mt-3.5">
          <dt>Na mão de alguém</dt>
          <dd>Não usa Defesa: é a manobra <button type="button" onClick={onQuebrar} className={ligacaoCls}>quebrar</button>.</dd>
          <dt>Arma solta</dt>
          <dd>Defesa pelo tamanho: minúsculo 15, pequeno 12, médio 10.</dd>
          <dt>Em movimento</dt>
          <dd>+5 na Defesa.</dd>
        </dl>
      </div>
    </div>
  )
}
