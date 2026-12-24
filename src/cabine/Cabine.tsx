import { type CSSProperties, useEffect, useState } from 'react'
import type { Painel } from '../../cabine/esquema'
import './cabine.css'
import { PainelDaCabine } from './PainelDaCabine'

type Props = {
  paineis: readonly Painel[]
  posicoes: Readonly<Record<string, string>>
  aoMover: (controle: string, posicao: string) => void
  aoConferir?: (controle: string) => void
  /** Só na Demonstração: ilumina o controle e amplia o painel dele. */
  destaque?: string | null
}

/** Trecho da cabine que aparece, na escala dos JSON de painel. O lado direito não tem controles. */
const VISTA = { x: -20, y: 365, largura: 1100, altura: 1560 }
const MARGEM = 10
const AMPLIACAO_MAXIMA = 8.5

export function Cabine({ paineis, posicoes, aoMover, aoConferir, destaque }: Props) {
  const [ampliado, setAmpliado] = useState<string | null>(null)
  const painel =
    paineis.find((p) => p.controles.some((c) => c.id === destaque)) ??
    paineis.find((p) => p.id === ampliado)

  useEffect(() => {
    const fechar = (e: KeyboardEvent) => e.key === 'Escape' && setAmpliado(null)
    window.addEventListener('keydown', fechar)
    return () => window.removeEventListener('keydown', fechar)
  }, [])

  return (
    <svg
      className="cabine"
      data-testid="cabine"
      viewBox={`${VISTA.x} ${VISTA.y} ${VISTA.largura} ${VISTA.altura}`}
    >
      <g onClick={() => setAmpliado(null)}>
        <Fundo />
      </g>
      {paineis.map((p) => (
        <g key={p.id} transform={`translate(${p.x} ${p.y})`}>
          <g className="miniatura">
            <PainelDaCabine painel={p} posicoes={posicoes} aoMover={aoMover} />
          </g>
          <rect
            className="abrir"
            role="button"
            aria-label={`Ampliar ${p.nome}`}
            data-painel={p.id}
            width={p.largura}
            height={p.altura}
            rx="3"
            onClick={() => setAmpliado(p.id)}
          />
        </g>
      ))}
      {painel && (
        <g key={painel.id} className="ampliado" data-testid="ampliado" style={ampliar(painel)}>
          <PainelDaCabine
            painel={painel}
            posicoes={posicoes}
            aoMover={aoMover}
            aoConferir={aoConferir}
            destaque={destaque}
          />
        </g>
      )}
    </svg>
  )
}

/** O painel cresce a partir do próprio lugar, só o bastante deslocado para caber na vista. */
function ampliar({ x, y, largura, altura }: Painel): CSSProperties {
  const escala = Math.min(
    (VISTA.largura - 2 * MARGEM) / largura,
    (VISTA.altura - 2 * MARGEM) / altura,
    AMPLIACAO_MAXIMA,
  )
  const encaixar = (centro: number, tamanho: number, inicio: number, total: number) => {
    const ideal = centro - tamanho / 2
    return Math.min(Math.max(ideal, inicio + MARGEM), inicio + total - MARGEM - tamanho)
  }
  const ax = encaixar(x + largura / 2, largura * escala, VISTA.x, VISTA.largura)
  const ay = encaixar(y + altura / 2, altura * escala, VISTA.y, VISTA.altura)
  return {
    '--de': `translate(${x}px, ${y}px)`,
    transform: `translate(${ax}px, ${ay}px) scale(${escala})`,
  } as CSSProperties
}

/** Contorno da cabine, só para situar os painéis. */
function Fundo() {
  return (
    <>
      <rect
        className="vazio"
        x={VISTA.x}
        y={VISTA.y}
        width={VISTA.largura}
        height={VISTA.altura}
      />
      <rect className="corpo" x="640" y="368" width="220" height="80" rx="10" />
      <path
        className="corpo"
        d="M15 1006 V915 L240 645 L545 632 L620 576 H880 L955 632 L1260 645 L1486 915 V1006 Z"
      />
      <path className="corpo" d="M652 1006 H850 L836 1120 V1332 H664 V1120 Z" />
      <path className="corpo" d="M20 1912 V1500 L62 1180 H226 V1912 Z" />
      {[
        [306, 'PFD'],
        [607, 'MFD'],
        [909, 'PFD'],
      ].map(([x, nome]) => (
        <g key={x} transform={`translate(${x} 683)`}>
          <rect className="tela-apagada" width="290" height="206" rx="6" />
          <text x="145" y="110">
            {nome}
          </text>
        </g>
      ))}
    </>
  )
}
