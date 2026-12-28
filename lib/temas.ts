/** Temas de interface. Manter em sincronia com api/src/modules/auth/temas.ts e com app/globals.css (cores de cada tema). */
export const TEMAS = [
  { id: 'onedark', nome: 'One Dark Pro', descricao: 'Cinza do Atom (padrão)' },
  { id: 'tokyo', nome: 'Tokyo Night', descricao: 'Índigo com azul' },
  { id: 'material', nome: 'Material 3', descricao: 'Superfícies azuladas' },
  { id: 'nord', nome: 'Nord', descricao: 'Azul-ardósia frio' },
  { id: 'grafite', nome: 'Grafite e osso', descricao: 'Neutro, sem cor de interface' },
  { id: 'dracula', nome: 'Dracula', descricao: 'Roxo forte' },
  { id: 'github', nome: 'GitHub', descricao: 'Sóbrio (Dimmed)' },
  { id: 'catppuccin', nome: 'Catppuccin', descricao: 'Pastel com lilás' },
] as const

export type Tema = (typeof TEMAS)[number]['id']

export const TEMA_PADRAO: Tema = 'onedark'
export const COOKIE_TEMA = 'tema-v2'

export function ehTema(valor: unknown): valor is Tema {
  return TEMAS.some((t) => t.id === valor)
}

/** O cookie guarda "idDoUsuario.tema": num aparelho compartilhado, um usuário não herda o tema de outro. */
export function valorCookieTema(userId: number, tema: Tema) {
  return `${userId}.${tema}`
}
