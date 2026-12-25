import { describe, expect, test } from 'vitest'
import { lerConfiguracao } from '../../src/configuracao'
import { dados, molas, painelDe, preparar, treinaveis } from '../../src/dados'
import { estadoNoChecklist } from '../../src/motor/motor'
import { ver } from '../../src/motor/ver'
import { caminhoMaisLongo } from '../../src/treino/caminho'
import { proximaAcao } from '../../src/treino/proxima'
import { reduzirSessao, type Sessao } from '../../src/treino/sessao'
import { duracaoDo } from '../../src/treino/useReproducao'

describe('todo checklist abre no MFD', () => {
  test('os 176 da lista, e nenhum checklist do MFD fica de fora', () => {
    const doMfd = dados.grupos.flatMap((g) => g.checklists.map((c) => c.id))
    expect(treinaveis).toHaveLength(176)
    expect(new Set(treinaveis.map((t) => t.mfd)).size).toBe(doMfd.length)
    for (const t of treinaveis) {
      const { alvo, cabine } = preparar(t.id, 1)
      const visao = ver(dados, estadoNoChecklist(dados, cabine, alvo.mfd, true))
      expect(visao.pagina, t.id).not.toBeNull()
    }
  })
  test('página de emergência aberta direto ainda volta com RETURN', () => {
    const { cabine } = preparar('cas-hyd-lo-pres', 1)
    expect(ver(dados, estadoNoChecklist(dados, cabine, 'cas-hyd-lo-pres', true)).teclas.RETURN).toBe(true)
  })
})

test('com decisão, o treino segue o caminho com mais itens', () => {
  // ELEC EMERGENCY: no Yes o checklist acaba; o procedimento está no No.
  const linhas = dados.grupos.flatMap((g) => g.checklists).find((c) => c.id === 'cas-elec-emergency')!.linhas
  const caminho = caminhoMaisLongo(linhas)
  expect(caminho.has(2)).toBe(false)
  expect(caminho.has(6)).toBe(true)
  const cobrados = treinaveis.find((t) => t.id === 'cas-gia-1-fail')!.linhas
  expect(cobrados.some((l) => l.tipo === 'item')).toBe(true)
})

describe('próxima ação', () => {
  const comecar = (id: string): Sessao => {
    const { alvo, cabine } = preparar(id, 1)
    const apagada = { ...cabine, 'batt-1': 'OFF', 'batt-2': 'OFF', test: 'OFF' }
    return { motor: estadoNoChecklist(dados, apagada, alvo.mfd, true), treino: null, gestos: [] }
  }
  const linhasDe = (s: Sessao) =>
    dados.grupos.flatMap((g) => g.checklists).find((c) => c.id === s.motor.local.checklist)!.linhas
  const alvo = (s: Sessao) => proximaAcao(linhasDe(s), s.motor, s.gestos, molas)
  const mover = (s: Sessao, controle: string, posicao: string) =>
    reduzirSessao(dados, s, { tipo: 'motor', comando: { tipo: 'mover', controle, posicao }, instante: 0 })
  const ent = (s: Sessao) =>
    reduzirSessao(dados, s, { tipo: 'motor', comando: { tipo: 'ent' }, instante: 0 })

  test('par vale em qualquer ordem, e com tudo feito o destaque vai para ENT', () => {
    let s = comecar('power-up')
    expect(alvo(s)).toEqual({ tipo: 'controles', ids: ['batt-1', 'batt-2'] })
    s = mover(s, 'batt-2', 'ON')
    expect(alvo(s)).toEqual({ tipo: 'controles', ids: ['batt-1'] })
    s = mover(s, 'batt-1', 'ON')
    expect(alvo(s)).toEqual({ tipo: 'tecla', tecla: 'ENT' })
    // GPU: a posição é a que o voo exigir, então basta conferir pelo nome.
    s = ent(s)
    expect(alvo(s)).toEqual({ tipo: 'controles', ids: ['gpu'] })
    s = reduzirSessao(dados, s, { tipo: 'conferir', controle: 'gpu', instante: 0 })
    expect(alvo(s)).toEqual({ tipo: 'tecla', tecla: 'ENT' })
  })

  test('no TEST, um gesto por vez, na ordem', () => {
    let s = comecar('before-start')
    while (JSON.stringify(alvo(s)) !== '{"tipo":"controles","ids":["test"]}') s = ent(s)
    const vistos: string[] = []
    for (const p of ['FIRE', 'START', 'ANN', 'START', 'STALL PROT', 'START', 'OFF']) {
      const a = alvo(s)
      vistos.push(a?.tipo === 'controles' ? a.ids.join() : '')
      if (p === 'START') s = mover(mover(s, 'test-start', 'PUSHED IN'), 'test-start', 'PUSHED OUT')
      else s = mover(s, 'test', p)
    }
    expect(vistos).toEqual(['test', 'test-start', 'test', 'test-start', 'test', 'test-start', 'test'])
    expect(alvo(s)).toEqual({ tipo: 'tecla', tecla: 'ENT' })
  })

  test('item que se lê no MFD leva a SYSTEM, à página e de volta', () => {
    let s = comecar('before-start')
    const tecla = (t: 'SYSTEM' | 'FUEL') => {
      s = reduzirSessao(dados, s, { tipo: 'motor', comando: { tipo: 'tecla', tecla: t }, instante: 0 })
    }
    for (let i = 0; i < 3; i++) s = ent(s)
    expect(alvo(s)).toEqual({ tipo: 'tecla', tecla: 'SYSTEM' })
    tecla('SYSTEM')
    expect(alvo(s)).toEqual({ tipo: 'tecla', tecla: 'FUEL' })
    tecla('FUEL')
    expect(alvo(s)).toEqual({ tipo: 'tecla', tecla: 'CHKLIST' })
  })

  test('todo controle destacado está em algum painel', () => {
    for (const c of dados.grupos.flatMap((g) => g.checklists)) {
      for (const [linha, l] of c.linhas.entries()) {
        if (l.tipo !== 'item') continue
        const motor = estadoNoChecklist(dados, preparar('power-up', 1).cabine, c.id, true)
        const a = proximaAcao(
          c.linhas, { ...motor, local: { ...motor.local, cursor: { em: 'item', linha } } }, [], molas,
        )
        expect(a, c.id).not.toBeNull()
        if (a?.tipo === 'controles') for (const id of a.ids) expect(painelDe(id), id).toBeDefined()
      }
    }
  })
})

test('o intervalo entra só entre um item e o próximo; a localização some com o destaque desligado', () => {
  const quadros = [
    { linha: 0, localizar: true, duracao: 1400 },
    { linha: 0, duracao: 600 },
    { linha: 1, duracao: 500 },
  ] as never
  const com = { destaque: true, intervalo: 5 }
  expect([0, 1, 2].map((i) => duracaoDo(quadros, i, com))).toEqual([1400, 5600, 500])
  expect(duracaoDo(quadros, 0, { ...com, destaque: false })).toBe(0)
})

test('configuração estragada volta ao padrão, campo a campo', () => {
  const padrao = { destaque: true, sinoticos: true, intervalo: 2 }
  expect(lerConfiguracao(null)).toEqual(padrao)
  expect(lerConfiguracao('{{')).toEqual(padrao)
  expect(lerConfiguracao('{"destaque":false,"intervalo":99}')).toEqual({ ...padrao, destaque: false })
})
