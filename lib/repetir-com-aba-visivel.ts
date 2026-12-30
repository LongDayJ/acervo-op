/**
 * setInterval que para com a aba escondida e busca na hora quando ela volta.
 * Devolve a funcao de limpeza para o useEffect.
 */
export function repetirComAbaVisivel(tarefa: () => void, intervaloMs: number): () => void {
  let timer: ReturnType<typeof setInterval> | undefined

  const parar = () => {
    clearInterval(timer)
    timer = undefined
  }
  const iniciar = () => {
    parar()
    timer = setInterval(tarefa, intervaloMs)
  }
  const aoMudar = () => {
    if (document.hidden) return parar()
    tarefa()
    iniciar()
  }

  if (!document.hidden) iniciar()
  document.addEventListener('visibilitychange', aoMudar)
  return () => {
    parar()
    document.removeEventListener('visibilitychange', aoMudar)
  }
}
