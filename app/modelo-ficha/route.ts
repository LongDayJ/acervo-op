import { readFile } from 'node:fs/promises'
import path from 'node:path'

/**
 * Ficha editável em branco (por Kyuu), usada pelo botão de imprimir.
 * Fica fora de public/ de propósito: arquivo estático não passa pelo middleware, e esta rota exige login.
 */
export async function GET(): Promise<Response> {
  const pdf = await readFile(path.join(process.cwd(), 'modelos', 'ficha-editavel-kyuu.pdf'))
  return new Response(new Uint8Array(pdf), {
    headers: { 'Content-Type': 'application/pdf', 'Cache-Control': 'private, max-age=86400' },
  })
}
