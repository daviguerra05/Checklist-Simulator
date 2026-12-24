import { esquemaPainel, type Painel } from '../cabine/esquema'
import beforeStart from '../conteudo/before-start.json'
import safetyInspection from '../conteudo/cockpit-cabin-safety-inspection.json'
import powerUp from '../conteudo/power-up.json'
import {
  type ChecklistCadastrado,
  esquemaChecklist,
  type LinhaCadastrada,
} from '../conteudo/esquema'
import type { Cabine, Dados } from './motor/tipos'

const arquivos = import.meta.glob('../cabine/*.json', { eager: true, import: 'default' })

export const paineis: readonly Painel[] = Object.values(arquivos).map((a) => esquemaPainel.parse(a))

/** Junta checklists e painéis. Item que aponta para controle ou posição inexistente gera erro. */
export function montarDados(
  checklists: readonly ChecklistCadastrado[],
  daCabine: readonly Painel[],
): Dados<LinhaCadastrada> {
  const controles = Object.fromEntries(
    daCabine.flatMap((p) => p.controles).map((c) => [c.id, c.posicoes]),
  )
  for (const { id, linhas } of checklists) {
    for (const linha of linhas) {
      if (linha.tipo !== 'item') continue
      for (const { controle, posicao } of linha.acoes ?? []) {
        const posicoes = controles[controle]
        const erro = `${id}, "${linha.desafio}"`
        if (!posicoes) throw new Error(`${erro}: controle inexistente, ${controle}`)
        if (posicao !== null && !posicoes.includes(posicao)) {
          throw new Error(`${erro}: posição inexistente em ${controle}, ${posicao}`)
        }
      }
    }
  }
  return {
    cartao: 'valido',
    grupos: [
      // Nome do grupo como no guia Garmin 190-00728-04, p. 605.
      { id: 'normal', nome: 'Normal', emergencia: false, checklists },
    ],
    controles,
  }
}

const inspecao = esquemaChecklist.parse(safetyInspection)

// Na ordem do voo.
export const dados = montarDados(
  [inspecao, esquemaChecklist.parse(powerUp), esquemaChecklist.parse(beforeStart)],
  paineis,
)

/**
 * Todo controle cobrado na inspeção começa fora da posição pedida, para precisar ser acionado.
 * Os demais começam em repouso: botão solto, mola no meio, chave na última posição.
 */
export const cabineInicial: Cabine = Object.fromEntries(
  paineis
    .flatMap((p) => p.controles)
    .map(({ id, tipo, posicoes, mola = {} }) => {
      const pedida = inspecao.linhas
        .flatMap((l) => (l.tipo === 'item' ? (l.acoes ?? []) : []))
        .find((a) => a.controle === id)?.posicao
      const fixas = posicoes.filter((p) => !mola[p])
      const repouso = tipo.startsWith('botao') ? fixas[0]! : fixas[fixas.length - 1]!
      return [id, repouso === pedida ? fixas.find((p) => p !== pedida)! : repouso]
    }),
)
