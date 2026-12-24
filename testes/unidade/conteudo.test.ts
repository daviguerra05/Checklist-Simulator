import { describe, expect, test } from 'vitest'
import beforeStart from '../../conteudo/before-start.json'
import inspecao from '../../conteudo/cockpit-cabin-safety-inspection.json'
import powerUp from '../../conteudo/power-up.json'
import { esquemaChecklist } from '../../conteudo/esquema'
import { cabineInicial, montarDados, paineis } from '../../src/dados'

test.each([inspecao, powerUp, beforeStart])('$nome segue o esquema', (checklist) => {
  expect(() => esquemaChecklist.parse(checklist)).not.toThrow()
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
    const { acoes: _, ...item } = { acoes: null, ...beforeStart.linhas[0]! }
    const linhas = [{ ...item, acoes: [{ controle, posicao }] }]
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
      .linhas.flatMap((l) => (l.tipo === 'item' ? (l.acoes ?? []) : []))
    const prontos = acoes.filter((a) => a.posicao === cabineInicial[a.controle])
    expect(prontos).toEqual([])
  })

  test.each([inspecao, powerUp])('todo item de $nome diz o que pede na cabine', (checklist) => {
    const itens = esquemaChecklist.parse(checklist).linhas.filter((l) => l.tipo === 'item')
    expect(itens.filter((i) => !i.acoes)).toEqual([])
  })
})
