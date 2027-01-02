import { GiBackpack, GiCrossroad, GiIdCard, GiPentacle, GiPistolGun, GiUpgrade, GiRuneSword, GiTentaclesSkull } from '@/components/desenhos-comuns'

/** Os mesmos na barra do topo e no Acervo da página inicial. Quem usa dá o tamanho. */
export const ICONE_DA_SECAO = {
  '/rituais': <GiPentacle aria-hidden="true" />,
  '/poderes': <GiUpgrade aria-hidden="true" />,
  '/trilhas': <GiCrossroad aria-hidden="true" />,
  '/origens': <GiIdCard aria-hidden="true" />,
  '/armas': <GiPistolGun aria-hidden="true" />,
  '/equipamentos': <GiBackpack aria-hidden="true" />,
  '/modificacoes': <GiRuneSword aria-hidden="true" />,
  '/ameacas': <GiTentaclesSkull aria-hidden="true" />,
}

/** Na ordem em que aparecem na barra do topo e no painel do celular. */
export const SECOES_DO_ACERVO: ReadonlyArray<{ href: keyof typeof ICONE_DA_SECAO; nome: string }> = [
  { href: '/rituais', nome: 'Rituais' },
  { href: '/poderes', nome: 'Poderes' },
  { href: '/trilhas', nome: 'Trilhas' },
  { href: '/origens', nome: 'Origens' },
  { href: '/armas', nome: 'Armas' },
  { href: '/equipamentos', nome: 'Equipamentos' },
  { href: '/modificacoes', nome: 'Modificações' },
  { href: '/ameacas', nome: 'Ameaças' },
]

/** A página aberta é `href` ou está dentro dela. */
export const dentroDe = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`)
