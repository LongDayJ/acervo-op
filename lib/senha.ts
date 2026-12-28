/** Estimativa local de força: orienta quem digita, não substitui a validação da API. */
export const TAMANHO_MINIMO = 6

export type NivelSenha = 0 | 1 | 2 | 3 | 4

export interface RequisitoSenha {
  texto: string
  ok: boolean
  /** Sem ele a senha não é aceita; os demais só aumentam a força. */
  obrigatorio: boolean
}

export interface ForcaSenha {
  nivel: NivelSenha
  rotulo: string
  requisitos: RequisitoSenha[]
}

const ROTULOS = ['', 'Fraca', 'Razoável', 'Boa', 'Forte'] as const
const COMUNS = /senha|password|qwerty|123456|abcdef|admin|ordem|paranormal/i

export function avaliarSenha(senha: string): ForcaSenha {
  const maiusculaEMinuscula = /[a-z]/.test(senha) && /[A-Z]/.test(senha)
  const numero = /\d/.test(senha)
  const simbolo = /[^A-Za-z0-9]/.test(senha)
  const variedade = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(senha)).length
  const previsivel = COMUNS.test(senha) || /^(.)\1+$/.test(senha) || /(.)\1{3,}/.test(senha)

  let pontos = 1
  if (senha.length >= 8 && variedade >= 2) pontos++
  if (senha.length >= 10 && variedade >= 3) pontos++
  if (senha.length >= 14 || (senha.length >= 12 && variedade === 4)) pontos++
  if (previsivel || senha.length < TAMANHO_MINIMO) pontos = 1

  const nivel = (senha ? Math.min(pontos, 4) : 0) as NivelSenha
  const requisitos: RequisitoSenha[] = [
    { texto: `Pelo menos ${TAMANHO_MINIMO} caracteres`, ok: senha.length >= TAMANHO_MINIMO, obrigatorio: true },
    { texto: '8 caracteres ou mais', ok: senha.length >= 8, obrigatorio: false },
    { texto: 'Letras maiúsculas e minúsculas', ok: maiusculaEMinuscula, obrigatorio: false },
    { texto: 'Um número', ok: numero, obrigatorio: false },
    { texto: 'Um símbolo', ok: simbolo, obrigatorio: false },
    { texto: 'Sem sequências ou palavras comuns', ok: !!senha && !previsivel, obrigatorio: false },
  ]

  return { nivel, rotulo: ROTULOS[nivel], requisitos }
}
