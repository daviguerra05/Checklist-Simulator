import { apertar, type PropsDoControle } from './apertar'

/** Entra e sai. O que não trava é pequeno e redondo. */
export function Botao(props: PropsDoControle) {
  const dentro = props.posicao === props.controle.posicoes[1]

  if (props.controle.mola) {
    return (
      <g className="acionavel" {...apertar(props)}>
        <circle className="alvo" r="6" />
        <circle className="aro" r="4" />
        <circle className="tecla-redonda" r="3.2" data-dentro={dentro} />
      </g>
    )
  }
  return (
    <g className="acionavel" {...apertar(props)}>
      <TeclaQuadrada dentro={dentro} />
    </g>
  )
}

/** A barra branca acende fora da posição normal (SOP-4590, 2-00, p. 7). */
export function TeclaQuadrada({ dentro }: { dentro: boolean }) {
  return (
    <>
      <rect className="moldura" x="-9" y="-9" width="18" height="18" rx="2" />
      <g className="tecla-quadrada" data-dentro={dentro}>
        <rect x="-7.6" y="-7.6" width="15.2" height="15.2" rx="1.2" />
        <rect className="barra" data-testid="barra" x="-4.5" y="-1" width="9" height="2" rx="0.4" />
      </g>
    </>
  )
}
