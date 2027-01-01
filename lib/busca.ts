/** Busca tolerante: ignora acento e maiúscula, e cada palavra digitada precisa aparecer em algum lugar. */

export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

export function combina(campos: ReadonlyArray<string>, termo: string): boolean {
  const alvo = normalizar(campos.join(' '))
  return normalizar(termo)
    .split(/\s+/)
    .filter(Boolean)
    .every((palavra) => alvo.includes(palavra))
}

/** Quem tem o termo no nome vem antes de quem só o cita no texto; dentro de cada parte, a ordem recebida fica. */
export function nomePrimeiro<T>(lista: ReadonlyArray<T>, termo: string, nomeDe: (t: T) => string): T[] {
  if (!termo.trim()) return [...lista]
  const noNome: T[] = []
  const noTexto: T[] = []
  for (const t of lista) (combina([nomeDe(t)], termo) ? noNome : noTexto).push(t)
  return [...noNome, ...noTexto]
}

const SEM_PESO = new Set('a o e de do da no na em um uma os as que quem qual pode faz com por para ou se dt'.split(' '))

/** Como se fala na mesa → começo da palavra que está na regra. */
const APELIDOS = new Map<string, string>(
  Object.entries({
    arrombar: 'quebr', destruir: 'quebr', flanco: 'flanque', correr: 'corrida', desmaiar: 'inconsc', desmaiou: 'inconsc',
    cair: 'caid', caiu: 'caid', louco: 'enlouq', insano: 'enlouq', tropecar: 'derrub', escuro: 'camuflagem', morto: 'morr', morreu: 'morr', susto: 'medo',
  }),
)

function raiz(palavra: string): string {
  const apelido = APELIDOS.get(palavra)
  if (apelido) return apelido
  const curta = palavra.replace(/(ando|endo|indo|ado|ada|ido|ida|ar|er|ir)$/, '')
  return curta.length >= 4 ? curta : palavra
}

const SEPARADOR = /[^\p{L}\d+−-]+/u

/** Busca de consulta rápida: começo de palavra, sem a terminação do verbo ("bloquear" acha "Bloqueio"). */
export function combinaFala(campos: ReadonlyArray<string>, termo: string): boolean {
  const palavras = normalizar(campos.join(' ')).split(SEPARADOR)
  return normalizar(termo)
    .split(SEPARADOR)
    .filter((p) => p && !SEM_PESO.has(p))
    .every((p) => palavras.some((alvo) => alvo.startsWith(raiz(p))))
}
