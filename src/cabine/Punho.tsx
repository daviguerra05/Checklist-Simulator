import { apertar, type PropsDoControle } from './apertar'

/** Puxa e empurra. Puxado, fica maior e com sombra; o de barra também gira 90° para travar. */
export function Punho(props: PropsDoControle) {
  const { posicoes, forma } = props.controle
  const puxado = props.posicao === posicoes[1]

  return (
    <g className="acionavel" {...apertar(props)}>
      <circle className="alvo" r="12" />
      <circle className="furo" r="5" />
      <g className="punho" data-forma={forma} data-puxado={puxado}>
        {forma === 'barra' ? (
          <rect x="-4" y="-11" width="8" height="22" rx="4" />
        ) : (
          <circle r="7.5" />
        )}
      </g>
    </g>
  )
}
