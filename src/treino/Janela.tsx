import { type ReactNode, useEffect, useRef } from 'react'

type Props = { titulo: string; aoFechar: () => void; children: ReactNode }

export function Janela({ titulo, aoFechar, children }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const elemento = dialogo.current
    elemento?.showModal()
    return () => elemento?.close()
  }, [])

  return (
    <dialog
      ref={dialogo}
      className="janela"
      aria-label={titulo}
      onCancel={(e) => {
        e.preventDefault()
        aoFechar()
      }}
    >
      <h2>{titulo}</h2>
      {children}
    </dialog>
  )
}
