import { expect, test } from 'vitest'
import type { LinhaDeRoteiro } from '../../conteudo/esquema'
import { andamento } from '../../src/treino/progresso'
import type { Evento } from '../../src/treino/registro'

// CONTEÚDO FICTÍCIO: serve só para testar a faixa dos procedimentos.

const fonte = { doc: 'FICTÍCIO', rev: 0, pagina: '0' }
const texto = (tipo: 'momento' | 'nota', t: string): LinhaDeRoteiro => ({
  tipo,
  texto: t,
  fonte,
  conferido: false,
})
const chamada = (t: string): LinhaDeRoteiro => ({
  tipo: 'chamada',
  quem: 'PF',
  texto: t,
  fonte,
  conferido: false,
})
const item = (controle?: string, ou?: string[]): LinhaDeRoteiro => ({
  tipo: 'item',
  desafio: 'FICTÍCIO',
  resposta: 'FICTÍCIO',
  acoes: controle ? [{ controle, posicao: 'ON', ...(ou && { ou }) }] : [],
  motivo: null,
  memoria: false,
  fonte,
  conferido: false,
})
const linhas = [
  texto('momento', 'M1'), // 0
  chamada('C1'), // 1
  item('a'), // 2
  chamada('C2'), // 3
  item('b', ['b2']), // 4
  item(), // 5: sem controle, depois da última ação
  texto('momento', 'M2'), // 6
  item(), // 7
  texto('momento', 'M3'), // 8
  item('c'), // 9
]
const mover = (controle: string, posicao = 'ON'): Evento => ({
  tipo: 'mover',
  controle,
  posicao,
  instante: 0,
})
const avancar: Evento = { tipo: 'avancar', instante: 0 }
const ver = (...eventos: Evento[]) => andamento(linhas, eventos, {})

test('mostra o momento e só vai até a próxima ação', () => {
  expect(ver()).toMatchObject({ momento: 0, pendente: 2, visiveis: [1, 2], precisaAvancar: false })
})

test('feita a ação, mostra o trecho seguinte, com o que vem depois da última', () => {
  expect(ver(mover('a'))).toMatchObject({ momento: 0, pendente: 4, visiveis: [3, 4, 5] })
})

test('posição errada não avança; controle alternativo vale', () => {
  expect(ver(mover('a', 'OFF')).pendente).toBe(2)
  expect(ver(mover('a'), mover('b2')).momento).toBe(1)
})

test('o momento passa sozinho quando as ações dele terminam', () => {
  expect(ver(mover('a'), mover('b'))).toMatchObject({ momento: 1 })
})

test('momento sem ação na cabine espera o usuário avançar', () => {
  const e = ver(mover('a'), mover('b'))
  expect(e).toMatchObject({ momento: 1, pendente: null, visiveis: [7], precisaAvancar: true })
  expect(ver(mover('a'), mover('b'), avancar).momento).toBe(2)
})

test('avançar pula o que falta do momento', () => {
  expect(ver(avancar).momento).toBe(1)
})

test('termina depois do último momento', () => {
  expect(ver(mover('a'), mover('b'), avancar, mover('c'))).toMatchObject({
    momento: 3,
    terminou: true,
  })
})
