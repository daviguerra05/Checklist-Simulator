import type { SVGProps } from 'react'

const ENTRELINHA = 3.9

type Props = Omit<SVGProps<SVGTextElement>, 'y'> & {
  texto: string
  y: number
  quebrar: boolean
  /** Com duas linhas, mantém a última no lugar em vez de centrar as duas. */
  paraCima?: boolean
}

/** Texto gravado no painel, em uma linha ou em duas de tamanho parecido. */
export function Texto({ texto, y, quebrar, paraCima = false, ...props }: Props) {
  const linhas = quebrar ? partir(texto) : [texto]
  const inicio = y - (linhas.length - 1) * ENTRELINHA * (paraCima ? 1 : 0.5)
  return (
    <text {...props}>
      {linhas.map((linha, i) => (
        <tspan key={linha} x={props.x ?? 0} y={inicio + i * ENTRELINHA}>
          {linha}
        </tspan>
      ))}
    </text>
  )
}

function partir(texto: string): readonly string[] {
  const meio = texto.length / 2
  const espacos = [...texto].flatMap((letra, i) => (letra === ' ' ? [i] : []))
  const corte = espacos.sort((a, b) => Math.abs(a - meio) - Math.abs(b - meio))[0]
  return corte === undefined ? [texto] : [texto.slice(0, corte), texto.slice(corte + 1)]
}
