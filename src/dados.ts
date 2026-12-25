import { esquemaPainel, type Painel } from '../cabine/esquema'
import {
  type ChecklistCadastrado,
  esquemaChecklist,
  esquemaGrupo,
  esquemaMensagens,
  esquemaProcedimento,
  type LinhaCadastrada,
  type LinhaDeRoteiro,
  type Procedimento,
} from '../conteudo/esquema'
import mensagens from '../conteudo/cas/mensagens.json'
import type { Cabine, Dados } from './motor/tipos'
import { soCaminho } from './treino/caminho'
import type { Molas } from './treino/passos'
import { cabineAntes } from './treino/preparar'

const DE_PAINEL = import.meta.glob('../cabine/*.json', { eager: true, import: 'default' })
const DE_ETAPA = import.meta.glob('../conteudo/*.json', { eager: true, import: 'default' })
const DE_GRUPO = import.meta.glob('../conteudo/qrh/*.json', { eager: true, import: 'default' })
const DE_PROCEDIMENTO = import.meta.glob('../conteudo/procedimentos/*.json', {
  eager: true,
  import: 'default',
})

/** As 12 etapas, na ordem do voo, e turbulência, que o QRH põe no fim do checklist normal. */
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
  'turbulent-air-penetration',
]

/** Blocos do QRH-2658 rev. 12, na ordem do manual. */
const ORDEM_DOS_GRUPOS = [
  'gelo',
  'smoke',
  'non-annunciated',
  ...Array.from({ length: 14 }, (_, i) => `eap${i + 1}`),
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
      for (const c of [controle, ...ou].flatMap((c) => [c.replace('#', '1'), c.replace('#', '2')])) {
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
  doQrh: Dados<LinhaCadastrada>['grupos'] = [],
): Dados<LinhaCadastrada> {
  const controles = Object.fromEntries(
    daCabine.flatMap((p) => p.controles).map((c) => [c.id, c.posicoes]),
  )
  for (const c of [...checklists, ...doQrh.flatMap((g) => g.checklists)]) conferirAcoes(c, controles)
  return {
    cartao: 'valido',
    grupos: [
      // Nome do grupo como no guia Garmin 190-00728-04, p. 605.
      { id: 'normal', nome: 'Normal', emergencia: false, checklists },
      ...doQrh,
    ],
    controles,
  }
}

export const etapas: readonly ChecklistCadastrado[] = ORDEM.map((id) =>
  esquemaChecklist.parse(DE_ETAPA[`../conteudo/${id}.json`]),
)
const inspecao = etapas[0]!

const doQrh = ORDEM_DOS_GRUPOS.map((id) =>
  esquemaGrupo.parse(DE_GRUPO[`../conteudo/qrh/${id}.json`]),
)

export const dados = montarDados(etapas, paineis, doQrh)

/** Índice por mensagem CAS do QRH. Mensagem que aponta para checklist inexistente gera erro. */
export const mensagensCas = esquemaMensagens.parse(mensagens).map((m) => {
  const existe = doQrh.some((g) => g.checklists.some((c) => c.id === m.checklist))
  if (m.checklist !== null && !existe) throw new Error(`${m.mensagem}: sem o checklist ${m.checklist}`)
  return m
})

/** Troca # pelo motor afetado. */
function comMotor<T>(conteudo: T, motor: 1 | 2): T {
  return JSON.parse(JSON.stringify(conteudo).replaceAll('#', String(motor))) as T
}

const procedimentos = ORDEM_DOS_PROCEDIMENTOS.map((id) =>
  esquemaProcedimento.parse(DE_PROCEDIMENTO[`../conteudo/procedimentos/${id}.json`]),
)
for (const p of procedimentos) conferirAcoes(p, dados.controles)

const emGelo = doQrh.find((g) => g.id === 'gelo')?.checklists ?? []

/**
 * Itens de memória do QRH que o SOP não traz entre as emergências já cadastradas. Os que ele traz
 * (descida, evacuação e fogo de motor) ficam com o texto do SOP.
 */
const DE_MEMORIA: Record<string, Pick<Procedimento, 'depoisDe' | 'cabine'>> = {
  'qrh-smoke-fire-fume': { depoisDe: 'after-takeoff-climb', cabine: {} },
  'qrh-smoke-evacuation': { depoisDe: 'after-takeoff-climb', cabine: {} },
  'qrh-dual-engine-failure': { depoisDe: 'after-takeoff-climb', cabine: {} },
  'qrh-engine-abnormal-start': { depoisDe: 'after-start', cabine: {} },
  'qrh-gear-lever-cannot-be-moved-up': {
    depoisDe: 'after-takeoff-climb',
    cabine: { 'ldg-gear': 'DN' },
  },
  'qrh-inadvertent-pusher-actuation': { depoisDe: 'after-takeoff-climb', cabine: {} },
  'cas-cab-altitude-hi': { depoisDe: 'after-takeoff-climb', cabine: {} },
  'cas-elec-xfr-fail': { depoisDe: 'after-takeoff-climb', cabine: {} },
  'cas-e1-2-fire': { depoisDe: 'after-takeoff-climb', cabine: {} },
}

const daMemoria = Object.entries(DE_MEMORIA).map(([id, inicio]) => {
  const checklist = doQrh.flatMap((g) => g.checklists).find((c) => c.id === id)
  if (!checklist) throw new Error(`Checklist inexistente: ${id}`)
  return { id: `memoria-${id}`, nome: checklist.nome, linhas: soMemoria(checklist), ...inicio }
})

/** Situação e itens da caixa do QRH, até o último deles. */
function soMemoria({ nome, linhas }: ChecklistCadastrado): readonly LinhaDeRoteiro[] {
  const itens = linhas.flatMap((l, i) => (l.tipo === 'item' && l.memoria ? [i] : []))
  const umMotor = JSON.stringify(linhas).includes('#')
  const momento: LinhaDeRoteiro = {
    tipo: 'momento',
    texto: umMotor ? nome.replace('1 (2)', '#') : nome,
    fonte: linhas[0]!.fonte,
    conferido: false,
  }
  const daCaixa = linhas
    .slice(0, itens.at(-1)! + 1)
    .filter((l) => (l.tipo === 'item' ? l.memoria : l.tipo === 'texto' || l.tipo === 'condicao'))
  // O QRH só diz qual é o motor no texto; aqui ele é sorteado, e a faixa precisa informar.
  const motor: LinhaDeRoteiro[] =
    umMotor && momento.texto === nome
      ? [{ tipo: 'nota', texto: 'Motor afetado: #', fonte: linhas[0]!.fonte, conferido: false }]
      : []
  return [momento, ...motor, ...daCaixa]
}

/** Checklists do QRH fora das etapas em gelo, um grupo por bloco do manual. */
const anormais = doQrh.filter((g) => g.id !== 'gelo')
const grupoDoQrh = (nome: string) => `QRH: ${nome}`

export const GRUPOS_DE_TREINO: readonly string[] = [
  'Etapas normais',
  'Etapas em gelo',
  'Procedimentos',
  'Emergências, itens de memória do SOP',
  'Emergências, itens de memória do QRH',
  ...anormais.map((g) => grupoDoQrh(g.nome)),
]

/**
 * Página que o MFD abre em cada procedimento e emergência do SOP. Onde o QRH tem o mesmo assunto, é
 * a dele. Onde não tem, é o checklist normal daquela fase do voo: o avião não tem outra página.
 */
const NO_MFD: Record<string, string> = {
  decolagem: 'after-takeoff-climb',
  'aproximacao-visual': 'before-landing',
  pouso: 'after-landing',
  arremetida: 'after-takeoff-climb',
  'decolagem-rejeitada': 'before-takeoff',
  'fogo-no-solo': 'cas-e1-2-fire',
  evacuacao: 'qrh-emergency-evacuation',
  'fogo-em-voo': 'qrh-engine-fire-severe-damage-or-separation',
  'descida-de-emergencia': 'qrh-emergency-descent',
}

/** O que se escolhe para treinar. */
export type Treinavel = {
  readonly id: string
  readonly nome: string
  readonly tipo: 'etapa' | Procedimento['tipo']
  readonly grupo: string
  /** Checklist que o MFD abre junto. Nas etapas, é ela mesma. */
  readonly mfd: string
  /** Entra no sorteio da prova. */
  readonly naProva: boolean
  /** Nos procedimentos, o andamento aparece em uma faixa. */
  readonly linhas: readonly LinhaDeRoteiro[]
}

export const treinaveis: readonly Treinavel[] = [
  ...etapas.map((e) => daPagina(e, 'Etapas normais', true)),
  ...emGelo.map((e) => daPagina(e, 'Etapas em gelo', true)),
  ...procedimentos.map((p) => ({
    ...p,
    mfd: noMfd(p.id),
    naProva: true,
    grupo:
      p.tipo === 'procedimento'
        ? 'Procedimentos'
        : 'Emergências, itens de memória do SOP',
  })),
  ...daMemoria.map((p) => ({
    ...p,
    tipo: 'emergencia' as const,
    grupo: 'Emergências, itens de memória do QRH',
    mfd: p.id.replace('memoria-', ''),
    naProva: true,
  })),
  ...anormais.flatMap((g) => g.checklists.map((c) => daPagina(c, grupoDoQrh(g.nome), false))),
]

function daPagina(c: ChecklistCadastrado, grupo: string, naProva: boolean): Treinavel {
  return {
    id: c.id,
    nome: c.nome,
    tipo: 'etapa',
    grupo,
    mfd: c.id,
    naProva,
    linhas: soCaminho(c.linhas),
  }
}

function noMfd(id: string): string {
  const checklist = NO_MFD[id]
  if (!dados.grupos.some((g) => g.checklists.some((c) => c.id === checklist))) {
    throw new Error(`${id}: sem página no MFD`)
  }
  return checklist!
}

/** Define o motor afetado e a cabine de partida, com tudo no lugar. */
export function preparar(
  id: string,
  motor: 1 | 2,
): {
  alvo: Treinavel
  cabine: Cabine
  /** Motor ou lado sorteado, quando o checklist diz só "affected". */
  afetado: 1 | 2 | null
  /** Etapa do voo: algumas chaves podem começar fora do lugar. */
  doVoo: boolean
} {
  const treinavel = treinaveis.find((t) => t.id === id)
  if (!treinavel) throw new Error(`Treino inexistente: ${id}`)
  const alvo = comMotor(treinavel, motor)
  const afetado = JSON.stringify(treinavel.linhas).includes('#') ? motor : null

  const doVoo = [etapas, emGelo].find((lista) => lista.some((e) => e.id === id))
  if (doVoo) {
    const voo = emVoo(doVoo)
    const indice = voo.findIndex((e) => e.id === id)
    return { alvo, afetado, doVoo: true, cabine: cabineAntes(voo, indice, cabineInicial, molas) }
  }

  // Os anormais do QRH começam com o avião em voo, já limpo.
  const inicio = [...procedimentos, ...daMemoria].find((p) => p.id === id) ?? {
    depoisDe: 'after-takeoff-climb',
    cabine: {},
  }
  const voo = emVoo(etapas)
  const depois = voo.findIndex((e) => e.id === inicio.depoisDe)
  if (depois < 0) throw new Error(`${id}: etapa inexistente, ${inicio.depoisDe}`)
  // A cabine de quem já terminou a etapa anterior, sem o que só acontece antes da seguinte.
  const seguinte = voo.map((e, i) => (i === depois + 1 ? { ...e, antes: {} } : e))
  const antes = cabineAntes(seguinte, depois + 1, cabineInicial, molas)
  const cabine = { ...antes, ...inicio.cabine }
  return { alvo, afetado, doVoo: false, cabine: { ...cabine, ...antesDeCiclar(alvo.linhas, cabine) } }
}

/** "OFF, THEN ON" só faz sentido com a chave em ON: ela começa onde o item termina. */
function antesDeCiclar(linhas: readonly LinhaDeRoteiro[], cabine: Cabine): Cabine {
  const mudam: Record<string, string> = {}
  for (const l of linhas) {
    if (l.tipo !== 'item') continue
    for (const c of new Set(l.acoes.map((a) => a.controle))) {
      const posicoes = l.acoes.flatMap((a) => (a.controle === c && a.posicao ? [a.posicao] : []))
      if (posicoes.length > 1 && cabine[c] === posicoes[0]) mudam[c] ??= posicoes.at(-1)!
    }
  }
  return mudam
}

const emVoo = (lista: readonly ChecklistCadastrado[]) =>
  lista.map((e) => ({ ...e, antes: ANTES_DE[e.id.replace(/^gelo-/, '')] ?? {} }))

const controles = paineis.flatMap((p) => p.controles)

/** Painel de cada controle. */
export const painelDe = (controle: string) =>
  paineis.find((p) => p.controles.some((c) => c.id === controle))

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
