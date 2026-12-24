import { describe, expect, test } from 'vitest'
import beforeStart from '../../conteudo/before-start.json'
import inspecao from '../../conteudo/cockpit-cabin-safety-inspection.json'
import { esquemaChecklist } from '../../conteudo/esquema'
import { cabineInicial, dados, montarDados, paineis } from '../../src/dados'

test('as 12 etapas do voo e turbulência estão no MFD, na ordem', () => {
  expect(dados.grupos[0]!.checklists.map((c) => c.nome)).toEqual([
    'COCKPIT/CABIN SAFETY INSPECTION',
    'POWER UP',
    'BEFORE START',
    'AFTER START',
    'BEFORE TAKEOFF',
    'AFTER TAKEOFF/CLIMB',
    'DESCENT',
    'APPROACH',
    'BEFORE LANDING',
    'AFTER LANDING',
    'SHUTDOWN',
    'LEAVING THE AIRPLANE',
    'TURBULENT AIR PENETRATION',
  ])
})

test('todo arquivo de conteudo/ segue o esquema e está no MFD', () => {
  const arquivos = import.meta.glob('../../conteudo/*.json', { eager: true, import: 'default' })
  const ids = Object.values(arquivos).map((a) => esquemaChecklist.parse(a).id)
  expect(ids.sort()).toEqual(dados.grupos[0]!.checklists.map((c) => c.id).sort())
})

test('linha sem fonte, com campo desconhecido ou resposta vazia é recusada', () => {
  const [linha] = beforeStart.linhas
  const com = (outra: object) => esquemaChecklist.safeParse({ ...beforeStart, linhas: [outra] })
  expect(com({ ...linha }).success).toBe(true)
  expect(com({ ...linha, fonte: undefined }).success).toBe(false)
  expect(com({ ...linha, respondidoPor: 'FICTÍCIO' }).success).toBe(false)
  expect(com({ ...linha, resposta: '' }).success).toBe(false)
})

describe('ligação dos itens com a cabine', () => {
  const comAcao = (controle: string, posicao: string | null) => {
    const linhas = [{ ...beforeStart.linhas[0]!, acoes: [{ controle, posicao }] }]
    return () => montarDados([esquemaChecklist.parse({ ...beforeStart, linhas })], paineis)
  }

  test('controle ou posição inexistente gera erro, e por isso quebra o build', () => {
    expect(comAcao('batt-1', 'ON')).not.toThrow()
    expect(comAcao('gpu', null)).not.toThrow()
    expect(comAcao('nao-existe', null)).toThrow('nao-existe')
    expect(comAcao('batt-1', 'AUTO')).toThrow('AUTO')
  })

  test('todo controle cobrado na inspeção começa fora da posição pedida', () => {
    const acoes = esquemaChecklist
      .parse(inspecao)
      .linhas.flatMap((l) => (l.tipo === 'item' ? l.acoes : []))
    const prontos = acoes.filter((a) => a.posicao === cabineInicial[a.controle])
    expect(prontos).toEqual([])
  })

  test('combustível, oxigênio e portas do BEFORE START se leem no MFD', () => {
    const lidos = esquemaChecklist
      .parse(beforeStart)
      .linhas.flatMap((l) => (l.tipo === 'item' && l.consulta ? [[l.desafio, l.consulta]] : []))
    expect(lidos).toEqual([
      ['Fuel Quantity and Balance', 'FUEL'],
      ['Oxygen Pressure for Dispatch', 'STATUS'],
      ['Doors', 'STATUS'],
    ])
  })
})
