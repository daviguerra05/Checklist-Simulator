import { esquemaPainel, type Painel } from '../cabine/esquema'
import {
  type ChecklistCadastrado,
  esquemaChecklist,
  type LinhaCadastrada,
} from '../conteudo/esquema'
import type { Cabine, Dados } from './motor/tipos'
import type { Molas } from './treino/passos'

const DE_PAINEL = import.meta.glob('../cabine/*.json', { eager: true, import: 'default' })
const DE_ETAPA = import.meta.glob('../conteudo/*.json', { eager: true, import: 'default' })

/** As 12 etapas, na ordem do voo. */
const ORDEM = [
  'cockpit-cabin-safety-inspection',
  'power-up',
  'before-start',
  'after-start',
  'before-takeoff',
  'after-takeoff-climb',
  'descent',
  'approach',
  'before-landing',
  'after-landing',
  'shutdown',
  'leaving-the-airplane',
]

export const paineis: readonly Painel[] = Object.values(DE_PAINEL).map((a) => esquemaPainel.parse(a))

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
      for (const { controle, posicao } of linha.acoes) {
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

export const etapas: readonly ChecklistCadastrado[] = ORDEM.map((id) =>
  esquemaChecklist.parse(DE_ETAPA[`../conteudo/${id}.json`]),
)
const inspecao = etapas[0]!

export const dados = montarDados(etapas, paineis)

const controles = paineis.flatMap((p) => p.controles)

export const molas: Molas = Object.fromEntries(controles.map((c) => [c.id, c.mola ?? {}]))

/** Nome gravado. Quando dois controles têm o mesmo nome, leva junto o do painel. */
export function nomeDoControle(id: string): string {
  const controle = controles.find((c) => c.id === id)
  if (!controle) return id
  const repetido = controles.filter((c) => c.nome === controle.nome).length > 1
  const painel = paineis.find((p) => p.controles.includes(controle))
  return repetido ? `${controle.nome} (${painel?.nome})` : controle.nome
}

/**
 * Todo controle cobrado na inspeção começa fora da posição pedida, para precisar ser acionado.
 * Os demais começam em repouso: botão solto, mola no meio, chave na última posição.
 */
export const cabineInicial: Cabine = Object.fromEntries(
  controles.map(({ id, tipo, posicoes, mola = {} }) => {
      const pedida = inspecao.linhas
        .flatMap((l) => (l.tipo === 'item' ? l.acoes : []))
        .find((a) => a.controle === id)?.posicao
      const fixas = posicoes.filter((p) => !mola[p])
      const repouso = tipo.startsWith('botao') ? fixas[0]! : fixas[fixas.length - 1]!
      return [id, repouso === pedida ? fixas.find((p) => p !== pedida)! : repouso]
    }),
)
