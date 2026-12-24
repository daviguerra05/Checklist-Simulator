import type { MouseEvent, PointerEvent } from 'react'
import type { Controle } from '../../cabine/esquema'
import { vizinha } from './mover'

export type PropsDoControle = {
  controle: Controle
  posicao: string
  aoMover: (posicao: string) => void
}

/** No mouse, o botão diz o sentido. No toque, é o lado tocado: em cima ou embaixo, esquerda ou direita. */
function sentido(e: PointerEvent, { tipo, eixo }: Controle): 1 | -1 {
  if (e.pointerType === 'mouse') return e.button === 0 ? -1 : 1
  const caixa = e.currentTarget.getBoundingClientRect()
  const deitado = tipo === 'knob' || eixo === 'horizontal'
  const depoisDoMeio = deitado
    ? e.clientX > caixa.left + caixa.width / 2
    : e.clientY > caixa.top + caixa.height / 2
  return depoisDoMeio ? 1 : -1
}

/**
 * O botão esquerdo do mouse volta uma posição e o direito avança: esquerda e direita, como a mão.
 * Posição com mola só dura enquanto o botão do mouse está apertado.
 */
export function apertar({ controle, posicao, aoMover }: PropsDoControle) {
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.button !== 0 && e.button !== 2) return
      const nova = vizinha(controle, posicao, sentido(e, controle))
      if (nova === posicao) return
      aoMover(nova)

      const repouso = controle.mola?.[nova]
      if (!repouso) return
      const soltar = () => {
        window.removeEventListener('pointerup', soltar)
        window.removeEventListener('pointercancel', soltar)
        aoMover(repouso)
      }
      window.addEventListener('pointerup', soltar)
      window.addEventListener('pointercancel', soltar)
    },
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
  }
}
