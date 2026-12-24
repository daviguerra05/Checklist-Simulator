import { apertar, type PropsDoControle } from './apertar'
import { anguloDoKnob } from './mover'
import { Texto } from './Texto'

const RAIO_DA_MARCA = 9.6

/** Gira entre as marcas. */
export function Knob(props: PropsDoControle) {
  const { controle, posicao } = props
  const { posicoes, marcas } = controle
  const angulo = anguloDoKnob(controle, posicoes.indexOf(posicao))

  return (
    <>
      {(marcas === 'nenhuma' ? [] : posicoes).map((p, i) => {
        const a = anguloDoKnob(controle, i)
        const x = Math.sin((a * Math.PI) / 180)
        const y = -Math.cos((a * Math.PI) / 180)
        const lado = Math.abs(x) < 0.1 || posicoes.length === 2 ? 'centro' : x < 0 ? 'fim' : ''
        return (
          <g key={p}>
            <circle className="ponto" cx={x * RAIO_DA_MARCA} cy={y * RAIO_DA_MARCA} r="0.8" />
            {p !== 'NEUTRO' && (
              <Texto
                className={`marca ${lado}`}
                texto={p}
                quebrar={lado !== 'centro' && p.indexOf(' ') > 1}
                x={x * 11.6}
                y={y * 12.4}
              />
            )}
          </g>
        )
      })}
      <g className="acionavel" {...apertar(props)}>
        <circle className="alvo" r="9" />
        <g className="giro" style={{ transform: `rotate(${angulo}deg)` }}>
          <circle className="saia" r="7.6" />
          <path className="pega" d="M-2.6 -7 h5.2 l1 11 a3.6 3.6 0 0 1 -7.2 0 z" />
          <line className="indice" y1="-6.4" y2="0" />
        </g>
      </g>
    </>
  )
}
