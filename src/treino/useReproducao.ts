import { useEffect, useState } from 'react'
import type { Configuracao } from '../configuracao'
import { pularItem, type Quadro } from './demonstracao'

export type Reproducao = {
  readonly quadro: Quadro | undefined
  readonly tocando: boolean
  tocar: (quadros: readonly Quadro[]) => void
  alternar: () => void
  pular: (passo: 1 | -1) => void
  parar: () => void
}

/** Quanto um quadro fica na tela: o intervalo ajustável entra entre o fim de um item e o próximo. */
export function duracaoDo(
  quadros: readonly Quadro[],
  atual: number,
  { destaque, intervalo }: Pick<Configuracao, 'destaque' | 'intervalo'>,
): number {
  const quadro = quadros[atual]
  if (!quadro) return 0
  if (quadro.localizar && !destaque) return 0
  const seguinte = quadros[atual + 1]
  const acabaOItem = seguinte !== undefined && seguinte.linha !== quadro.linha
  return quadro.duracao + (acabaOItem ? intervalo * 1000 : 0)
}

/** Toca os quadros da demonstração, com pausa e pulo de item em item. */
export function useReproducao(configuracao: Configuracao): Reproducao {
  const [quadros, setQuadros] = useState<readonly Quadro[]>([])
  const [atual, setAtual] = useState(0)
  const [tocando, setTocando] = useState(false)
  const quadro = quadros[atual]
  const ultimo = atual >= quadros.length - 1
  const duracao = duracaoDo(quadros, atual, configuracao)

  useEffect(() => {
    if (!tocando || !quadro) return
    const relogio = setTimeout(
      () => (ultimo ? setTocando(false) : setAtual(atual + 1)),
      duracao,
    )
    return () => clearTimeout(relogio)
  }, [tocando, quadro, ultimo, atual, duracao])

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
