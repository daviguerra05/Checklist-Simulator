import { useState } from 'react'
import { apertar, type PropsDoControle } from './apertar'
import { TeclaQuadrada } from './Botao'

/** A capa abre, e só depois o botão entra. */
export function BotaoProtegido(props: PropsDoControle) {
  const [levantada, setLevantada] = useState(false)
  const dentro = props.posicao === props.controle.posicoes[1]
  // Com o botão apertado, a capa não tem como fechar.
  const aberta = levantada || dentro

  return (
    <>
      <g className="acionavel" data-testid="botao" {...apertar(props)}>
        <TeclaQuadrada dentro={dentro} />
      </g>
      <g
        className="acionavel capa"
        data-testid="capa"
        data-aberta={aberta}
        onClick={() => setLevantada(!aberta || dentro)}
      >
        <path
          fillRule="evenodd"
          d="M-9.5 -9.5 h19 v19 h-4 v2.5 h-11 v-2.5 h-4 z
             M-7.5 -7.5 v6.5 h6.5 v-6.5 z M1 -7.5 v6.5 h6.5 v-6.5 z
             M-7.5 1 v6.5 h6.5 v-6.5 z M1 1 v6.5 h6.5 v-6.5 z"
        />
        <rect className="alvo" x="-9.5" y="-9.5" width="19" height="21.5" />
      </g>
    </>
  )
}
