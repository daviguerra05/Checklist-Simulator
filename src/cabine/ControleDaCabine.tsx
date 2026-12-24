import type { ReactNode } from 'react'
import type { Controle } from '../../cabine/esquema'
import { Alavanca } from './Alavanca'
import { Botao } from './Botao'
import { BotaoProtegido } from './BotaoProtegido'
import { Chave } from './Chave'
import type { PropsDoControle } from './apertar'
import './controles.css'
import { Knob } from './Knob'
import { Punho } from './Punho'
import { Texto } from './Texto'

type Props = PropsDoControle & {
  /** Curso da alavanca, já na escala do desenho. */
  curso?: number
  /** Clique no nome: o usuário conferiu, sem mover. */
  aoConferir?: (() => void) | undefined
}

/** Um controle da cabine, centrado na origem. A escala é a do painel: 1500 na largura da cabine. */
export function ControleDaCabine({ curso = 0, aoConferir, ...props }: Props) {
  const { controle, posicao } = props
  return (
    <g className="controle" data-controle={controle.id} data-posicao={posicao}>
      {/* O nome fica por baixo: a capa aberta de um botão protegido passa por cima dele. */}
      <Texto
        className="nome"
        texto={controle.nome}
        quebrar={controle.tipo === 'botao' && !!controle.mola}
        paraCima
        y={alturaDoNome(controle, curso)}
        {...(aoConferir && {
          role: 'button',
          'aria-label': `Conferir ${controle.nome}`,
          onClick: aoConferir,
        })}
      />
      {desenhar(props, curso)}
    </g>
  )
}

function desenhar(props: PropsDoControle, curso: number): ReactNode {
  switch (props.controle.tipo) {
    case 'chave':
      return <Chave {...props} />
    case 'knob':
      return <Knob {...props} />
    case 'botao':
      return <Botao {...props} />
    case 'botao-protegido':
      return <BotaoProtegido {...props} />
    case 'alavanca':
      return <Alavanca {...props} curso={curso} />
    case 'punho':
      return <Punho {...props} />
  }
}

function alturaDoNome({ tipo, mola, posicoes, forma, marcas }: Controle, curso: number): number {
  if (tipo === 'alavanca') return -curso / 2 - 12
  if (tipo === 'knob') return posicoes.length === 2 || marcas === 'nenhuma' ? -11.5 : -17
  if (tipo === 'punho') return forma === 'barra' ? -15 : -13
  if (tipo === 'botao' && mola) return -6.5
  return -12.5
}
