import { describe, expect, test } from 'vitest'
import { cabineInicial, dados, molas, preparar } from '../../src/dados'
import { eletrico, telasEnergizadas } from '../../src/sistemas/eletrico'
import { controlesComSistema, diferencas, explicar, mudou, SISTEMAS } from '../../src/sistemas/sistemas'

const parado = {
  ...cabineInicial,
  'batt-1': 'OFF',
  'batt-2': 'OFF',
  gpu: 'PUSHED OUT',
  'gen-1': 'AUTO',
  'gen-2': 'AUTO',
  'bus-tie': 'AUTO',
  'elec-emer': 'PUSHED OUT',
  'start-stop-1': 'STOP',
  'start-stop-2': 'STOP',
  'shutoff-1': 'PUSHED OUT',
  'shutoff-2': 'PUSHED OUT',
  'ldg-gear': 'DN',
}
const baterias = { ...parado, 'batt-1': 'ON', 'batt-2': 'ON' }
const motores = { ...baterias, 'start-stop-1': 'RUN', 'start-stop-2': 'RUN' }
const barras = (cabine: Record<string, string>) => {
  const { dc1, dc2, central, emer, shed } = eletrico(cabine)
  return { dc1, dc2, central, emer, shed }
}

describe('barramentos, conforme as figuras do POH-2761, 6-04-40', () => {
  test('desenergizado (p. 3): nada além das HOT BATT BUS', () => {
    expect(barras(parado)).toEqual({ dc1: null, dc2: null, central: null, emer: null, shed: null })
    expect(SISTEMAS.eletrico.ler(parado)['HOT BUS 1']!.ativo).toBe(true)
  })
  test('baterias (p. 4): tudo menos a SHED BUS', () => {
    expect(barras(baterias)).toEqual({ dc1: 'BATT', dc2: 'BATT', central: 'BATT', emer: 'BATT', shed: null })
  })
  test('uma bateria: só a ligação da própria chave', () => {
    expect(barras({ ...parado, 'batt-1': 'ON' })).toMatchObject({ emer: 'BATT', central: null, dc1: null })
    expect(barras({ ...parado, 'batt-2': 'ON' })).toMatchObject({ emer: null, central: 'BATT', dc2: null })
  })
  test('operação normal (p. 5): cada gerador no seu lado, com CENTRAL e SHED no 2', () => {
    expect(barras(motores)).toEqual({
      dc1: 'GEN 1', emer: 'GEN 1', dc2: 'GEN 2', central: 'GEN 2', shed: 'GEN 2',
    })
  })
  test('GPU (p. 6): alimenta tudo, e os geradores esperam ela sair', () => {
    const tudo = { dc1: 'GPU', dc2: 'GPU', central: 'GPU', emer: 'GPU', shed: 'GPU' }
    expect(barras({ ...parado, gpu: 'PUSHED IN' })).toEqual(tudo)
    expect(barras({ ...motores, gpu: 'PUSHED IN' })).toEqual(tudo)
  })
  test.each([1, 2] as const)('sem o gerador %i (p. 8 e 9): o outro assume, sem a SHED BUS', (m) => {
    const outro = `GEN ${m === 1 ? 2 : 1}`
    expect(barras({ ...motores, [`gen-${m}`]: 'OFF' })).toEqual({
      dc1: outro, dc2: outro, central: outro, emer: outro, shed: null,
    })
  })
  test('emergência elétrica (p. 10): só EMERGENCY e CENTRAL, pelas baterias', () => {
    const so = { dc1: null, dc2: null, central: 'BATT', emer: 'BATT', shed: null }
    expect(barras({ ...motores, 'gen-1': 'OFF', 'gen-2': 'OFF', 'ldg-gear': 'UP' })).toEqual(so)
    expect(barras({ ...baterias, 'elec-emer': 'PUSHED IN' })).toEqual(so)
  })
  test('BUS TIE isola o lado sem gerador', () => {
    expect(barras({ ...motores, 'gen-2': 'OFF', 'bus-tie': '2 OPEN' })).toMatchObject({
      dc1: 'GEN 1', central: 'GEN 1', dc2: null,
    })
    expect(barras({ ...motores, 'gen-1': 'OFF', 'bus-tie': '1 OPEN' })).toMatchObject({
      dc1: null, central: 'GEN 2', dc2: 'GEN 2', emer: 'BATT',
    })
  })
})

test('as telas seguem os barramentos', () => {
  expect(telasEnergizadas(parado)).toEqual({ pfd1: false, mfd: false, pfd2: false })
  expect(telasEnergizadas({ ...parado, 'batt-1': 'ON' })).toEqual({ pfd1: true, mfd: false, pfd2: false })
  expect(telasEnergizadas(baterias)).toEqual({ pfd1: true, mfd: true, pfd2: true })
  expect(telasEnergizadas({ ...parado, gpu: 'PUSHED IN' })).toEqual({ pfd1: true, mfd: true, pfd2: true })
  // QRH-2658 rev. 12, EAP4-7: na emergência elétrica, PFD 2 e MFD apagam.
  expect(telasEnergizadas({ ...baterias, 'ldg-gear': 'UP' })).toEqual({ pfd1: true, mfd: false, pfd2: false })
})

test('toda posição de chave com sistema tem explicação e muda algo no esquema em alguma situação', () => {
  const faltam: string[] = []
  for (const cadastrado of controlesComSistema) {
    for (const id of [cadastrado.replace('#', '1'), cadastrado.replace('#', '2')]) {
      for (const p of dados.controles[id] ?? [`${id} inexistente`]) {
        if (p !== 'NEUTRO' && !explicar(id, p)) faltam.push(`${id}: ${p}`)
      }
    }
  }
  expect(faltam).toEqual([])
  expect(explicar('gen-2', 'OFF')!.texto).toContain('gerador 2')
})

test('sangria: OFF VENT só abre o ar externo em voo; um lado basta para as duas linhas', () => {
  const ler = SISTEMAS.pneumatico.ler
  expect(ler({ ...motores, bleed: '1' })).toMatchObject({
    'PRSOV 1': { valor: 'aberta' }, 'PRSOV 2': { valor: 'fechada' }, CABIN: { valor: 'com sangria' },
  })
  expect(ler({ ...motores, bleed: 'OFF VENT' })['RAM AIR']!.ativo).toBe(false)
  expect(ler({ ...motores, bleed: 'OFF VENT', 'ldg-gear': 'UP' })['RAM AIR']!.ativo).toBe(true)
})

test('a janela reconhece o gesto, não a volta da mola, e lista só o que mudou', () => {
  expect(mudou(parado, { ...parado, 'batt-1': 'ON' })).toBe('batt-1')
  expect(mudou(parado, { ...parado, nav: 'ON' })).toBeUndefined()
  const start = { ...parado, 'start-stop-1': 'START' }
  expect(mudou(parado, start)).toBe('start-stop-1')
  expect(molas['start-stop-1']).toEqual({ START: 'RUN' })
  expect(mudou(start, { ...start, 'start-stop-1': 'RUN' })).toBeUndefined()

  const { ler } = SISTEMAS.eletrico
  expect(diferencas(ler(parado), ler({ ...parado, 'batt-1': 'ON' }))).toEqual([
    ['BATT 1', 'ligada'],
    ['EMER BUS', '24 V'],
  ])
})

test('em voo normal, os dois geradores estão na linha', () => {
  expect(barras(preparar('cas-gen-ovld', 1).cabine)).toMatchObject({ dc1: 'GEN 1', dc2: 'GEN 2' })
})
