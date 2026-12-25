import type { FaseDaTela } from './useEnergizacao'
import './telas.css'

/**
 * PFD desenhado, sem valores de voo. Ligando: figura 1-18 do guia Garmin 190-00728-04, p. 26, com as
 * janelas em X e "AHRS ALIGN: Keep Wings Level". Medidas de 290 x 206, como na cabine.
 */
export function Pfd({ fase, numero }: { fase: FaseDaTela; numero: 1 | 2 }) {
  return (
    <g className="pfd" data-testid={`pfd-${numero}`} data-fase={fase}>
      <rect className="fundo-da-tela" width="290" height="206" rx="6" />
      {fase === 'apagada' && (
        <text className="apagado" x="145" y="110">
          PFD
        </text>
      )}
      {fase === 'ligando' && (
        <g className="acende">
          <rect className="barra" x="4" y="4" width="282" height="20" />
          <Falha x={34} y={44} largura={26} altura={96} texto="AIRSPEED FAIL" />
          <Falha x={226} y={44} largura={26} altura={96} texto="ALTITUDE FAIL" />
          <path className="arco" d="M95 62 A56 56 0 0 1 195 62" />
          <text className="alinhando" x="145" y="86">
            AHRS ALIGN:
          </text>
          <text className="alinhando" x="145" y="102">
            Keep Wings Level
          </text>
          <text className="alinhando" x="145" y="128">
            HDG
          </text>
          <Rosa />
        </g>
      )}
      {fase === 'ligada' && (
        <g>
          <rect className="ceu" x="4" y="24" width="282" height="80" />
          <rect className="terra" x="4" y="104" width="282" height="98" />
          <rect className="barra" x="4" y="4" width="282" height="20" />
          <line className="horizonte" x1="4" x2="286" y1="104" y2="104" />
          {[-24, -12, 12, 24].map((d) => (
            <line key={d} className="horizonte" x1={d % 24 ? 133 : 125} x2={d % 24 ? 157 : 165} y1={104 + d} y2={104 + d} />
          ))}
          <path className="arco" d="M95 62 A56 56 0 0 1 195 62" />
          <path className="simbolo" d="M108 116 L145 104 L182 116 L145 109 Z" />
          <rect className="fita" x="34" y="44" width="26" height="96" />
          <rect className="fita" x="226" y="44" width="26" height="96" />
          <Rosa />
        </g>
      )}
    </g>
  )
}

function Rosa() {
  return (
    <g transform="translate(145 168)">
      <circle className="rosa" r="32" />
      {Array.from({ length: 12 }, (_, i) => (
        <line key={i} className="horizonte" y1="-32" y2="-26" transform={`rotate(${i * 30})`} />
      ))}
      <path className="simbolo" d="M0 -9 L4 6 H-4 Z" />
    </g>
  )
}

type PropsDaFalha = { x: number; y: number; largura: number; altura: number; texto: string }

function Falha({ x, y, largura, altura, texto }: PropsDaFalha) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect className="fita" width={largura} height={altura} />
      <path className="falha" d={`M0 0 L${largura} ${altura} M${largura} 0 L0 ${altura}`} />
      <text className="alinhando" transform={`translate(${largura / 2} ${altura / 2}) rotate(90)`}>
        {texto}
      </text>
    </g>
  )
}
