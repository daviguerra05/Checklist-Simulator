import { apertar, type PropsDoControle } from './apertar'

/** A haste inclina. */
export function Chave(props: PropsDoControle) {
  const { posicoes, eixo } = props.controle
  const deitada = eixo === 'horizontal'
  const inclinacao = (i: number) => (i / (posicoes.length - 1)) * 2 - 1
  const atual = inclinacao(posicoes.indexOf(props.posicao))

  return (
    <>
      <g className="acionavel" {...apertar(props)}>
        <circle className="alvo" r="11" />
        <g transform={deitada ? 'rotate(-90)' : undefined}>
          <circle className="aro" r="6" />
          <circle className="furo" r="3.6" />
          <rect
            className="haste"
            x="-1.6"
            width="3.2"
            height="8"
            style={{ transform: `scaleY(${atual})` }}
          />
          <circle className="ponta" r="2.9" style={{ transform: `translateY(${atual * 8}px)` }} />
        </g>
      </g>
      {posicoes.map((p, i) =>
        p === 'NEUTRO' ? null : (
          <text
            key={p}
            className={deitada ? 'marca centro' : 'marca'}
            x={deitada ? inclinacao(i) * 13 : 9}
            y={deitada ? -7.5 : inclinacao(i) * 6}
          >
            {p}
          </text>
        ),
      )}
    </>
  )
}
