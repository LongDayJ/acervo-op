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
