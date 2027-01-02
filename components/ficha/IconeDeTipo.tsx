import {
  GiArmBandage,
  GiAura,
  GiBackPain,
  GiBleedingWound,
  GiBrain,
  GiBrokenShield,
  GiDeathSkull,
  GiDrowning,
  GiFalling,
  GiFlame,
  GiManacles,
  GiNightSleep,
  GiPoisonBottle,
  GiPsychicWaves,
  GiSightDisabled,
  GiSpiralBottle,
  GiStoneBust,
  GiSurprised,
  GiTargetDummy,
  GiTerror,
  GiTiredEye,
  GiUncertainty,
  GiVirus,
  GiVomiting,
  GiWeight,
} from './desenhos-de-condicao'

/** Um ícone por tipo de condição do Livro Base. */
const POR_TIPO: Record<string, typeof GiAura> = {
  Medo: GiTerror,
  Paralisia: GiManacles,
  Mental: GiBrain,
  Sentidos: GiSightDisabled,
  Fadiga: GiTiredEye,
}

/** As condições sem tipo no livro ganham um desenho próprio; a chave é o nome sem acento. */
const POR_NOME: Record<string, typeof GiAura> = {
  asfixiado: GiDrowning,
  caido: GiFalling,
  debilitado: GiBackPain,
  desprevenido: GiUncertainty,
  doente: GiVirus,
  'em chamas': GiFlame,
  enjoado: GiVomiting,
  enlouquecendo: GiPsychicWaves,
  envenenado: GiPoisonBottle,
  fraco: GiWeight,
  inconsciente: GiNightSleep,
  indefeso: GiTargetDummy,
  machucado: GiArmBandage,
  morrendo: GiDeathSkull,
  perturbado: GiSpiralBottle,
  petrificado: GiStoneBust,
  sangrando: GiBleedingWound,
  surpreendido: GiSurprised,
  vulneravel: GiBrokenShield,
}

const chave = (nome: string) => nome.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase()

/** Anotação livre e tipo desconhecido usam o genérico. */
export default function IconeDeTipo({ tipo, nome }: { tipo: string | null | undefined; nome?: string }) {
  const id = chave(nome ?? '')
  const Icone = (tipo && POR_TIPO[tipo]) || (Object.hasOwn(POR_NOME, id) ? POR_NOME[id] : GiAura)
  const rotulo = tipo || 'Sem tipo'
  return (
    <span role="img" aria-label={`Tipo: ${rotulo}`} title={rotulo} className="flex shrink-0 text-muted-foreground">
      <Icone className="h-5 w-5" aria-hidden="true" />
    </span>
  )
}
