import type { Painel } from '../../cabine/esquema'
import { ControleDaCabine } from './ControleDaCabine'
import './painel.css'

/** Painel mais largo que isto teria texto miúdo ao ser ampliado: os controles crescem junto. */
const LARGURA_PADRAO = 160

type Props = {
  painel: Painel
  posicoes: Readonly<Record<string, string>>
  aoMover: (controle: string, posicao: string) => void
  aoConferir?: ((controle: string) => void) | undefined
  destaque?: string | null | undefined
}

/** Um painel plano, com o canto na origem. Não sabe onde está na cabine nem de câmera. */
export function PainelDaCabine({ painel, posicoes, aoMover, aoConferir, destaque }: Props) {
  const { largura, altura, secoes = [], controles } = painel
  const x = (porcento: number) => (porcento / 100) * largura
  const y = (porcento: number) => (porcento / 100) * altura
  const escala = Math.max(1, largura / LARGURA_PADRAO)

  return (
    <g className="painel">
      <rect className="chapa" width={largura} height={altura} rx="3" />
      {secoes.map((s) => {
        const meia = x(s.largura) / 2
        const texto = s.titulo.length * 1.25 + 1.5
        return (
          <g key={s.titulo} transform={`translate(${x(s.x)} ${y(s.y)})`}>
            <path className="filete" d={`M${-meia} 0 H${-texto} M${texto} 0 H${meia}`} />
            <text className="titulo">{s.titulo}</text>
          </g>
        )
      })}
      {controles.map((c) => (
        <g key={c.id} transform={`translate(${x(c.x)} ${y(c.y)}) scale(${escala})`}>
          {c.id === destaque && <circle className="destaque" data-testid="destaque" r="17" />}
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
