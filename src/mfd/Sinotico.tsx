import type { Sinotico as Nome } from '../motor/tipos'
import './sinotico.css'

// Telas estáticas, só com o que os checklists pedem para ler. Nada aqui é simulado.

/** Combustível igual nos dois lados: valores da figura 3-18 do guia Garmin 190-00728-04, p. 111. */
const COMBUSTIVEL = { esquerdo: 500, direito: 500 }

/**
 * Valor de exemplo na faixa normal, em verde: 1590 psi ou mais
 * (guia Garmin 190-00728-04; POH-2761-24, tabela de indicações do oxigênio).
 */
const OXIGENIO = 1700
/** Limites das faixas e topo da escala desenhada. */
const OXY = { amarelo: 730, normal: 1590, topo: 2000 }

export function Sinotico({ qual }: { qual: Nome }) {
  return (
    <section className="sinotico" data-testid="sinotico">
      {qual === 'FUEL' && <Fuel />}
      {qual === 'ELEC' && <Elec />}
      {qual === 'STATUS' && <Status />}
    </section>
  )
}

function Fuel() {
  const { esquerdo, direito } = COMBUSTIVEL
  return (
    <svg viewBox="0 0 400 260">
      <path className="aviao" d="M160 2 V70 L20 90 V180 H165 L185 256 H215 L235 180 H380 V90 L240 70 V2 Z" />
      <rect className="caixa-total" x="158" y="14" width="84" height="44" rx="5" />
      <text x="200" y="27">
        TOTAL
      </text>
      <Valor x={200} y={48} valor={esquerdo + direito} unidade="KG" />
      {[
        { x: 90, valor: esquerdo },
        { x: 310, valor: direito },
      ].map(({ x, valor }) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <Escala altura={64} y={90} fracao={0.8} baixo={0.12} />
          <Valor x={0} y={172} valor={valor} unidade="KG" />
        </g>
      ))}
    </svg>
  )
}

/** Tensão da figura 3-15 do guia Garmin, p. 107. Acima do mínimo de 23,8 V do AFM (3-01, p. 9). */
const BATERIA = '28.0'

function Elec() {
  return (
    <svg viewBox="0 0 400 260">
      {[
        { x: 120, nome: 'BATT 1' },
        { x: 280, nome: 'BATT 2' },
      ].map(({ x, nome }) => (
        <g key={nome} transform={`translate(${x} 0)`}>
          <path className="bateria" d="M-42 90 H42 V160 H-42 Z M-28 90 V82 H-14 V90 M14 90 V82 H28 V90" />
          <text y="114">{nome}</text>
          <Valor x={0} y={140} valor={BATERIA} unidade="V" />
        </g>
      ))}
    </svg>
  )
}

function Status() {
  return (
    <svg viewBox="0 0 400 260">
      <text x="60" y="16">
        OXY
      </text>
      <g transform="translate(60 0)">
        <Escala
          altura={150}
          y={34}
          fracao={OXIGENIO / OXY.topo}
          baixo={OXY.amarelo / OXY.topo}
          meio={OXY.normal / OXY.topo}
        />
      </g>
      <g data-testid="oxy" data-cor="verde">
        <Valor x={60} y={206} valor={OXIGENIO} unidade="PSI" />
      </g>

      <line className="divisa" x1="125" x2="125" y1="0" y2="260" />
      <text className="inicio" x="135" y="16">
        DOORS
      </text>
      {/* Porta aberta apareceria colorida no avião e pelo nome ao lado. Todas estão fechadas. */}
      <path
        className="aviao"
        d="M262 20 C274 20 281 42 281 66 V104 L384 122 V142 L281 146 V166 L272 206 L306 226 V238 L262 232 L218 238 V226 L252 206 L243 166 V146 L140 142 V122 L243 104 V66 C243 42 250 20 262 20 Z"
      />
      <path className="parabrisa" d="M251 54 Q262 44 273 54 L270 64 Q262 59 254 64 Z" />
    </svg>
  )
}

function Valor(props: { x: number; y: number; valor: number | string; unidade: string }) {
  return (
    <text x={props.x} y={props.y}>
      <tspan className="normal">{props.valor}</tspan> {props.unidade}
    </text>
  )
}

type PropsDaEscala = {
  y: number
  altura: number
  /** Onde está o ponteiro, de 0 (embaixo) a 1. */
  fracao: number
  /** Até onde vai a faixa amarela. */
  baixo: number
  /** Marca onde começa a faixa normal. */
  meio?: number
}

function Escala({ y, altura, fracao, baixo, meio }: PropsDaEscala) {
  const em = (f: number) => y + altura * (1 - f)
  return (
    <>
      <line className="escala" y1={em(1)} y2={em(baixo)} />
      <line className="escala amarela" y1={em(baixo)} y2={em(0)} />
      {[1, meio, baixo, 0].map(
        (f) => f !== undefined && <line key={f} className="escala" x2="-6" y1={em(f)} y2={em(f)} />,
      )}
      <path className="ponteiro" transform={`translate(-3 ${em(fracao)})`} d="M0 0 l-10 -5 v10 z" />
    </>
  )
}
