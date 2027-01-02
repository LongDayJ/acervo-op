import type { IconType } from 'react-icons'
import { GiFlashlight, GiKevlarVest, GiMagnifyingGlass, GiPentacle, GiPerson } from '@/components/desenhos-comuns'

const ICONES = new Map<string, IconType>([
  ['combatente', GiKevlarVest],
  ['especialista', GiMagnifyingGlass],
  ['ocultista', GiPentacle],
  ['sobrevivente', GiFlashlight],
  ['mundano', GiPerson],
])

/** Vai ao lado do nome da classe, na cor do texto. Classe sem desenho não mostra nada. */
export default function IconeDaClasse({ classe, className }: { classe: string | null; className?: string }) {
  const Icone = ICONES.get(classe?.toLowerCase() ?? '')
  return Icone ? <Icone aria-hidden="true" className={className} /> : null
}
