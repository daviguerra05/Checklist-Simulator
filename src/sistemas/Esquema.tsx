import type { Sistema } from './sistemas'
import type { Nos } from './tipos'

type Props = {
  sistema: Sistema
  nos: Nos
  mudaram: readonly string[]
  /** Baterias ligadas direto na EMERGENCY BUS. */
  emergencia: boolean
}

/** Verde: com energia, fluxo ou pressão. Branco: sem. É a convenção dos sinóticos do G1000. */
export function Esquema({ sistema, ...resto }: Props) {
  const Desenho = DESENHOS[sistema]
  return (
    <svg className="esquema" viewBox="0 1 300 167">
      <Desenho {...resto} />
    </svg>
  )
}

type PropsDoDesenho = Omit<Props, 'sistema'>

type PropsDaCaixa = Omit<PropsDoDesenho, 'emergencia'> & {
  nome: string
  x: number
  y: number
  largura?: number
  redondo?: boolean
}

function Caixa({ nos, mudaram, nome, x, y, largura = 64, redondo }: PropsDaCaixa) {
  const no = nos[nome]!
  return (
    <g
      transform={`translate(${x} ${y})`}
      data-no={nome}
      data-ativo={no.ativo}
      data-mudou={mudaram.includes(nome)}
    >
      <rect className="caixa-do-no" x={-largura / 2} y="-13" width={largura} height="26" rx={redondo ? 12 : 3} />
      <text y="-5.5">{nome}</text>
      <text className="valor" y="5.5">
        {no.valor}
      </text>
    </g>
  )
}

function Linha({ d, ativa }: { d: string; ativa: boolean }) {
  return <path className="ligacao" data-ativo={ativa} d={d} />
}

/** Desenho próprio, com a topologia das figuras do POH-2761, 6-04-40. */
function Eletrico(props: PropsDoDesenho) {
  const { nos, emergencia } = props
  const v = (nome: string) => nos[nome]!.valor
  const viva = (nome: string) => v(nome) !== 'sem energia'
  const ligada = (nome: string) => nos[nome]!.ativo
  const geradoresSeparados = ligada('GEN 1') && ligada('GEN 2')
  // Com os dois geradores, a CENTRAL BUS fica com um deles e a outra bus tie permanece aberta.
  const tie1 = viva('DC BUS 1') && viva('CENTRAL BUS') && !geradoresSeparados
  const tie2 = viva('DC BUS 2') && viva('CENTRAL BUS')
  const ebc1 = viva('DC BUS 1') && viva('EMER BUS') && !emergencia
  return (
    <>
      <Linha d="M35 58 H100" ativa={ligada('GEN 1')} />
      <Linha d="M265 58 H200" ativa={ligada('GEN 2')} />
      <Linha d="M150 16 V58" ativa={ligada('GPU')} />
      <Linha d="M100 58 H150" ativa={tie1} />
      <Linha d="M150 58 H200" ativa={tie2} />
      <Linha d="M200 58 V16 H240" ativa={viva('SHED BUS')} />
      <Linha d="M92 58 V106" ativa={ebc1} />
      <Linha d="M100 106 H190" ativa={emergencia} />
      <Linha d="M92 106 V152" ativa={ligada('BATT 1')} />
      <Linha d="M190 106 V72 H158 V58" ativa={ligada('BATT 2')} />
      <Linha d="M30 152 H92" ativa />
      <Linha d="M190 106 V152 H265" ativa />
      <Caixa {...props} nome="GEN 1" x={29} y={58} largura={54} redondo />
      <Caixa {...props} nome="GEN 2" x={271} y={58} largura={54} redondo />
      <Caixa {...props} nome="GPU" x={150} y={16} largura={58} />
      <Caixa {...props} nome="SHED BUS" x={252} y={16} largura={66} />
      <Caixa {...props} nome="DC BUS 1" x={88} y={58} largura={56} />
      <Caixa {...props} nome="CENTRAL BUS" x={150} y={58} largura={62} />
      <Caixa {...props} nome="DC BUS 2" x={212} y={58} largura={56} />
      <Caixa {...props} nome="EMER BUS" x={92} y={106} />
      <Caixa {...props} nome="HOT BUS 2" x={190} y={106} />
      <Caixa {...props} nome="HOT BUS 1" x={92} y={152} />
      <Caixa {...props} nome="BATT 1" x={29} y={152} largura={54} />
      <Caixa {...props} nome="BATT 2" x={262} y={152} largura={54} />
    </>
  )
}

/** Topologia do POH-2761, 6-02-10, p. 2, e 6-02-15, p. 7. */
function Pneumatico(props: PropsDoDesenho) {
  const { nos } = props
  const [a, b] = [nos['PRSOV 1']!.ativo, nos['PRSOV 2']!.ativo]
  const ram = nos['RAM AIR']!.ativo
  const linha = a || b
  return (
    <>
      <Linha d="M42 148 V104 H110 V20" ativa={a} />
      <Linha d="M258 148 V104 H190 V20" ativa={b} />
      <Linha d="M110 62 H190" ativa={linha} />
      <Linha d="M110 62 V20" ativa={linha || ram} />
      <Linha d="M190 62 V20" ativa={linha || ram} />
      <Linha d="M150 104 V62" ativa={ram} />
      <Caixa {...props} nome="COCKPIT" x={104} y={20} largura={70} />
      <Caixa {...props} nome="CABIN" x={196} y={20} largura={70} />
      <Caixa {...props} nome="RAM AIR" x={150} y={104} largura={52} />
      <Caixa {...props} nome="PRSOV 1" x={42} y={104} largura={70} />
      <Caixa {...props} nome="PRSOV 2" x={258} y={104} largura={70} />
      <Caixa {...props} nome="ENGINE 1" x={42} y={152} redondo />
      <Caixa {...props} nome="ENGINE 2" x={258} y={152} redondo />
      <Caixa {...props} nome="OUTFLOW VALVE" x={150} y={152} largura={84} />
    </>
  )
}

/** Topologia do guia Garmin 190-00728-04, p. 111. */
function Combustivel(props: PropsDoDesenho) {
  const { nos } = props
  const alimenta = (m: 1 | 2) => nos[`SOV ${m}`]!.ativo && nos[`ENGINE ${m}`]!.ativo
  return (
    <>
      <path className="tanque" d="M12 6 H112 V40 H12 Z M188 6 H288 V40 H188 Z" />
      <text x="62" y="23">TANK 1</text>
      <text x="238" y="23">TANK 2</text>
      <Linha d="M112 23 H188" ativa={nos.XFR!.ativo} />
      <Linha d="M62 40 V152" ativa={alimenta(1)} />
      <Linha d="M238 40 V152" ativa={alimenta(2)} />
      <Caixa {...props} nome="XFR" x={150} y={23} largura={54} />
      {([1, 2] as const).map((m) => (
        <g key={m}>
          <Caixa {...props} nome={`PUMP ${m}`} x={m === 1 ? 62 : 238} y={66} largura={66} />
          <Caixa {...props} nome={`SOV ${m}`} x={m === 1 ? 62 : 238} y={108} />
          <Caixa {...props} nome={`ENGINE ${m}`} x={m === 1 ? 62 : 238} y={152} redondo />
        </g>
      ))}
    </>
  )
}

function Gelo(props: PropsDoDesenho) {
  return (
    <>
      <path
        className="silhueta"
        d="M150 2 C164 2 170 24 170 46 V66 L286 92 V108 L170 108 V130 L162 152 L200 160 V168 H100 V160 L138 152 L130 130 V108 L14 108 V92 L130 66 V46 C130 24 136 2 150 2 Z"
      />
      <Caixa {...props} nome="WSHLD 1" x={92} y={20} largura={78} />
      <Caixa {...props} nome="WSHLD 2" x={208} y={20} largura={78} />
      <Caixa {...props} nome="ADS/AOA" x={150} y={50} largura={66} />
      <Caixa {...props} nome="WINGSTAB" x={150} y={88} largura={78} />
      <Caixa {...props} nome="ENG 1" x={92} y={130} largura={80} />
      <Caixa {...props} nome="ENG 2" x={208} y={130} largura={80} />
    </>
  )
}

/** POH-2761, 6-10-10, p. 2, sem o ramo do spoiler. */
function Hidraulico(props: PropsDoDesenho) {
  const { nos } = props
  const pressao = nos['HYD PUMP']!.ativo
  return (
    <>
      <Linha d="M56 85 H150" ativa={pressao} />
      <Linha d="M150 30 V140" ativa={pressao} />
      <Linha d="M150 30 H230" ativa={pressao} />
      <Linha d="M150 85 H230" ativa={pressao} />
      <Linha d="M150 140 H230" ativa={pressao} />
      <Caixa {...props} nome="HYD PUMP" x={52} y={85} largura={76} />
      <Caixa {...props} nome="LANDING GEAR" x={232} y={30} largura={92} />
      <Caixa {...props} nome="MAIN BRAKE" x={232} y={85} largura={92} />
      <Caixa {...props} nome="EMER/PRKG BRAKE" x={232} y={140} largura={92} />
    </>
  )
}

const DESENHOS: Record<Sistema, (props: PropsDoDesenho) => React.ReactNode> = {
  eletrico: Eletrico,
  pneumatico: Pneumatico,
  combustivel: Combustivel,
  gelo: Gelo,
  hidraulico: Hidraulico,
}
