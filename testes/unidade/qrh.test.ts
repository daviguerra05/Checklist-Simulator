import { describe, expect, test } from 'vitest'
import { dados, mensagensCas } from '../../src/dados'

const checklists = dados.grupos.flatMap((g) => g.checklists)
const achar = (nome: string) => checklists.find((c) => c.nome === nome)!
/** Para onde cada pergunta leva quando a resposta é No. */
const destinos = (nome: string) => {
  const { linhas } = achar(nome)
  return linhas.flatMap((l) => {
    if (l.tipo !== 'decisao') return []
    const alvo = linhas[l.destino]!
    return [[l.texto, 'desafio' in alvo ? alvo.desafio : 'texto' in alvo ? alvo.texto : alvo.tipo]]
  })
}

test('os blocos do QRH são grupos do MFD: gelo no normal, o resto por EMERGCY', () => {
  expect(dados.grupos.map((g) => [g.nome, g.emergencia, g.checklists.length])).toEqual([
    ['Normal', false, 13],
    ['Normal - Operation in Icing Conditions', false, 15],
    ['Smoke', true, 3],
    ['Non-Annunciated', true, 30],
    ['Airplane General (Doors & Baggage Compartment)', true, 4],
    ['AMS (Air Conditioning, Pneumatics & Pressurization)', true, 12],
    ['Automatic Flight', true, 6],
    ['Electrical', true, 11],
    ['Engine', true, 11],
    ['Fire Protection', true, 3],
    ['Flight Controls', true, 5],
    ['Flight Instruments, COMM & NAV', true, 16],
    ['Fuel', true, 6],
    ['Hydraulic', true, 2],
    ['Ice & Rain Protection', true, 3],
    ['Landing Gear & Brakes', true, 6],
    ['Oxygen', true, 3],
    ['Warning', true, 9],
  ])
})

describe('setas do QRH, conferidas na imagem da página', () => {
  test('decisão dentro de decisão: o No de dentro se junta ao de fora', () => {
    expect(destinos('BATT DISCHARGE')).toEqual([
      ['BATT 1 OR BATT 2 VOLTAGE OUT OF RANGE (YELLOW COLOR)?', 'LAND AS SOON AS POSSIBLE.'],
      ['BATT DISCHARGE MESSAGE EXTINGUISHES?', 'LAND AS SOON AS POSSIBLE.'],
    ])
    expect(destinos('BLEED 1 LEAK')[2]).toEqual([
      'BLEED 1 LEAK MESSAGE EXTINGUISHES?',
      'Oxygen Masks',
    ])
  })

  test('páginas com setas tracejadas', () => {
    expect(destinos('HYD LO PRES')).toEqual([
      ['HYD LO PRES MESSAGE PERSISTS?', 'END'],
      ['IS LANDING GEAR OUT OF UPLOCK POSITION?', 'For LANDING:'],
      ['BRK FAIL MESSAGE DISPLAYED?', 'Main Brakes'],
    ])
    const lg = achar('LG LEVER DISAG').linhas
    const dentro = lg.find((l) => l.tipo === 'decisao' && l.texto.startsWith('AFTER LDG'))!
    const alvo = dentro.tipo === 'decisao' ? dentro.destino : -1
    // O segundo LDG GEAR Lever, depois de PARTIAL OR GEAR UP LANDING.
    expect(lg[alvo - 1]?.tipo).toBe('fim')
    expect(lg[alvo + 1]).toMatchObject({ desafio: 'Airspeed', resposta: 'MAX 180 KIAS' })
  })

  test('linhas de mesmo texto não confundem o destino', () => {
    const { linhas } = achar('LOSS OF FUEL QUANTITY INDICATION')
    const decisao = linhas.findIndex((l) => l.tipo === 'decisao')
    const l = linhas[decisao]!
    expect(l.tipo === 'decisao' && l.destino > decisao).toBe(true)
  })
})

test('itens da caixa do QRH são de memória', () => {
  const memoria = achar('CAB ALTITUDE HI').linhas.flatMap((l) =>
    l.tipo === 'item' && l.memoria ? [l.desafio] : [],
  )
  expect(memoria).toEqual([
    'Oxygen Masks',
    'Communication',
    'SIGNS/OUTLET Switch',
    'Altitude',
    'Thrust Levers',
    'Airspeed',
    'LDG GEAR Lever',
    'Transponder',
    'ATC',
  ])
})

test('sem chave de speed brake nem procedimento de spoiler', () => {
  expect(JSON.stringify(checklists)).not.toMatch(/SPEED BRAKE Switch|GSPLR|SPDBRK|GND SPLR/)
  expect(JSON.stringify(mensagensCas)).not.toMatch(/SPDBRK|SPLR|SPOILER/)
})

test('toda mensagem CAS abre o próprio procedimento, ou é só de atenção', () => {
  expect(mensagensCas).toHaveLength(162)
  for (const m of mensagensCas) {
    if (m.checklist === null) continue
    const nome = checklists.find((c) => c.id === m.checklist)!.nome
    expect([nome, nome.replace('1 (2)', '1'), nome.replace('1 (2)', '2')]).toContain(m.mensagem)
  }
  expect(mensagensCas.find((m) => m.mensagem === 'E2 FIRE')).toMatchObject({
    nivel: 'warning',
    checklist: 'cas-e1-2-fire',
  })
  expect(mensagensCas.filter((m) => m.checklist === null)).toHaveLength(38)
})
