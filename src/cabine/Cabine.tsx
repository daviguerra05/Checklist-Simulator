import { type CSSProperties, type MouseEvent, useEffect, useRef, useState } from 'react'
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

/** Trecho mínimo da cabine que aparece, na escala dos JSON. O lado direito não tem controles. */
const TRECHO = { x: -20, y: 365, largura: 1100, altura: 1560 }
const MARGEM = 10
const AMPLIACAO_MAXIMA = 8.5
/** Com a cabine pequena na tela, amplia mais: um painel nunca precisa passar disto, em px por unidade. */
const PIXELS_POR_UNIDADE = 4.2
/** Toque perto de um painel pequeno também vale. */
const FOLGA_DO_TOQUE = 45

type Vista = typeof TRECHO & { readonly pixels: number }

export function Cabine({ paineis, posicoes, aoMover, aoConferir, destaque }: Props) {
  const [ampliado, setAmpliado] = useState<string | null>(null)
  const desenho = useRef<SVGSVGElement>(null)
  const [vista, setVista] = useState<Vista>({ ...TRECHO, pixels: 0.45 })
  const painel =
    paineis.find((p) => p.controles.some((c) => c.id === destaque)) ??
    paineis.find((p) => p.id === ampliado)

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
    <svg
      ref={desenho}
      className="cabine"
      data-testid="cabine"
      viewBox={`${vista.x} ${vista.y} ${vista.largura} ${vista.altura}`}
    >
      <g onClick={tocarNoFundo}>
        <Fundo vista={vista} />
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
        <g key={painel.id} className="ampliado" data-testid="ampliado" style={ampliar(painel, vista)}>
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

/** Contorno da cabine, só para situar os painéis. */
function Fundo({ vista }: { vista: Vista }) {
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
