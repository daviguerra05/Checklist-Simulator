import { apertar, type PropsDoControle } from './apertar'
import { Texto } from './Texto'

/** A haste inclina. */
export function Chave(props: PropsDoControle) {
  const { posicoes, eixo, marcas } = props.controle
  const deitada = eixo === 'horizontal'
  const esquerda = marcas === 'esquerda'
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
        p === 'NEUTRO' || marcas === 'nenhuma' ? null : (
          <Texto
            key={p}
            texto={p}
            quebrar={p.length > 10}
            className={`marca ${deitada ? 'centro' : esquerda ? 'fim' : ''}`}
            x={deitada ? inclinacao(i) * 13 : esquerda ? -9 : 9}
            y={deitada ? -7.5 : inclinacao(i) * 6}
          />
        ),
      )}
    </>
  )
}
