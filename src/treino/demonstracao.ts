import type { LinhaCadastrada, LinhaDeRoteiro } from '../../conteudo/esquema'
import { executar } from '../motor/motor'
import type { Comando, Dados, Estado } from '../motor/tipos'
import type { Molas } from './passos'

/** Um instante da demonstração. */
export type Quadro = {
  readonly estado: Estado
  /** Item da etapa que está sendo feito. */
  readonly linha: number
  /** Controle iluminado. */
  readonly controle: string | null
  readonly duracao: number
}

const VER = 1000
const MOVER = 600
const MARCAR = 500

/**
 * Monta a demonstração enviando ao motor os mesmos comandos que o usuário enviaria.
 * A chave se ilumina antes de se mover. Procedimento não tem página no MFD: só a cabine se move.
 */
export function roteiro(
  dados: Dados<LinhaCadastrada>,
  inicial: Estado,
  linhas: readonly LinhaDeRoteiro[],
  noMfd: boolean,
  molas: Molas,
): readonly Quadro[] {
  const quadros: Quadro[] = []
  let estado = inicial
  let linha = 0
  const mostrar = (controle: string | null, duracao: number) =>
    quadros.push({ estado, linha, controle, duracao })
  const enviar = (comando: Comando) => {
    estado = executar(dados, estado, comando)
  }
  const mover = (controle: string, posicao: string) => {
    enviar({ tipo: 'mover', controle, posicao })
    mostrar(controle, MOVER)
  }

  for (const [i, l] of linhas.entries()) {
    if (l.tipo !== 'item') continue
    linha = i
    if (l.acoes.length === 0) mostrar(null, VER)

    for (const { controle, posicao } of l.acoes) {
      mostrar(controle, VER)
      if (posicao === null) continue
      const posicoes = dados.controles[controle]!
      const repouso = molas[controle]?.[posicao]
      if (repouso) {
        mover(controle, posicao)
        mover(controle, repouso)
        continue
      }
      // Passa por todas as posições do caminho, como a mão faria.
      let atual = posicoes.indexOf(estado.cabine[controle]!)
      const alvo = posicoes.indexOf(posicao)
      while (atual !== alvo) {
        atual += Math.sign(alvo - atual)
        mover(controle, posicoes[atual]!)
      }
    }

    if (l.consulta) {
      enviar({ tipo: 'tecla', tecla: 'SYSTEM' })
      mostrar(null, MOVER)
      enviar({ tipo: 'tecla', tecla: l.consulta })
      mostrar(null, 2 * VER)
      enviar({ tipo: 'tecla', tecla: 'CHKLIST' })
    }
    if (!noMfd) continue
    enviar({ tipo: 'ent' })
    mostrar(null, MARCAR)
  }
  return quadros
}

/** Primeiro quadro do item vizinho: avançar e voltar andam de item em item. */
export function pularItem(quadros: readonly Quadro[], atual: number, passo: 1 | -1): number {
  const inicios = quadros.flatMap((q, i) => (q.linha !== quadros[i - 1]?.linha ? [i] : []))
  if (passo === 1) return inicios.find((i) => i > atual) ?? quadros.length - 1
  // No meio de um item, voltar recomeça o próprio item.
  return inicios.filter((i) => i < atual).at(-1) ?? 0
}
