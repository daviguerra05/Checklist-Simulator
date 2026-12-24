import { type CSSProperties, type ReactNode, useEffect, useEffectEvent } from 'react'
import type { Painel } from '../../../cabine/esquema'
import { PainelDaCabine } from '../PainelDaCabine'

export type Direcao = 'principal' | 'console' | 'pedestal' | 'teto'

/**
 * Olhar do piloto no assento esquerdo. Medidas aproximadas, na escala dos JSON de painel:
 * o pôster não traz ângulos nem distâncias.
 */
type Olhar = {
  nome: string
  tecla: string
  /** Quanto a cabeça se desloca, a partir do encosto: direita, baixo e para trás. */
  olho: readonly [number, number, number]
  /** Graus para a esquerda e para baixo. */
  esquerda: number
  baixo: number
  /** Distância focal, em alturas da cena: maior aproxima. */
  foco: number
}

const OLHARES: Record<Direcao, Olhar> = {
  principal: {
    nome: 'Painel principal',
    tecla: 'ArrowRight',
    olho: [0, 0, 0],
    esquerda: -10,
    baixo: 15,
    foco: 1.05,
  },
  console: {
    nome: 'Console esquerdo',
    tecla: 'ArrowLeft',
    olho: [-290, 0, 60],
    esquerda: 6,
    baixo: 58,
    foco: 1.75,
  },
  pedestal: {
    nome: 'Pedestal',
    tecla: 'ArrowDown',
    olho: [200, 0, -60],
    esquerda: -10,
    baixo: 41,
    foco: 1.4,
  },
  teto: {
    nome: 'Teto',
    tecla: 'ArrowUp',
    olho: [220, 0, 0],
    esquerda: -9,
    baixo: -38,
    foco: 2.3,
  },
}
const DIRECOES = Object.keys(OLHARES) as Direcao[]

/** Folga de resolução: desenha maior e reduz, para o texto não borrar em perspectiva. */
const RESOLUCAO = 4

type Props = {
  paineis: readonly Painel[]
  /** Aparecem só como chapas vazias, para situar. */
  vazios: readonly Painel[]
  posicoes: Readonly<Record<string, string>>
  aoMover: (controle: string, posicao: string) => void
  direcao: Direcao
  aoOlhar: (direcao: Direcao) => void
}

export function PrimeiraPessoa(props: Props) {
  const { direcao, aoOlhar } = props
  const { olho, esquerda, baixo, foco } = OLHARES[direcao]

  const aoTeclar = useEffectEvent((e: KeyboardEvent) => {
    const nova = DIRECOES.find((d) => OLHARES[d].tecla === e.key)
    if (!nova) return
    e.preventDefault()
    aoOlhar(nova)
  })
  useEffect(() => {
    const teclar = (e: KeyboardEvent) => aoTeclar(e)
    window.addEventListener('keydown', teclar)
    return () => window.removeEventListener('keydown', teclar)
  }, [])

  const camera = [
    'translateZ(var(--foco))',
    `rotateX(${-baixo}deg)`,
    `rotateY(${-esquerda}deg)`,
    `translate3d(${olho.map((v) => `${-v}px`).join(', ')})`,
  ].join(' ')

  return (
    <div className="cena-moldura">
      <div className="cena" data-testid="cena">
        <div className="lente" style={{ '--foco': `${foco * 100}cqh` } as CSSProperties}>
        <div className="mundo" style={{ transform: camera }}>
          {/* Painel principal: em pé, na frente. */}
          <Superficie
            {...props}
            area={[15, 576, 1471, 430]}
            contorno="M0 430 V339 L225 69 L530 56 L605 0 H865 L940 56 L1245 69 L1471 339 V430 Z"
            centro={[300, 231, -750]}
            giro=""
          >
            {[306, 607, 909].map((x) => (
              <rect key={x} className="tela-apagada" x={x} y="683" width="290" height="206" rx="6" />
            ))}
          </Superficie>
          {/* Pedestal: desce do painel principal em direção ao piloto. */}
          <Superficie
            {...props}
            area={[652, 1006, 198, 326]}
            contorno="M0 0 H198 V326 H0 Z"
            centro={[301, 539, -616]}
            giro="rotateX(55deg)"
          />
          {/* Console: à esquerda, quase deitado e virado para o piloto. */}
          <Superficie
            {...props}
            area={[20, 1180, 206, 732]}
            contorno="M0 732 V320 L42 0 H206 V732 Z"
            centro={[-330, 520, -106]}
            giro="rotateZ(18deg) rotateX(72deg)"
          />
          {/* Teto: acima do para-brisa, virado para baixo. */}
          <Superficie
            {...props}
            area={[640, 368, 220, 80]}
            contorno="M0 0 H220 V80 H0 Z"
            centro={[300, -400, -480]}
            giro="rotateX(-50deg)"
          />
        </div>
        </div>
      </div>
      <nav>
        {DIRECOES.map((d) => (
          <button key={d} type="button" aria-pressed={d === direcao} onClick={() => aoOlhar(d)}>
            {OLHARES[d].nome}
          </button>
        ))}
        <span>Setas do teclado também mudam a direção.</span>
      </nav>
    </div>
  )
}

type PropsDaSuperficie = Props & {
  /** Trecho da cabine plana que ela ocupa: x, y, largura e altura. */
  area: readonly [number, number, number, number]
  contorno: string
  /** Onde fica o centro, a partir dos olhos: direita, baixo e para trás. */
  centro: readonly [number, number, number]
  giro: string
  children?: ReactNode
}

/** Posiciona um trecho plano da cabine em volta do piloto. Os painéis continuam planos. */
function Superficie(props: PropsDaSuperficie) {
  const { area, contorno, centro, giro, children, paineis, vazios, posicoes, aoMover } = props
  const [x, y, largura, altura] = area
  const dentro = (p: Painel) => {
    const px = p.x + p.largura / 2
    const py = p.y + p.altura / 2
    return px > x && px < x + largura && py > y && py < y + altura
  }

  return (
    <svg
      className="superficie"
      viewBox={`${x} ${y} ${largura} ${altura}`}
      width={largura * RESOLUCAO}
      height={altura * RESOLUCAO}
      style={{
        transform: `translate(-50%, -50%) translate3d(${centro.map((v) => `${v}px`).join(', ')}) ${giro} scale(${1 / RESOLUCAO})`,
      }}
    >
      <path className="corpo" transform={`translate(${x} ${y})`} d={contorno} />
      {children}
      {vazios.filter(dentro).map((p) => (
        <rect
          key={p.id}
          className="chapa-vazia"
          x={p.x}
          y={p.y}
          width={p.largura}
          height={p.altura}
          rx="3"
        />
      ))}
      {paineis.filter(dentro).map((p) => (
        <g key={p.id} transform={`translate(${p.x} ${p.y})`}>
          <PainelDaCabine painel={p} posicoes={posicoes} aoMover={aoMover} />
        </g>
      ))}
    </svg>
  )
}
