import type { MouseEvent, PointerEvent } from 'react'
import type { Controle } from '../../cabine/esquema'
import { vizinha } from './mover'

export type PropsDoControle = {
  controle: Controle
  posicao: string
  aoMover: (posicao: string) => void
}

/**
 * O botão esquerdo do mouse volta uma posição e o direito avança: esquerda e direita, como a mão.
 * Posição com mola só dura enquanto o botão do mouse está apertado.
 */
export function apertar({ controle, posicao, aoMover }: PropsDoControle) {
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.button !== 0 && e.button !== 2) return
      const nova = vizinha(controle, posicao, e.button === 0 ? -1 : 1)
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
