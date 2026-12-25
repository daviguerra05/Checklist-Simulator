import type { LinhaCadastrada, LinhaDeRoteiro } from '../../conteudo/esquema'
import { executar } from '../motor/motor'
import type { Comando, Dados, Estado } from '../motor/tipos'
import { checklistDe } from '../motor/consultas'
import { telasEnergizadas } from '../sistemas/eletrico'
import type { Molas } from './passos'

/** Um instante da demonstração. */
export type Quadro = {
  readonly estado: Estado
  /** Item da etapa que está sendo feito. */
  readonly linha: number
  /** Controle iluminado. */
  readonly controle: string | null
  /** Só mostra em que painel da cabine o controle fica, antes de ampliar. */
  readonly localizar?: true
  readonly duracao: number
}

const LOCALIZAR = 1400
const VER = 1000
const MOVER = 600
const MARCAR = 500
/** Da tela apagada até a apresentação normal. No avião leva cerca de um minuto (guia Garmin, p. 26). */
export const ENERGIZACAO = 7000

/**
 * Monta a demonstração enviando ao motor os mesmos comandos que o usuário enviaria.
 * O painel aparece antes da chave, e a chave se ilumina antes de se mover.
 */
export function roteiro(
  dados: Dados<LinhaCadastrada>,
  inicial: Estado,
  linhas: readonly LinhaDeRoteiro[],
  /** O checklist aberto no MFD é a própria etapa, linha a linha. */
  noMfd: boolean,
  molas: Molas,
  painelDe: (controle: string) => unknown = () => null,
): readonly Quadro[] {
  const quadros: Quadro[] = []
  let estado = inicial
  let linha = 0
  let painel: unknown
  const mostrar = (controle: string | null, duracao: number) =>
    quadros.push({ estado, linha, controle, duracao })
  const enviar = (comando: Comando) => {
    estado = executar(dados, estado, comando)
  }
  const mover = (controle: string, posicao: string) => {
    const antes = telasEnergizadas(estado.cabine)
    enviar({ tipo: 'mover', controle, posicao })
    // O MFD acabou de ligar: espera a inicialização antes de seguir.
    const ligou = !antes.mfd && telasEnergizadas(estado.cabine).mfd
    mostrar(controle, ligou ? ENERGIZACAO : MOVER)
  }

  for (const [i, l] of linhas.entries()) {
    if (l.tipo !== 'item') continue
    linha = i
    const naPagina = noMfd ? i : linhaIgual(dados, estado, l)
    if (naPagina !== null) estado = levarCursor(dados, estado, naPagina)
    if (l.acoes.length === 0) mostrar(null, VER)

    for (const { controle, posicao } of l.acoes) {
      const novo = painelDe(controle)
      if (novo !== painel) quadros.push({ estado, linha, controle, localizar: true, duracao: LOCALIZAR })
      painel = novo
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
    if (naPagina === null) continue
    enviar({ tipo: 'ent' })
    mostrar(null, MARCAR)
  }
  return quadros
}

/** Nos itens de memória, a mesma linha na página do QRH, ainda sem marcar. */
function linhaIgual(
  dados: Dados<LinhaCadastrada>,
  estado: Estado,
  item: Extract<LinhaDeRoteiro, { tipo: 'item' }>,
): number | null {
  const { linhas, id } = checklistDe(dados, estado.local)
  const feitas = estado.marcados[id] ?? []
  const achada = linhas.findIndex(
    (l, i) =>
      l.tipo === 'item' &&
      l.desafio === item.desafio &&
      l.resposta === item.resposta &&
      !feitas.includes(i),
  )
  return achada < 0 ? null : achada
}

/** Gira o FMS pequeno até a linha: em checklist com decisão, pula o caminho que não foi seguido. */
function levarCursor(dados: Dados<LinhaCadastrada>, estado: Estado, linha: number): Estado {
  let atual = estado
  for (;;) {
    const { cursor } = atual.local
    if (cursor.em === 'item' && cursor.linha === linha) return atual
    const giro = cursor.em === 'item' && cursor.linha < linha ? 1 : -1
    const seguinte = executar(dados, atual, { tipo: 'fms', knob: 'pequeno', giro })
    if (seguinte.local.cursor === cursor) return atual
    atual = seguinte
  }
}

/** Primeiro quadro do item vizinho: avançar e voltar andam de item em item. */
export function pularItem(quadros: readonly Quadro[], atual: number, passo: 1 | -1): number {
  const inicios = quadros.flatMap((q, i) => (q.linha !== quadros[i - 1]?.linha ? [i] : []))
  if (passo === 1) return inicios.find((i) => i > atual) ?? quadros.length - 1
  // No meio de um item, voltar recomeça o próprio item.
  return inicios.filter((i) => i < atual).at(-1) ?? 0
}
