import type { Painel } from '../../cabine/esquema'
import { ControleDaCabine } from './ControleDaCabine'
import './painel.css'

type Props = {
  painel: Painel
  posicoes: Readonly<Record<string, string>>
  aoMover: (controle: string, posicao: string) => void
  aoConferir?: ((controle: string) => void) | undefined
  destaque?: string | null | undefined
  /** Controles da próxima ação do checklist. */
  alvos?: readonly string[] | undefined
}

/** Um painel plano, com o canto na origem. Não sabe onde está na cabine nem de câmera. */
export function PainelDaCabine({ painel, posicoes, aoMover, aoConferir, destaque, alvos }: Props) {
  const { largura, altura, escala = 1, secoes = [], controles } = painel
  const x = (porcento: number) => (porcento / 100) * largura
  const y = (porcento: number) => (porcento / 100) * altura

  return (
    <g className="painel">
      <rect className="chapa" width={largura} height={altura} rx="3" />
      {secoes.map((s) => {
        const meia = x(s.largura) / 2
        const texto = (s.titulo.length * 1.25 + 1.5) * escala
        return (
          <g key={s.titulo} transform={`translate(${x(s.x)} ${y(s.y)})`}>
            <path className="filete" d={`M${-meia} 0 H${-texto} M${texto} 0 H${meia}`} />
            <text className="titulo" transform={`scale(${escala})`}>
              {s.titulo}
            </text>
          </g>
        )
      })}
      {controles.map((c) => (
        <g key={c.id} transform={`translate(${x(c.x)} ${y(c.y)}) scale(${escala})`}>
          {c.id === destaque && <circle className="destaque" data-testid="destaque" r="17" />}
          {alvos?.includes(c.id) && <circle className="proxima" data-testid="alvo" data-alvo={c.id} r="17" />}
          <ControleDaCabine
            controle={c}
            posicao={posicoes[c.id]!}
            curso={y(c.curso ?? 0) / escala}
            aoMover={(posicao) => aoMover(c.id, posicao)}
            aoConferir={aoConferir && (() => aoConferir(c.id))}
          />
        </g>
      ))}
    </g>
  )
}
