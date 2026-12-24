import { describe, expect, test } from 'vitest'
import { estadoInicial, executar } from '../../src/motor/motor'
import type { Comando, Dados, Estado, Tecla } from '../../src/motor/tipos'
import { ver } from '../../src/motor/ver'
import { cabine, dados } from './ficticios'

const ENT: Comando = { tipo: 'ent' }
const CLR: Comando = { tipo: 'clr' }
const tecla = (t: Tecla): Comando => ({ tipo: 'tecla', tecla: t })
const CHECK = tecla('CHECK')
const GRANDE_DESCE: Comando = { tipo: 'fms', knob: 'grande', giro: 1 }
const GRANDE_SOBE: Comando = { tipo: 'fms', knob: 'grande', giro: -1 }
const PEQUENO_DESCE: Comando = { tipo: 'fms', knob: 'pequeno', giro: 1 }
const PEQUENO_SOBE: Comando = { tipo: 'fms', knob: 'pequeno', giro: -1 }

const fazer = (estado: Estado, ...comandos: Comando[]) =>
  comandos.reduce((e, c) => executar(dados, e, c), estado)

/** Página aberta no primeiro item de A1. Os itens de A1 estão nas linhas 1, 3 e 5. */
const abrir = () => fazer(estadoInicial(dados, cabine), tecla('CHKLIST'))
const pagina = (estado: Estado) => {
  const p = ver(dados, estado).pagina
  if (!p) throw new Error('página fechada')
  return p
}
const item = (linha: number) => ({ em: 'item', linha })

describe('regra 1: knob grande troca o campo, pequeno percorre as opções, ENT confirma', () => {
  test('a página abre no primeiro item', () => {
    expect(abrir().local).toEqual({ grupo: 'grupo-a', checklist: 'a1', cursor: item(1) })
  })

  test('o grande sobe do primeiro item para CHECKLIST e depois GROUP, e para ali', () => {
    const campo = fazer(abrir(), GRANDE_SOBE)
    expect(campo.local.cursor).toEqual({ em: 'checklist', opcao: 0 })
    expect(pagina(campo).checklist.selecionado).toBe(true)

    const grupo = fazer(campo, GRANDE_SOBE)
    expect(grupo.local.cursor).toEqual({ em: 'grupo', opcao: 0 })
    expect(pagina(grupo).grupo.selecionado).toBe(true)
    expect(fazer(grupo, GRANDE_SOBE).local.cursor).toEqual({ em: 'grupo', opcao: 0 })
  })

  test('o pequeno mostra a opção sem trocar de checklist; ENT confirma e vai ao primeiro item', () => {
    const emVista = fazer(abrir(), GRANDE_SOBE, PEQUENO_DESCE)
    expect(pagina(emVista).checklist.nome).toBe('FICTÍCIO A2')
    expect(emVista.local.checklist).toBe('a1')

    expect(fazer(emVista, ENT).local).toEqual({
      grupo: 'grupo-a',
      checklist: 'a2',
      cursor: item(0),
    })
  })

  test('confirmar o grupo abre o primeiro checklist dele e passa ao campo CHECKLIST', () => {
    const e = fazer(abrir(), GRANDE_SOBE, GRANDE_SOBE, PEQUENO_DESCE)
    expect(pagina(e).grupo.nome).toBe('FICTÍCIO GRUPO B')
    expect(e.local.grupo).toBe('grupo-a')
    expect(fazer(e, ENT).local).toEqual({
      grupo: 'grupo-b',
      checklist: 'b1',
      cursor: { em: 'checklist', opcao: 0 },
    })
  })

  test('sair do campo sem ENT descarta a opção em vista', () => {
    const e = fazer(abrir(), GRANDE_SOBE, PEQUENO_DESCE, GRANDE_DESCE)
    expect(e.local).toEqual(abrir().local)
    expect(fazer(e, GRANDE_SOBE).local.cursor).toEqual({ em: 'checklist', opcao: 0 })
  })

  test('as opções param nas pontas e GROUP não oferece grupo de emergência', () => {
    const grupo = fazer(abrir(), GRANDE_SOBE, GRANDE_SOBE)
    expect(fazer(grupo, PEQUENO_SOBE).local.cursor).toEqual({ em: 'grupo', opcao: 0 })
    const ultimo = fazer(grupo, PEQUENO_DESCE, PEQUENO_DESCE, PEQUENO_DESCE)
    expect(pagina(ultimo).grupo.nome).toBe('FICTÍCIO GRUPO B')
  })
})

describe('regra 2: ENT ou CHECK marca, o item fica verde e o cursor desce', () => {
  test.each([
    ['ENT', ENT],
    ['CHECK', CHECK],
  ])('%s', (_nome, comando) => {
    const e = fazer(abrir(), comando)
    expect(e.marcados['a1']).toEqual([1])
    expect(e.local.cursor).toEqual(item(3))
    expect(pagina(e).linhas[1]).toMatchObject({ marcada: true, selecionada: false, cor: 'verde' })
    expect(pagina(e).linhas[3]).toMatchObject({ marcada: false, selecionada: true, cor: 'branco' })
    expect(pagina(e).linhas[5]).toMatchObject({ marcada: false, cor: 'azul-claro' })
  })

  test('ENT em item já marcado mantém a marca e desce', () => {
    const e = fazer(abrir(), ENT, PEQUENO_SOBE, ENT)
    expect(e.marcados['a1']).toEqual([1])
    expect(e.local.cursor).toEqual(item(3))
  })

  test('as linhas sem marcação têm a cor do guia', () => {
    const cores = pagina(abrir()).linhas.map((l) => l.cor)
    expect(cores).toEqual([
      'cinza',
      'branco',
      'amarelo',
      'azul-claro',
      'vermelho',
      'azul-claro',
      null,
    ])
  })
})

describe('regra 3: em item marcado, CHECK vira UNCHECK; CLR também desmarca', () => {
  test('o rótulo acompanha o item selecionado', () => {
    expect(pagina(abrir()).rotuloCheck).toBe('CHECK')
    const marcado = fazer(abrir(), ENT, PEQUENO_SOBE)
    expect(pagina(marcado).rotuloCheck).toBe('UNCHECK')
    expect(pagina(marcado).linhas[1]).toMatchObject({ marcada: true, cor: 'branco' })
  })

  test.each([
    ['UNCHECK', CHECK],
    ['CLR', CLR],
  ])('%s desmarca e o cursor fica no item', (_nome, comando) => {
    const e = fazer(abrir(), ENT, ENT, PEQUENO_SOBE, comando)
    expect(e.marcados['a1']).toEqual([1])
    expect(e.local.cursor).toEqual(item(3))
    expect(pagina(e).rotuloCheck).toBe('CHECK')
  })

  test('CLR em item não marcado não faz nada', () => {
    expect(fazer(abrir(), CLR)).toEqual(abrir())
  })
})

describe('regra 4: os dois knobs percorrem os itens sem marcar', () => {
  test.each([
    ['grande', GRANDE_DESCE, GRANDE_SOBE],
    ['pequeno', PEQUENO_DESCE, PEQUENO_SOBE],
  ])('%s: pula notas, chega ao fim, para ali e volta', (_nome, desce, sobe) => {
    const e = fazer(abrir(), desce)
    expect(e.local.cursor).toEqual(item(3))
    const fim = fazer(e, desce, desce)
    expect(fim.local.cursor).toEqual({ em: 'fim' })
    expect(fazer(fim, desce).local.cursor).toEqual({ em: 'fim' })
    expect(fazer(fim, sobe).local.cursor).toEqual(item(5))
    expect(fim.marcados).toEqual({})
  })

  test('o pequeno para no primeiro item: só o grande vai aos campos', () => {
    expect(fazer(abrir(), PEQUENO_SOBE).local.cursor).toEqual(item(1))
  })
})

describe('regra 5: com tudo marcado aparece *Checklist Finished* em verde', () => {
  test('a mensagem só aparece no último item, e o cursor vai para GO TO NEXT CHECKLIST?', () => {
    const quase = fazer(abrir(), ENT, ENT)
    expect(pagina(quase).mensagem).toBeNull()

    const pronto = fazer(quase, ENT)
    expect(pagina(pronto).mensagem).toEqual({ texto: '*Checklist Finished*', cor: 'verde' })
    expect(pagina(pronto).fim).toEqual({ texto: 'GO TO NEXT CHECKLIST?', selecionado: true })
  })

  test('completar fora de ordem também leva direto ao fim', () => {
    const e = fazer(abrir(), PEQUENO_DESCE, ENT, ENT, PEQUENO_SOBE, PEQUENO_SOBE, PEQUENO_SOBE, ENT)
    expect(e.marcados['a1']).toHaveLength(3)
    expect(e.local.cursor).toEqual({ em: 'fim' })
  })

  test('desmarcar um item tira a mensagem', () => {
    const e = fazer(abrir(), ENT, ENT, ENT, PEQUENO_SOBE, CLR)
    expect(pagina(e).mensagem).toBeNull()
  })
})

describe('regra 6: chegar ao fim com pendência mostra *CHECKLIST NOT FINISHED* em amarelo', () => {
  const comPendencia = () => fazer(abrir(), ENT, PEQUENO_DESCE, ENT)

  test('a mensagem aparece no fim e some ao voltar aos itens', () => {
    const e = comPendencia()
    expect(e.local.cursor).toEqual({ em: 'fim' })
    expect(pagina(e).mensagem).toEqual({ texto: '*CHECKLIST NOT FINISHED*', cor: 'amarelo' })
    expect(pagina(fazer(e, PEQUENO_SOBE)).mensagem).toBeNull()
  })

  test('ENT avança mesmo assim, e as marcas ficam guardadas', () => {
    const e = fazer(comPendencia(), ENT)
    expect(e.local).toEqual({ grupo: 'grupo-a', checklist: 'a2', cursor: item(0) })
    expect(e.marcados['a1']).toEqual([1, 5])
  })
})

describe('regra 7: RETURN volta da emergência ao checklist anterior', () => {
  const emergencia = () => fazer(abrir(), ENT, tecla('EMERGCY'))

  test('EMERGCY leva à escolha do checklist de emergência', () => {
    const e = emergencia()
    expect(e.local).toEqual({
      grupo: 'grupo-e',
      checklist: 'e1',
      cursor: { em: 'checklist', opcao: 0 },
    })
    expect(fazer(e, PEQUENO_DESCE, ENT).local.checklist).toBe('e2')
  })

  test('RETURN volta ao mesmo item, com as marcas dos dois checklists', () => {
    const e = fazer(emergencia(), ENT, ENT, tecla('RETURN'))
    expect(e.local).toEqual({ grupo: 'grupo-a', checklist: 'a1', cursor: item(3) })
    expect(e.marcados).toEqual({ a1: [1], e1: [0] })
    expect(e.retorno).toBeNull()
  })

  test('RETURN fica apagado e sem efeito fora da emergência', () => {
    expect(ver(dados, abrir()).teclas.RETURN).toBe(false)
    expect(ver(dados, emergencia()).teclas.RETURN).toBe(true)
    expect(fazer(abrir(), tecla('RETURN'))).toEqual(abrir())
  })

  test('EMERGCY repetido não perde o ponto de volta', () => {
    const e = fazer(emergencia(), ENT, tecla('EMERGCY'), tecla('RETURN'))
    expect(e.local.checklist).toBe('a1')
  })

  test('o ponto de volta sobrevive a EXIT', () => {
    const e = fazer(emergencia(), tecla('EXIT'), tecla('CHKLIST'), tecla('RETURN'))
    expect(e.local).toEqual({ grupo: 'grupo-a', checklist: 'a1', cursor: item(3) })
  })

  test('sem grupo de emergência, EMERGCY não fica disponível', () => {
    const sem: Dados = { ...dados, grupos: dados.grupos.filter((g) => !g.emergencia) }
    expect(ver(dados, abrir()).teclas.EMERGCY).toBe(true)
    expect(ver(sem, abrir()).teclas.EMERGCY).toBe(false)
    expect(executar(sem, abrir(), tecla('EMERGCY'))).toEqual(abrir())
  })
})

describe('regra 8: sem cartão SD válido, CHKLIST não fica disponível', () => {
  test.each(['invalido', 'ausente'] as const)('cartão %s', (cartao) => {
    const semCartao: Dados = { ...dados, cartao }
    const e = estadoInicial(semCartao, cabine)
    expect(ver(semCartao, e).teclas.CHKLIST).toBe(false)
    expect(executar(semCartao, e, tecla('CHKLIST')).aberta).toBe(false)
  })

  test('cartão válido', () => {
    const e = estadoInicial(dados, cabine)
    expect(ver(dados, e).teclas.CHKLIST).toBe(true)
    expect(ver(dados, e).pagina).toBeNull()
    expect(abrir().aberta).toBe(true)
  })
})

describe('EXIT CHECKLISTS?', () => {
  const ultimo = () => fazer(abrir(), GRANDE_SOBE, PEQUENO_DESCE, ENT)

  test('aparece só no último checklist do grupo', () => {
    expect(pagina(abrir()).fim.texto).toBe('GO TO NEXT CHECKLIST?')
    expect(pagina(ultimo()).fim.texto).toBe('EXIT CHECKLISTS?')
  })

  test('ENT sai da página', () => {
    const e = fazer(ultimo(), ENT, ENT)
    expect(e.local.cursor).toEqual({ em: 'fim' })
    expect(e.aberta).toBe(true)
    expect(fazer(e, ENT).aberta).toBe(false)
  })
})

describe('EXIT e a volta ao último item', () => {
  test('ao voltar, o cursor e as marcas são os mesmos', () => {
    const antes = fazer(abrir(), ENT)
    const fora = fazer(antes, tecla('EXIT'))
    expect(fora.aberta).toBe(false)
    expect(ver(dados, fora).pagina).toBeNull()
    expect(fazer(fora, tecla('CHKLIST'))).toEqual(antes)
  })

  test('com a página fechada, só CHKLIST e SYSTEM respondem', () => {
    const fora = fazer(abrir(), tecla('EXIT'))
    const respondem = Object.entries(ver(dados, fora).teclas).filter(([, responde]) => responde)
    expect(respondem.map(([t]) => t).sort()).toEqual(['CHKLIST', 'SYSTEM'])
    expect(fazer(fora, ENT, CLR, CHECK, PEQUENO_DESCE, GRANDE_SOBE, tecla('EMERGCY'))).toEqual(fora)
  })
})

describe('páginas de sistemas (guia Garmin 190-00728-04, p. 24 e 98)', () => {
  const sistemas = (e: Estado) => fazer(e, tecla('SYSTEM'))
  const sinotico = (e: Estado) => ver(dados, e).sinotico

  test('SYSTEM troca as teclas, e STATUS ou FUEL abre a página', () => {
    const e = sistemas(estadoInicial(dados, cabine))
    expect(ver(dados, e)).toMatchObject({ sistemas: true, sinotico: null })
    expect(sinotico(fazer(e, tecla('FUEL')))).toBe('FUEL')
    expect(sinotico(fazer(e, tecla('FUEL'), tecla('STATUS')))).toBe('STATUS')
  })

  test('STATUS e FUEL só respondem depois de SYSTEM', () => {
    expect(fazer(abrir(), tecla('FUEL'))).toEqual(abrir())
    expect(ver(dados, abrir()).teclas).toMatchObject({ STATUS: false, FUEL: false, BACK: false })
  })

  test.each([
    ['BACK', tecla('BACK')],
    ['CLR', CLR],
    ['FMS grande', GRANDE_DESCE],
  ])('%s sai da página e volta ao checklist, no mesmo item', (_nome, sair) => {
    const antes = fazer(abrir(), ENT)
    const lendo = fazer(antes, tecla('SYSTEM'), tecla('FUEL'))
    expect(ver(dados, lendo).pagina).toBeNull()
    expect(fazer(lendo, sair)).toEqual(antes)
  })

  test('CHKLIST volta direto ao checklist, no mesmo item', () => {
    const antes = fazer(abrir(), ENT)
    expect(fazer(antes, tecla('SYSTEM'), tecla('STATUS'), tecla('CHKLIST'))).toEqual(antes)
  })

  test('o FMS pequeno percorre as páginas e para nas pontas', () => {
    const e = fazer(sistemas(abrir()), PEQUENO_DESCE)
    expect(sinotico(e)).toBe('STATUS')
    expect(sinotico(fazer(e, PEQUENO_SOBE))).toBe('STATUS')
    expect(sinotico(fazer(e, PEQUENO_DESCE, PEQUENO_DESCE, PEQUENO_DESCE))).toBe('FUEL')
  })

  test('lendo uma página de sistema, ENT e CHECK não marcam item', () => {
    const lendo = fazer(abrir(), tecla('SYSTEM'), tecla('FUEL'))
    expect(fazer(lendo, ENT, CHECK)).toEqual(lendo)
  })
})

describe('abrir direto, pela busca de mensagem CAS', () => {
  const abrirCas = (checklist: string): Comando => ({ tipo: 'abrir', checklist })

  test('abre no primeiro item, e RETURN volta ao checklist normal de antes', () => {
    const antes = fazer(abrir(), ENT)
    const cas = fazer(antes, abrirCas('e2'))
    expect(cas).toMatchObject({ aberta: true, local: { checklist: 'e2', cursor: item(0) } })
    expect(fazer(cas, tecla('RETURN'))).toEqual(antes)
  })

  test('de uma emergência para outra, RETURN ainda leva ao normal', () => {
    const e = fazer(abrir(), abrirCas('e1'), abrirCas('e2'), tecla('RETURN'))
    expect(e.local.checklist).toBe('a1')
  })

  test('funciona com a página fechada; checklist inexistente gera erro', () => {
    expect(fazer(estadoInicial(dados, cabine), abrirCas('e1')).aberta).toBe(true)
    expect(() => fazer(abrir(), abrirCas('nao-existe'))).toThrow('nao-existe')
  })
})

describe('estado das chaves', () => {
  const ligar: Comando = { tipo: 'mover', controle: 'chave-ficticia', posicao: 'ON' }

  test('mover a chave não marca item nem mexe no cursor', () => {
    const antes = abrir()
    expect(fazer(antes, ligar)).toEqual({
      ...antes,
      cabine: { 'chave-ficticia': 'ON', 'knob-ficticio': 'B' },
    })
  })

  test('marcar o item não move chave', () => {
    expect(fazer(abrir(), ENT, ENT, ENT).cabine).toEqual(cabine)
  })

  test('a chave se move com a página de checklist fechada', () => {
    expect(fazer(estadoInicial(dados, cabine), ligar).cabine['chave-ficticia']).toBe('ON')
  })

  test('controle ou posição inexistente gera erro', () => {
    expect(() => fazer(abrir(), { ...ligar, controle: 'nao-existe' })).toThrow('nao-existe')
    expect(() => fazer(abrir(), { ...ligar, posicao: 'TALVEZ' })).toThrow('TALVEZ')
  })

  test('a cabine inicial precisa ter todos os controles em posição válida', () => {
    expect(() => estadoInicial(dados, { 'chave-ficticia': 'OFF' })).toThrow('knob-ficticio')
    expect(() => estadoInicial(dados, { ...cabine, 'knob-ficticio': 'Z' })).toThrow('Z')
    expect(() => estadoInicial(dados, { ...cabine, sobra: 'ON' })).toThrow('sobra')
  })
})

test('executar não altera o estado recebido', () => {
  const antes = fazer(abrir(), ENT)
  const copia = structuredClone(antes)
  fazer(antes, ENT, CLR, tecla('EMERGCY'), ENT, tecla('RETURN'), tecla('EXIT'))
  fazer(antes, { tipo: 'mover', controle: 'chave-ficticia', posicao: 'ON' })
  expect(antes).toEqual(copia)
})
