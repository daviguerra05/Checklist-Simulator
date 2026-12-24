import type { ReactNode } from 'react'

type Props = {
  nome: string
  desabilitado?: boolean
  aoClicar: () => void
  aoClicarDireito?: () => void
  children: ReactNode
}

/** Controle da moldura. Enter é sempre a tecla ENT do MFD; no foco, quem aciona é o espaço. */
export function Botao({ nome, desabilitado = false, aoClicar, aoClicarDireito, children }: Props) {
  return (
    <g
      role="button"
      aria-label={nome}
      aria-disabled={desabilitado}
      tabIndex={0}
      className="botao"
      onClick={(e) => {
        // No toque não há botão direito: a metade direita do knob faz o papel dele.
        const { pointerType } = e.nativeEvent as PointerEvent
        const caixa = e.currentTarget.getBoundingClientRect()
        const direita = e.clientX > caixa.left + caixa.width / 2
        if (aoClicarDireito && pointerType === 'touch' && direita) aoClicarDireito()
        else aoClicar()
      }}
      onContextMenu={(e) => {
        e.preventDefault()
        aoClicarDireito?.()
      }}
      onKeyDown={(e) => {
        if (e.key !== ' ') return
        e.preventDefault()
        aoClicar()
      }}
    >
      {children}
    </g>
  )
}
