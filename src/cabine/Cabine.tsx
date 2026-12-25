import {
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react'
import type { Painel } from '../../cabine/esquema'
import { nomeDoControle } from '../dados'
import { Pfd } from '../telas/Pfd'
import type { FasesDasTelas } from '../telas/useEnergizacao'
import './cabine.css'
import { PainelDaCabine } from './PainelDaCabine'

type Props = {
  paineis: readonly Painel[]
  posicoes: Readonly<Record<string, string>>
  aoMover: (controle: string, posicao: string) => void
  aoConferir?: (controle: string) => void
  /** Só na Demonstração: ilumina o controle e amplia o painel dele. */
  destaque?: string | null
  /** Falso: amplia o painel do controle, sem iluminar a chave. */
  iluminar?: boolean
  /** Controles da próxima ação: marca o painel e as chaves, sem ampliar. */
  alvos?: readonly string[]
  /** Mostra a cabine inteira, mesmo com um painel ampliado. */
  inteira?: boolean
  telas: FasesDasTelas
  /** Janelas por cima da cabine, na metade que o painel ampliado não ocupa. */
  children?: ReactNode
}

/** Como cada região aparece no destaque. O Phenom 100 tem um só painel no teto. */
export const REGIOES: Record<Painel['regiao'], string> = {
  teto: 'Painel do teto (overhead)',
  'console-esquerdo': 'Console esquerdo',
  'painel-principal': 'Painel principal',
  pedestal: 'Pedestal',
}

/** Trecho mínimo da cabine que aparece, na escala dos JSON. O lado direito não tem controles. */
const TRECHO = { x: -20, y: 365, largura: 1100, altura: 1560 }
const MEIO = TRECHO.y + TRECHO.altura / 2
const MARGEM = 10
const AMPLIACAO_MAXIMA = 8.5
/** Com a cabine pequena na tela, amplia mais: um painel nunca precisa passar disto, em px por unidade. */
const PIXELS_POR_UNIDADE = 4.2
/** Toque perto de um painel pequeno também vale. */
const FOLGA_DO_TOQUE = 45

type Vista = typeof TRECHO & { readonly pixels: number }

export function Cabine(props: Props) {
  const { paineis, posicoes, aoMover, aoConferir, destaque, iluminar = true } = props
  const { alvos = [], inteira, telas } = props
  const [ampliado, setAmpliado] = useState<string | null>(null)
  const desenho = useRef<SVGSVGElement>(null)
  const [vista, setVista] = useState<Vista>({ ...TRECHO, pixels: 0.45 })
  const painel = inteira
    ? undefined
    : (paineis.find((p) => p.controles.some((c) => c.id === destaque)) ??
      paineis.find((p) => p.id === ampliado))
  const comAlvo = paineis.filter((p) => p.controles.some((c) => alvos.includes(c.id)))

  // Sem painel ampliado, as janelas ficam onde estavam: não pulam de lugar.
  const lugar = useRef<'topo' | 'base'>('topo')
  if (painel) lugar.current = painel.y + painel.altura / 2 > MEIO ? 'topo' : 'base'

  useEffect(() => {
    const elemento = desenho.current
    if (!elemento) return
    const observador = new ResizeObserver(([medida]) => {
      if (medida) setVista(enquadrar(medida.contentRect.width, medida.contentRect.height))
    })
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [])

  useEffect(() => {
    const fechar = (e: KeyboardEvent) => e.key === 'Escape' && setAmpliado(null)
    window.addEventListener('keydown', fechar)
    return () => window.removeEventListener('keydown', fechar)
  }, [])

  const tocarNoFundo = (e: MouseEvent) => {
    setAmpliado(painel ? null : maisPerto(paineis, desenho.current!, e))
  }

  return (
    <div className="lado-da-cabine">
    <svg
      ref={desenho}
      className="cabine"
      data-testid="cabine"
      viewBox={`${vista.x} ${vista.y} ${vista.largura} ${vista.altura}`}
    >
      <g onClick={tocarNoFundo}>
        <Fundo vista={vista} telas={telas} />
      </g>
      {paineis.map((p) => (
        <g key={p.id} transform={`translate(${p.x} ${p.y})`}>
          <g className="miniatura">
            <PainelDaCabine painel={p} posicoes={posicoes} aoMover={aoMover} alvos={alvos} />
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
      {comAlvo.map((p) => (
        <Area key={p.id} painel={p} alvos={alvos} vista={vista} />
      ))}
      {painel && (
        <g key={painel.id} className="ampliado" data-testid="ampliado" style={ampliar(painel, vista)}>
          <PainelDaCabine
            painel={painel}
            posicoes={posicoes}
            aoMover={aoMover}
            aoConferir={aoConferir}
            destaque={iluminar ? destaque : null}
            alvos={alvos}
          />
        </g>
      )}
    </svg>
      <div className="sobre-a-cabine" data-lugar={lugar.current}>
        {props.children}
      </div>
    </div>
  )
}

/** Abre a vista para os lados ou para baixo até ela ter a forma do espaço na tela. */
function enquadrar(larguraNaTela: number, alturaNaTela: number): Vista {
  const pixels = Math.min(larguraNaTela / TRECHO.largura, alturaNaTela / TRECHO.altura)
  const largura = larguraNaTela / pixels
  const altura = alturaNaTela / pixels
  return {
    x: TRECHO.x - (largura - TRECHO.largura) / 2,
    y: TRECHO.y - (altura - TRECHO.altura) / 2,
    largura,
    altura,
    pixels,
  }
}

function maisPerto(paineis: readonly Painel[], desenho: SVGSVGElement, e: MouseEvent) {
  const ponto = new DOMPoint(e.clientX, e.clientY).matrixTransform(
    desenho.getScreenCTM()!.inverse(),
  )
  const distancia = ({ x, y, largura, altura }: Painel) =>
    Math.hypot(
      Math.max(x - ponto.x, 0, ponto.x - x - largura),
      Math.max(y - ponto.y, 0, ponto.y - y - altura),
    )
  const perto = paineis.toSorted((a, b) => distancia(a) - distancia(b))[0]
  return perto && distancia(perto) <= FOLGA_DO_TOQUE ? perto.id : null
}

/** O painel cresce a partir do próprio lugar, só o bastante deslocado para caber na vista. */
function ampliar({ x, y, largura, altura }: Painel, vista: Vista): CSSProperties {
  const escala = Math.min(
    (vista.largura - 2 * MARGEM) / largura,
    (vista.altura - 2 * MARGEM) / altura,
    Math.max(AMPLIACAO_MAXIMA, PIXELS_POR_UNIDADE / vista.pixels),
  )
  const encaixar = (centro: number, tamanho: number, inicio: number, total: number) => {
    const ideal = centro - tamanho / 2
    return Math.min(Math.max(ideal, inicio + MARGEM), inicio + total - MARGEM - tamanho)
  }
  const ax = encaixar(x + largura / 2, largura * escala, vista.x, vista.largura)
  const ay = encaixar(y + altura / 2, altura * escala, vista.y, vista.altura)
  return {
    '--de': `translate(${x}px, ${y}px)`,
    transform: `translate(${ax}px, ${ay}px) scale(${escala})`,
  } as CSSProperties
}

/** Contorno do painel da próxima ação, com o nome da região e das chaves. */
function Area({ painel, alvos, vista }: { painel: Painel; alvos: readonly string[]; vista: Vista }) {
  const { x, y, largura, altura, regiao, controles } = painel
  const nomes = controles.filter((c) => alvos.includes(c.id)).map((c) => nomeDoControle(c.id))
  const linhas = [REGIOES[regiao], nomes.join(', ')]
  // Letra de 13 px na tela, seja qual for o tamanho da cabine.
  const corpo = 13 / vista.pixels
  const l = Math.max(...linhas.map((t) => t.length)) * corpo * 0.56 + corpo
  const a = corpo * 2.9
  const cabeEmCima = y - a - 12 > vista.y
  const tx = Math.min(Math.max(x + largura / 2 - l / 2, vista.x + 6), vista.x + vista.largura - l - 6)
  const ty = cabeEmCima ? y - a - 12 : y + altura + 12
  return (
    <g className="area" data-testid="area" data-area={painel.id}>
      <rect className="contorno" x={x - 8} y={y - 8} width={largura + 16} height={altura + 16} rx="8" />
      <g transform={`translate(${tx} ${ty})`} style={{ fontSize: corpo }}>
        <rect className="etiqueta" width={l} height={a} rx={corpo * 0.3} />
        <text x={l / 2} y={corpo * 1.15}>
          {linhas[0]}
        </text>
        <text className="chaves" x={l / 2} y={corpo * 2.4}>
          {linhas[1]}
        </text>
      </g>
    </g>
  )
}

/** Contorno da cabine, só para situar os painéis. */
function Fundo({ vista, telas }: { vista: Vista; telas: FasesDasTelas }) {
  return (
    <>
      <rect
        className="vazio"
        x={vista.x}
        y={vista.y}
        width={vista.largura}
        height={vista.altura}
      />
      <rect className="corpo" x="640" y="368" width="220" height="80" rx="10" />
      <path
        className="corpo"
        d="M15 1006 V915 L240 645 L545 632 L620 576 H880 L955 632 L1260 645 L1486 915 V1006 Z"
      />
      <path className="corpo" d="M652 1006 H850 L836 1120 V1332 H664 V1120 Z" />
      <path className="corpo" d="M20 1912 V1500 L62 1180 H226 V1912 Z" />
      <g transform="translate(306 683)">
        <Pfd numero={1} fase={telas.pfd1} />
      </g>
      {/* O conteúdo do MFD está ao lado, em tamanho grande. */}
      <g transform="translate(607 683)" data-testid="mfd-na-cabine" data-fase={telas.mfd}>
        <rect className="tela-apagada" data-fase={telas.mfd} width="290" height="206" rx="6" />
        <text x="145" y="110">
          MFD
        </text>
      </g>
      <g transform="translate(909 683)">
        <Pfd numero={2} fase={telas.pfd2} />
      </g>
    </>
  )
}
