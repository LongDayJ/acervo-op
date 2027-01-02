import type { IconType } from 'react-icons'
import { GiD10, GiD12, GiD4, GiDiceEightFacesEight, GiDiceTwentyFacesTwenty, GiPerspectiveDiceSix } from '@/components/desenhos-comuns'

/** Ícone de dado de RPG (d4 a d20), do conjunto game-icons. */
const ICONES: Record<number, IconType> = {
  4: GiD4,
  6: GiPerspectiveDiceSix,
  8: GiDiceEightFacesEight,
  10: GiD10,
  12: GiD12,
  20: GiDiceTwentyFacesTwenty,
}

export default function IconeDado({ lados, size = 32 }: { lados: number; size?: number | string }) {
  const Icone = ICONES[lados]
  return Icone ? <Icone size={size} aria-hidden="true" /> : null
}
