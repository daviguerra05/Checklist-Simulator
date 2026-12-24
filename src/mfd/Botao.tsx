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
      onClick={aoClicar}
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
