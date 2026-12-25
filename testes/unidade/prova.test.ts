import { expect, test } from 'vitest'
import { preparar, treinaveis } from '../../src/dados'
import { sortearProva } from '../../src/treino/prova'

test('a prova sorteia uma etapa, um procedimento e uma emergência', () => {
  const ordens = new Set<string>()
  for (let semente = 0; semente < 40; semente++) {
    let n = semente * 7919
    const { fila } = sortearProva(treinaveis.filter((t) => t.naProva), () => {
      n = (n * 1103515245 + 12345) % 2147483648
      return n / 2147483648
    })
    const tipos = fila.map((id) => treinaveis.find((t) => t.id === id)!.tipo)
    expect([...tipos].sort()).toEqual(['emergencia', 'etapa', 'procedimento'])
    ordens.add(tipos.join())
  }
  expect(ordens.size).toBeGreaterThan(1)
})

test('o motor sorteado define a chave cobrada e o texto da situação', () => {
  for (const motor of [1, 2] as const) {
    const { alvo } = preparar('fogo-em-voo', motor)
    const texto = JSON.stringify(alvo.linhas)
    expect(texto).toContain(`ENGINE ${motor} FIRE`)
    expect(texto).toContain(`shutoff-${motor}`)
    expect(texto).not.toContain('#')
  }
})

test('a cabine de partida é a do momento do voo', () => {
  expect(preparar('decolagem', 1).cabine).toMatchObject({
    'ldg-gear': 'DN',
    flap: '1',
    'start-stop-1': 'RUN',
    'parking-brake': 'RELEASED',
    'batt-1': 'ON',
  })
  expect(preparar('descida-de-emergencia', 1).cabine).toMatchObject({
    'ldg-gear': 'UP',
    'thrust-1': 'CON/CLB',
    'start-stop-1': 'RUN',
  })
})

test('emergência só traz itens de memória, e nenhum texto cita speed brake', () => {
  for (const t of treinaveis.filter((x) => x.tipo === 'emergencia')) {
    const itens = t.linhas.filter((l) => l.tipo === 'item')
    expect(itens.every((l) => l.tipo === 'item' && l.memoria)).toBe(true)
  }
  // As notas do QRH citam "If speed brake is not deployed", que vale para este avião.
  const itens = treinaveis.flatMap((t) => t.linhas.filter((l) => l.tipo === 'item'))
  expect(JSON.stringify(itens)).not.toMatch(/speed.?brake|spoiler/i)
})
