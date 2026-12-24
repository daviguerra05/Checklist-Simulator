/** Quanto a lista rola de uma vez: menos que uma tela, para nenhuma linha passar sem ser vista. */
const PASSO = 0.85

/**
 * Leva a lista em direção ao que está selecionado, no máximo um passo.
 * Devolve true quando já não havia o que rolar.
 */
export function aproximar(lista: HTMLElement): boolean {
  const falta = distancia(lista)
  if (Math.abs(falta) < 2) return true
  const limite = lista.clientHeight * PASSO
  lista.scrollTop += Math.min(Math.max(falta, -limite), limite)
  return false
}

function distancia(lista: HTMLElement): number {
  // No fim, mostra também o que vem depois do último item.
  if (lista.dataset['fim'] === 'true') {
    return lista.scrollHeight - lista.clientHeight - lista.scrollTop
  }
  const alvo = lista.querySelector('[data-selecionada=true]')?.getBoundingClientRect()
  if (!alvo) return 0
  const vista = lista.getBoundingClientRect()
  const folga = 3
  if (alvo.top < vista.top + folga) return alvo.top - vista.top - folga
  if (alvo.bottom > vista.bottom - folga) return alvo.bottom - vista.bottom + folga
  return 0
}
