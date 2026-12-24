import { esquemaPainel, type Painel } from '../cabine/esquema'
import {
  type ChecklistCadastrado,
  esquemaChecklist,
  esquemaProcedimento,
  type LinhaCadastrada,
  type LinhaDeRoteiro,
  type Procedimento,
} from '../conteudo/esquema'
import type { Cabine, Dados } from './motor/tipos'
import type { Molas } from './treino/passos'
import { cabineAntes } from './treino/preparar'

const DE_PAINEL = import.meta.glob('../cabine/*.json', { eager: true, import: 'default' })
const DE_ETAPA = import.meta.glob('../conteudo/*.json', { eager: true, import: 'default' })
const DE_PROCEDIMENTO = import.meta.glob('../conteudo/procedimentos/*.json', {
  eager: true,
  import: 'default',
})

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

const ORDEM_DOS_PROCEDIMENTOS = [
  'decolagem',
  'aproximacao-visual',
  'pouso',
  'arremetida',
  'fogo-no-solo',
  'evacuacao',
  'decolagem-rejeitada',
  'fogo-em-voo',
  'descida-de-emergencia',
]

/**
 * O que acontece na cabine entre uma etapa e outra, fora dos checklists: partida, táxi, decolagem,
 * cruzeiro e pouso. Serve só para a cabine começar como estaria no voo.
 */
const ANTES_DE: Record<string, Cabine> = {
  'after-start': { 'start-stop-1': 'RUN', 'start-stop-2': 'RUN' },
  'before-takeoff': { 'parking-brake': 'RELEASED', flap: '1' },
  'after-takeoff-climb': {
    'ldg-gear': 'UP',
    flap: '0',
    'thrust-1': 'CON/CLB',
    'thrust-2': 'CON/CLB',
  },
  descent: { 'thrust-1': 'MAX CRZ', 'thrust-2': 'MAX CRZ' },
  'before-landing': { 'ldg-gear': 'DN', flap: 'FULL' },
  'after-landing': { 'thrust-1': 'IDLE', 'thrust-2': 'IDLE' },
}

export const paineis: readonly Painel[] = Object.values(DE_PAINEL).map((a) => esquemaPainel.parse(a))

/** Item que aponta para controle ou posição inexistente gera erro, e por isso quebra o build. */
export function conferirAcoes(
  { id, linhas }: { readonly id: string; readonly linhas: readonly LinhaDeRoteiro[] },
  controles: Dados['controles'],
): void {
  for (const linha of linhas) {
    if (linha.tipo !== 'item') continue
    for (const { controle, posicao, ou = [] } of linha.acoes) {
      for (const c of [controle, ...ou]) {
        const posicoes = controles[c]
        const erro = `${id}, "${linha.desafio}"`
        if (!posicoes) throw new Error(`${erro}: controle inexistente, ${c}`)
        if (posicao !== null && !posicoes.includes(posicao)) {
          throw new Error(`${erro}: posição inexistente em ${c}, ${posicao}`)
        }
      }
    }
  }
}

/** Junta checklists e painéis. */
export function montarDados(
  checklists: readonly ChecklistCadastrado[],
  daCabine: readonly Painel[],
): Dados<LinhaCadastrada> {
  const controles = Object.fromEntries(
    daCabine.flatMap((p) => p.controles).map((c) => [c.id, c.posicoes]),
  )
  for (const c of checklists) conferirAcoes(c, controles)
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

/** Troca # pelo motor afetado. */
function comMotor(procedimento: Procedimento, motor: 1 | 2): Procedimento {
  return JSON.parse(JSON.stringify(procedimento).replaceAll('#', String(motor))) as Procedimento
}

const procedimentos = ORDEM_DOS_PROCEDIMENTOS.map((id) =>
  esquemaProcedimento.parse(DE_PROCEDIMENTO[`../conteudo/procedimentos/${id}.json`]),
)
for (const p of procedimentos) {
  conferirAcoes(comMotor(p, 1), dados.controles)
  conferirAcoes(comMotor(p, 2), dados.controles)
}

/** O que se escolhe para treinar. */
export type Treinavel = {
  readonly id: string
  readonly nome: string
  readonly tipo: 'etapa' | Procedimento['tipo']
  /** Os procedimentos não têm página no MFD: o andamento aparece em uma faixa. */
  readonly linhas: readonly LinhaDeRoteiro[]
}

export const treinaveis: readonly Treinavel[] = [
  ...etapas.map((e) => ({ ...e, tipo: 'etapa' as const })),
  ...procedimentos.map((p) => ({ ...p, nome: p.nome.replaceAll('#', '1 (2)') })),
]

/** Define o motor afetado e a cabine de partida, com tudo no lugar. */
export function preparar(id: string, motor: 1 | 2): { alvo: Treinavel; cabine: Cabine } {
  const voo = etapas.map((e) => ({ ...e, antes: ANTES_DE[e.id] ?? {} }))
  const indice = voo.findIndex((e) => e.id === id)
  if (indice >= 0) {
    return {
      alvo: { ...etapas[indice]!, tipo: 'etapa' },
      cabine: cabineAntes(voo, indice, cabineInicial, molas),
    }
  }
  const procedimento = procedimentos.find((p) => p.id === id)
  if (!procedimento) throw new Error(`Treino inexistente: ${id}`)
  const depois = voo.findIndex((e) => e.id === procedimento.depoisDe)
  if (depois < 0) throw new Error(`${id}: etapa inexistente, ${procedimento.depoisDe}`)
  // A cabine de quem já terminou a etapa anterior, sem o que só acontece antes da seguinte.
  const seguinte = voo.map((e, i) => (i === depois + 1 ? { ...e, antes: {} } : e))
  const antes = cabineAntes(seguinte, depois + 1, cabineInicial, molas)
  return { alvo: comMotor(procedimento, motor), cabine: { ...antes, ...procedimento.cabine } }
}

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
