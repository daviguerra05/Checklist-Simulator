import { type PointerEvent, useRef } from 'react'
import type { PropsDoControle } from './apertar'
import { lugarNoCurso } from './mover'

type Props = PropsDoControle & { curso: number }

/** Desliza entre as posições e encaixa na mais próxima. */
export function Alavanca({ controle, posicao, aoMover, curso }: Props) {
  const { posicoes, marcas } = controle
  const esquerda = marcas === 'esquerda'
  const trilho = useRef<SVGRectElement>(null)
  /** Distância entre o ponteiro e o centro da manopla no início do arrasto. */
  const pega = useRef<number | null>(null)
  const lugar = lugarNoCurso(controle, posicoes.indexOf(posicao), curso)

  /** Altura do ponteiro na escala do desenho, contada do meio do curso. */
  const altura = (e: PointerEvent) => {
    const caixa = trilho.current!.getBoundingClientRect()
    return ((e.clientY - caixa.top) / caixa.height - 0.5) * curso
  }

  const arrastar = (e: PointerEvent) => {
    if (pega.current === null) return
    const fracao = (altura(e) - pega.current) / curso + 0.5
    const indice = Math.round(fracao * (posicoes.length - 1))
    const nova = posicoes[Math.min(Math.max(indice, 0), posicoes.length - 1)]!
    if (nova !== posicao) aoMover(nova)
  }

  return (
    <>
      <rect
        ref={trilho}
        className="trilho"
        data-testid="trilho"
        x="-3"
        y={-curso / 2}
        width="6"
        height={curso}
      />
      {posicoes.map((p, i) => (
        <g key={p} transform={`translate(0 ${lugarNoCurso(controle, i, curso)})`}>
          <rect className="ponto" x={esquerda ? -13.5 : 10.5} y="-0.7" width="3" height="1.4" />
          <text className={esquerda ? 'marca fim' : 'marca'} x={esquerda ? -15 : 15}>
            {p}
          </text>
        </g>
      ))}
      <g
        className="acionavel manopla"
        data-testid="manopla"
        style={{ transform: `translateY(${lugar}px)` }}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          pega.current = altura(e) - lugar
        }}
        onPointerMove={arrastar}
        onPointerUp={() => (pega.current = null)}
        onPointerCancel={() => (pega.current = null)}
      >
        <rect x="-8.5" y="-6" width="17" height="12" rx="1.5" />
        <line x1="-8.5" x2="8.5" />
      </g>
    </>
  )
}
