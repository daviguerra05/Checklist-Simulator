import type { Cabine, Dados } from '../../src/motor/tipos'

// CONTEÚDO FICTÍCIO: serve só para testar o motor. Não vem de manual nenhum.

const linha = (tipo: 'item' | 'nota' | 'caution' | 'warning' | 'divisoria', texto: string) => ({
  tipo,
  texto: `FICTÍCIO ${texto}`,
})

export const dados: Dados = {
  cartao: 'valido',
  grupos: [
    {
      id: 'grupo-a',
      nome: 'FICTÍCIO GRUPO A',
      emergencia: false,
      checklists: [
        {
          id: 'a1',
          nome: 'FICTÍCIO A1',
          linhas: [
            linha('nota', 'nota'), // 0
            linha('item', 'item'), // 1
            linha('caution', 'caution'), // 2
            linha('item', 'item'), // 3
            linha('warning', 'warning'), // 4
            linha('item', 'item'), // 5
            linha('divisoria', 'divisória'), // 6
          ],
        },
        { id: 'a2', nome: 'FICTÍCIO A2', linhas: [linha('item', 'item'), linha('item', 'item')] },
      ],
    },
    {
      id: 'grupo-b',
      nome: 'FICTÍCIO GRUPO B',
      emergencia: false,
      checklists: [
        { id: 'b1', nome: 'FICTÍCIO B1', linhas: [linha('item', 'item')] },
        { id: 'b2', nome: 'FICTÍCIO B2', linhas: [linha('item', 'item')] },
      ],
    },
    {
      id: 'grupo-e',
      nome: 'FICTÍCIO EMERGÊNCIA',
      emergencia: true,
      checklists: [
        { id: 'e1', nome: 'FICTÍCIO E1', linhas: [linha('item', 'item'), linha('item', 'item')] },
        { id: 'e2', nome: 'FICTÍCIO E2', linhas: [linha('item', 'item')] },
      ],
    },
  ],
  controles: {
    'chave-ficticia': ['OFF', 'ON'],
    'knob-ficticio': ['A', 'B', 'C'],
  },
}

export const cabine: Cabine = { 'chave-ficticia': 'OFF', 'knob-ficticio': 'B' }
