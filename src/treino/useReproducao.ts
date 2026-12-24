import { useEffect, useState } from 'react'
import { pularItem, type Quadro } from './demonstracao'

export type Reproducao = {
  readonly quadro: Quadro | undefined
  readonly tocando: boolean
  tocar: (quadros: readonly Quadro[]) => void
  alternar: () => void
  pular: (passo: 1 | -1) => void
  parar: () => void
}

/** Toca os quadros da demonstração, com pausa e pulo de item em item. */
export function useReproducao(): Reproducao {
  const [quadros, setQuadros] = useState<readonly Quadro[]>([])
  const [atual, setAtual] = useState(0)
  const [tocando, setTocando] = useState(false)
  const quadro = quadros[atual]
  const ultimo = atual >= quadros.length - 1

  useEffect(() => {
    if (!tocando || !quadro) return
    const relogio = setTimeout(
      () => (ultimo ? setTocando(false) : setAtual(atual + 1)),
      quadro.duracao,
    )
    return () => clearTimeout(relogio)
  }, [tocando, quadro, ultimo, atual])

  return {
    quadro,
    tocando,
    tocar: (novos) => {
      setQuadros(novos)
      setAtual(0)
      setTocando(true)
    },
    alternar: () => {
      if (ultimo) setAtual(0)
      setTocando(!tocando)
    },
    pular: (passo) => {
      setTocando(false)
      setAtual(pularItem(quadros, atual, passo))
    },
    parar: () => {
      setQuadros([])
      setTocando(false)
    },
  }
}
