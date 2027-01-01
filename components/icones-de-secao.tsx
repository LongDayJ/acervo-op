import { GiBackpack, GiCrossroad, GiIdCard, GiPentacle, GiPistolGun, GiPowerLightning, GiRuneSword, GiTentaclesSkull } from 'react-icons/gi'

/** Os mesmos na barra do topo e no Acervo da página inicial. Quem usa dá o tamanho. */
export const ICONE_DA_SECAO = {
  '/rituais': <GiPentacle aria-hidden="true" />,
  '/poderes': <GiPowerLightning aria-hidden="true" />,
  '/trilhas': <GiCrossroad aria-hidden="true" />,
  '/origens': <GiIdCard aria-hidden="true" />,
  '/armas': <GiPistolGun aria-hidden="true" />,
  '/equipamentos': <GiBackpack aria-hidden="true" />,
  '/modificacoes': <GiRuneSword aria-hidden="true" />,
  '/ameacas': <GiTentaclesSkull aria-hidden="true" />,
}
