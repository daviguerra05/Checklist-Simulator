import { describe, expect, test } from 'vitest'
import type { LinhaCadastrada } from '../../conteudo/esquema'
import { avaliarLeitura, avaliarScan } from '../../src/treino/avaliar'
import { passosDe } from '../../src/treino/passos'
import { cabineAntes, sortear } from '../../src/treino/preparar'
import type { Evento } from '../../src/treino/registro'

// CONTEÚDO FICTÍCIO: serve só para testar o treino. Não vem de manual nenhum.

const molas = { start: { DENTRO: 'FORA' } }
const item = (acoes: [string, string | null][], consulta?: 'FUEL'): LinhaCadastrada => ({
  tipo: 'item',
  desafio: 'FICTÍCIO',
  resposta: 'FICTÍCIO',
  acoes: acoes.map(([controle, posicao]) => ({ controle, posicao })),
  ...(consulta && { consulta }),
  motivo: null,
  memoria: false,
  fonte: { doc: 'FICTÍCIO', rev: 0, pagina: '0' },
  conferido: false,
})

const linhas = [
  item([['chave', 'ON']]), // 0
  item([]), // 1: fora da cabine
  item([
    ['par-1', 'AUTO'],
    ['par-2', 'AUTO'],
  ]), // 2
  item([
    ['test', 'FIRE'],
    ['start', 'DENTRO'],
  ]), // 3
  item([['luz', null]]), // 4
  item([], 'FUEL'), // 5
]
const passos = passosDe(linhas, molas)

let relogio = 0
const mover = (controle: string, posicao: string): Evento => ({
  tipo: 'mover',
  controle,
  posicao,
  instante: (relogio += 1000),
})
const conferir = (controle: string, posicao: string): Evento => ({
  tipo: 'conferir',
  controle,
  posicao,
  instante: (relogio += 1000),
})
const ler: Evento = { tipo: 'ler', pagina: 'FUEL', instante: 0 }
const START = [mover('start', 'DENTRO'), mover('start', 'FORA')]
const certo = [
  mover('chave', 'ON'),
  mover('par-1', 'AUTO'),
  mover('par-2', 'AUTO'),
  mover('test', 'FIRE'),
  ...START,
  conferir('luz', 'OFF'),
  ler,
]
const situacoes = (eventos: readonly Evento[]) =>
  avaliarScan(passos, eventos, molas).correta.map((c) => c.situacao)
const feitas = (eventos: readonly Evento[]) =>
  avaliarScan(passos, eventos, molas).feita.map((f) => f.situacao)

describe('scan flow: ordem exata', () => {
  test('item fora da cabine não entra na ordem', () => {
    expect(passos.map((p) => p.linha)).toEqual([0, 2, 3, 4, 5])
  })

  test('a sequência certa não tem erro', () => {
    const r = avaliarScan(passos, certo, molas)
    expect(r.erros).toBe(0)
    expect(new Set(r.correta.map((c) => c.situacao))).toEqual(new Set(['certo']))
    // Soltar o START não é um gesto a mais.
    expect(r.feita).toHaveLength(7)
  })

  test('as chaves de um par valem em qualquer ordem entre si', () => {
    const e = [certo[0]!, certo[2]!, certo[1]!, ...certo.slice(3)]
    expect(avaliarScan(passos, e, molas).erros).toBe(0)
  })

  test('uma chave no meio do par é erro de ordem', () => {
    const e = [certo[1]!, certo[0]!, ...certo.slice(2)]
    expect(avaliarScan(passos, e, molas).erros).toBe(1)
  })

  test('TEST: selecionar vem antes de apertar START', () => {
    const e = [...certo.slice(0, 3), ...START, mover('test', 'FIRE'), ...certo.slice(6)]
    expect(avaliarScan(passos, e, molas).erros).toBe(1)
  })

  test('item fora de ordem: só ele é apontado, não os que vieram depois', () => {
    const e = [...certo.slice(1), certo[0]!]
    expect(situacoes(e)).toEqual([
      'fora-de-ordem',
      'certo',
      'certo',
      'certo',
      'certo',
      'certo',
      'certo',
    ])
    expect(feitas(e).at(-1)).toBe('fora-de-ordem')
  })

  test('item esquecido', () => {
    expect(situacoes(certo.slice(1))[0]).toBe('esquecido')
    expect(avaliarScan(passos, certo.slice(1), molas).erros).toBe(1)
  })

  test('chave na posição errada', () => {
    const e = [mover('chave', 'OFF'), ...certo.slice(1)]
    expect(situacoes(e)[0]).toBe('posicao-errada')
    expect(feitas(e)[0]).toBe('posicao-errada')
    expect(avaliarScan(passos, e, molas).erros).toBe(1)
  })

  test('chave já na posição certa conta quando o nome é clicado', () => {
    expect(avaliarScan(passos, [conferir('chave', 'ON'), ...certo.slice(1)], molas).erros).toBe(0)
    expect(situacoes([conferir('chave', 'OFF'), ...certo.slice(1)])[0]).toBe('posicao-errada')
  })

  test('passar por outras posições do mesmo knob é um gesto só', () => {
    const e = [...certo.slice(0, 3), mover('test', 'ANN'), ...certo.slice(3)]
    expect(avaliarScan(passos, e, molas).erros).toBe(0)
  })

  test('ligar e desligar a mesma chave, quando a etapa pede os dois, são dois gestos', () => {
    const doisItens = passosDe([item([['gelo', 'ON']]), item([['gelo', 'OFF']])], molas)
    const umItem = passosDe([item([['gelo', 'ON'], ['gelo', 'OFF']])], molas)
    const e = [mover('gelo', 'ON'), mover('gelo', 'OFF')]
    expect(avaliarScan(doisItens, e, molas).erros).toBe(0)
    expect(avaliarScan(umItem, e, molas).erros).toBe(0)
    expect(avaliarScan(doisItens, e.slice(1), molas).erros).toBe(1)
  })

  test('mexer no que a etapa não pede aparece como gesto a mais', () => {
    const e = [mover('outra', 'ON'), ...certo]
    expect(feitas(e)[0]).toBe('a-mais')
    expect(avaliarScan(passos, e, molas).erros).toBe(1)
  })

  test('depois de abrir o checklist, nada mais conta como memória', () => {
    const e: Evento[] = [
      ...certo.slice(0, 1),
      { tipo: 'abrir-checklist', instante: 0 },
      ...certo.slice(1),
    ]
    expect(situacoes(e).filter((s) => s === 'esquecido')).toHaveLength(6)
  })
})

describe('ler e fazer: acerto na primeira tentativa e tempo', () => {
  const marcar = (linha: number, instante: number, cabine: Record<string, string>): Evento => ({
    tipo: 'marcar',
    linha,
    instante,
    cabine,
  })
  const avaliar = (eventos: readonly Evento[]) => avaliarLeitura(linhas, passos, eventos, 0, molas)

  test('certo quando a chave está na posição ao marcar, com o tempo desde o item anterior', () => {
    const r = avaliar([marcar(0, 3000, { chave: 'ON' }), marcar(1, 5000, { chave: 'ON' })])
    expect(r[0]).toMatchObject({ linha: 0, situacao: 'certo', segundos: 3 })
    expect(r[1]).toMatchObject({ linha: 1, situacao: 'certo', segundos: 2 })
  })

  test('marcar sem a chave certa só aparece na revisão, e corrigir depois não apaga o erro', () => {
    const r = avaliar([
      marcar(0, 1000, { chave: 'OFF' }),
      mover('chave', 'ON'),
      marcar(0, 9000, { chave: 'ON' }),
    ])
    expect(r[0]).toMatchObject({ situacao: 'errado', faltou: [{ controle: 'chave' }] })
  })

  test('teste com START e leitura de página precisam ter sido feitos antes de marcar', () => {
    expect(avaliar([marcar(3, 1000, { test: 'FIRE' })]).find((r) => r.linha === 3)?.situacao).toBe(
      'errado',
    )
    const comStart = [mover('test', 'FIRE'), ...START, marcar(3, 1000, { test: 'OFF' })]
    expect(avaliar(comStart).find((r) => r.linha === 3)?.situacao).toBe('certo')
    expect(avaliar([ler, marcar(5, 1, {})]).find((r) => r.linha === 5)?.situacao).toBe('certo')
    expect(avaliar([marcar(5, 1, {})]).find((r) => r.linha === 5)?.situacao).toBe('errado')
  })

  test('item que não foi marcado', () => {
    expect(avaliar([])[0]).toMatchObject({ situacao: 'nao-marcado', segundos: null })
  })
})

describe('preparo da cabine', () => {
  const controles = { chave: ['ON', 'OFF'], 'par-1': ['ON', 'AUTO', 'OFF'], 'par-2': ['ON', 'AUTO', 'OFF'] }

  test('a etapa começa como a anterior terminou', () => {
    const etapas = [{ linhas: [item([['chave', 'ON']])] }, { linhas: [item([['chave', 'OFF']])] }]
    const base = { chave: 'OFF', 'par-1': 'OFF', 'par-2': 'OFF' }
    expect(cabineAntes(etapas, 1, base, molas)['chave']).toBe('ON')
    // A primeira começa como a última deixou o avião.
    expect(cabineAntes(etapas, 0, { ...base, chave: 'ON' }, molas)['chave']).toBe('OFF')
  })

  test('sorteia chaves da etapa para fora da posição, e só elas', () => {
    const certas = { chave: 'ON', 'par-1': 'AUTO', 'par-2': 'AUTO' }
    const sorteada = sortear(passos, certas, controles, molas, () => 0)
    const mudaram = Object.keys(certas).filter(
      (c) => sorteada[c] !== certas[c as keyof typeof certas],
    )
    expect(mudaram).toHaveLength(2)
    for (const c of mudaram) {
      expect(controles[c as keyof typeof controles]).toContain(sorteada[c])
    }
  })

  test('nunca deixa um controle em posição de mola', () => {
    const s = sortear(passos, { start: 'FORA' }, { start: ['FORA', 'DENTRO'] }, molas, () => 0)
    expect(s['start']).toBe('FORA')
  })
})
