import { describe, expect, test } from 'vitest'
import { esquemaPainel, type Painel, TIPOS_DE_CONTROLE } from '../../cabine/esquema'

const arquivos = import.meta.glob('../../cabine/*.json', { eager: true, import: 'default' })
const paineis = Object.values(arquivos).map((a): Painel => esquemaPainel.parse(a))
const controles = paineis.flatMap((p) => p.controles)

test('cada arquivo tem o nome do seu painel, e nenhum id se repete', () => {
  expect(Object.keys(arquivos)).toEqual(paineis.map((p) => `../../cabine/${p.id}.json`))
  const ids = controles.map((c) => c.id)
  expect(new Set(ids).size).toBe(ids.length)
})

test('os seis tipos de controle aparecem na cabine', () => {
  expect(new Set(controles.map((c) => c.tipo))).toEqual(new Set(TIPOS_DE_CONTROLE))
})

test('nenhum painel cobre outro', () => {
  for (const [i, a] of paineis.entries()) {
    for (const b of paineis.slice(i + 1)) {
      const separados =
        a.x + a.largura <= b.x ||
        b.x + b.largura <= a.x ||
        a.y + a.altura <= b.y ||
        b.y + b.altura <= a.y
      expect(separados, `${a.id} x ${b.id}`).toBe(true)
    }
  }
})

test('sem speed brake', () => {
  expect(JSON.stringify(paineis)).not.toMatch(/speed.?brake/i)
})

describe('o esquema recusa', () => {
  const painel = paineis[0]!
  const com = (mudanca: object) => {
    const [primeiro, ...resto] = painel.controles
    return esquemaPainel.safeParse({ ...painel, controles: [{ ...primeiro, ...mudanca }, ...resto] })
  }
  test.each([
    ['posição repetida', { posicoes: ['OFF', 'OFF'] }],
    ['uma posição só', { posicoes: ['OFF'] }],
    ['mola para posição inexistente', { mola: { OFF: 'NÃO EXISTE' } }],
    ['controle fora do painel', { x: 120 }],
    ['tipo desconhecido', { tipo: 'roda' }],
  ])('%s', (_nome, mudanca) => {
    expect(com({}).success).toBe(true)
    expect(com(mudanca).success).toBe(false)
  })
})
