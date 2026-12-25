import {
  checklistDe,
  completo,
  grupoDe,
  gruposDoCampo,
  indicesDosItens,
  marcadosDe,
  proximoChecklist,
  teclasDisponiveis,
} from './consultas'
import {
  type Cabine,
  type Checklist,
  type Comando,
  type Cursor,
  type Dados,
  type Estado,
  type Grupo,
  type Local,
  SINOTICOS,
  type Tecla,
} from './tipos'

/** Página fechada, no primeiro item do primeiro checklist normal. */
export function estadoInicial(dados: Dados, cabine: Cabine): Estado {
  for (const controle of Object.keys(dados.controles)) {
    if (!(controle in cabine)) throw new Error(`Controle sem posição inicial: ${controle}`)
  }
  for (const [controle, posicao] of Object.entries(cabine)) {
    conferirPosicao(dados, controle, posicao)
  }

  const grupo = dados.grupos.find((g) => !g.emergencia)
  if (!grupo) throw new Error('Nenhum grupo normal de checklists')

  return {
    aberta: false,
    sistemas: null,
    local: abrirChecklist(grupo, primeiroChecklist(grupo)),
    retorno: null,
    marcados: {},
    cabine,
  }
}

/** Começo de um treino: no primeiro item do checklist, sem nada marcado. */
export function estadoNoChecklist(
  dados: Dados,
  cabine: Cabine,
  checklist: string,
  aberta: boolean,
): Estado {
  const inicial = estadoInicial(dados, cabine)
  const grupo = dados.grupos.find((g) => g.checklists.some((c) => c.id === checklist))
  const alvo = grupo?.checklists.find((c) => c.id === checklist)
  if (!grupo || !alvo) throw new Error(`Checklist inexistente: ${checklist}`)
  return {
    ...inicial,
    aberta,
    local: abrirChecklist(grupo, alvo),
    retorno: grupo.emergencia ? inicial.local : null,
  }
}

/** Devolve o novo estado. Comando sem efeito devolve o estado recebido. */
export function executar(dados: Dados, estado: Estado, comando: Comando): Estado {
  if (comando.tipo === 'mover') {
    conferirPosicao(dados, comando.controle, comando.posicao)
    return { ...estado, cabine: { ...estado.cabine, [comando.controle]: comando.posicao } }
  }
  if (comando.tipo === 'abrir') return abrirDireto(dados, estado, comando.checklist)
  if (comando.tipo === 'tecla') return apertarTecla(dados, estado, comando.tecla)
  if (estado.sistemas) return girarNosSistemas(estado, comando)
  if (!estado.aberta) return estado

  switch (comando.tipo) {
    case 'fms':
      return comCursor(estado, girar(dados, estado.local, comando.knob, comando.giro))
    case 'ent':
      return confirmar(dados, estado)
    case 'clr':
      return desmarcar(dados, estado)
  }
}

function abrirDireto(dados: Dados, estado: Estado, id: string): Estado {
  if (dados.cartao !== 'valido') return estado
  const grupo = dados.grupos.find((g) => g.checklists.some((c) => c.id === id))
  const checklist = grupo?.checklists.find((c) => c.id === id)
  if (!grupo || !checklist) throw new Error(`Checklist inexistente: ${id}`)
  return {
    ...estado,
    aberta: true,
    sistemas: null,
    local: abrirChecklist(grupo, checklist),
    // RETURN leva ao checklist normal de antes, como quando se entra por EMERGCY.
    retorno: grupo.emergencia ? (estado.retorno ?? estado.local) : null,
  }
}

/**
 * No nível de SYSTEM, o FMS pequeno percorre as páginas; o grande e CLR saem, como BACK
 * (guia Garmin 190-00728-04, p. 98).
 */
function girarNosSistemas(estado: Estado, comando: Comando): Estado {
  if (comando.tipo === 'clr') return { ...estado, sistemas: null }
  if (comando.tipo !== 'fms') return estado
  if (comando.knob === 'grande') return { ...estado, sistemas: null }

  const atual = estado.sistemas?.sinotico
  const indice = atual ? SINOTICOS.indexOf(atual) + comando.giro : 0
  const sinotico = SINOTICOS[indice]
  return sinotico ? { ...estado, sistemas: { sinotico } } : estado
}

function apertarTecla(dados: Dados, estado: Estado, tecla: Tecla): Estado {
  if (!teclasDisponiveis(dados, estado)[tecla]) return estado

  switch (tecla) {
    case 'SYSTEM':
      return { ...estado, sistemas: { sinotico: null } }
    case 'STATUS':
    case 'ELEC':
    case 'FUEL':
      return { ...estado, sistemas: { sinotico: tecla } }
    case 'BACK':
      return { ...estado, sistemas: null }
    case 'CHKLIST':
      return { ...estado, aberta: true, sistemas: null }
    case 'EXIT':
      return { ...estado, aberta: false }
    case 'CHECK':
      return itemMarcado(dados, estado) ? desmarcar(dados, estado) : confirmar(dados, estado)
    case 'EMERGCY': {
      const grupo = dados.grupos.find((g) => g.emergencia)
      if (!grupo) return estado
      return {
        ...estado,
        local: escolherChecklist(grupo),
        // Apertar de novo dentro da emergência não pode apagar o ponto de volta.
        retorno: estado.retorno ?? estado.local,
      }
    }
    case 'RETURN':
      return estado.retorno ? { ...estado, local: estado.retorno, retorno: null } : estado
  }
}

/** ENT: confirma a opção do campo, marca o item ou segue para o próximo checklist. */
function confirmar(dados: Dados, estado: Estado): Estado {
  const { local } = estado
  const { cursor } = local

  switch (cursor.em) {
    case 'grupo': {
      const grupo = gruposDoCampo(dados, local)[cursor.opcao]
      return grupo ? { ...estado, local: escolherChecklist(grupo) } : estado
    }
    case 'checklist': {
      const grupo = grupoDe(dados, local)
      const checklist = grupo.checklists[cursor.opcao]
      return checklist ? { ...estado, local: abrirChecklist(grupo, checklist) } : estado
    }
    case 'item':
      return marcar(dados, estado, cursor.linha)
    case 'fim': {
      const proximo = proximoChecklist(dados, local)
      return proximo
        ? { ...estado, local: abrirChecklist(grupoDe(dados, local), proximo) }
        : { ...estado, aberta: false }
    }
  }
}

function marcar(dados: Dados, estado: Estado, linha: number): Estado {
  const checklist = checklistDe(dados, estado.local)
  const antes = marcadosDe(estado, checklist)
  const seguinte = comCursor(estado, vizinho(checklist, estado.local.cursor, 1))
  if (antes.includes(linha)) return seguinte

  const depois = [...antes, linha]
  return {
    ...(completo(checklist, depois) ? comCursor(estado, { em: 'fim' }) : seguinte),
    marcados: { ...estado.marcados, [checklist.id]: depois },
  }
}

function desmarcar(dados: Dados, estado: Estado): Estado {
  const { cursor } = estado.local
  if (cursor.em !== 'item' || !itemMarcado(dados, estado)) return estado

  const checklist = checklistDe(dados, estado.local)
  const depois = marcadosDe(estado, checklist).filter((i) => i !== cursor.linha)
  return { ...estado, marcados: { ...estado.marcados, [checklist.id]: depois } }
}

function itemMarcado(dados: Dados, estado: Estado): boolean {
  const { cursor } = estado.local
  const marcados = marcadosDe(estado, checklistDe(dados, estado.local))
  return cursor.em === 'item' && marcados.includes(cursor.linha)
}

/**
 * O knob grande percorre GROUP, CHECKLIST, itens e fim, em sequência.
 * O pequeno troca a opção do campo e, fora dos campos, só percorre os itens.
 */
function girar(dados: Dados, local: Local, knob: 'grande' | 'pequeno', giro: 1 | -1): Cursor {
  const { cursor } = local
  const checklist = checklistDe(dados, local)
  const { checklists } = grupoDe(dados, local)
  const campoChecklist: Cursor = { em: 'checklist', opcao: checklists.indexOf(checklist) }

  if (cursor.em === 'grupo' || cursor.em === 'checklist') {
    const grupos = gruposDoCampo(dados, local)
    if (knob === 'pequeno') {
      const total = cursor.em === 'grupo' ? grupos.length : checklists.length
      const opcao = Math.min(Math.max(cursor.opcao + giro, 0), total - 1)
      return { em: cursor.em, opcao }
    }
    if (cursor.em === 'grupo') return giro === 1 ? campoChecklist : cursor
    if (giro === 1) return primeiroItem(checklist)
    return { em: 'grupo', opcao: grupos.indexOf(grupoDe(dados, local)) }
  }

  const noTopo = vizinho(checklist, cursor, -1) === cursor
  return knob === 'grande' && giro === -1 && noTopo
    ? campoChecklist
    : vizinho(checklist, cursor, giro)
}

/** Item ou fim logo ao lado. Nas pontas, devolve o próprio cursor. */
function vizinho(checklist: Checklist, cursor: Cursor, giro: 1 | -1): Cursor {
  const itens = indicesDosItens(checklist)
  const atual = cursor.em === 'item' ? itens.indexOf(cursor.linha) : itens.length
  const destino = atual + giro
  if (destino < 0 || destino > itens.length) return cursor

  const linha = itens[destino]
  return linha === undefined ? { em: 'fim' } : { em: 'item', linha }
}

function primeiroItem(checklist: Checklist): Cursor {
  const linha = indicesDosItens(checklist)[0]
  return linha === undefined ? { em: 'fim' } : { em: 'item', linha }
}

function primeiroChecklist(grupo: Grupo): Checklist {
  const checklist = grupo.checklists[0]
  if (!checklist) throw new Error(`Grupo sem checklist: ${grupo.id}`)
  return checklist
}

function abrirChecklist(grupo: Grupo, checklist: Checklist): Local {
  return { grupo: grupo.id, checklist: checklist.id, cursor: primeiroItem(checklist) }
}

/** Primeiro checklist do grupo na tela, com o cursor no campo CHECKLIST. */
function escolherChecklist(grupo: Grupo): Local {
  return {
    grupo: grupo.id,
    checklist: primeiroChecklist(grupo).id,
    cursor: { em: 'checklist', opcao: 0 },
  }
}

function comCursor(estado: Estado, cursor: Cursor): Estado {
  return { ...estado, local: { ...estado.local, cursor } }
}

function conferirPosicao(dados: Dados, controle: string, posicao: string): void {
  const posicoes = dados.controles[controle]
  if (!posicoes) throw new Error(`Controle inexistente: ${controle}`)
  if (!posicoes.includes(posicao)) {
    throw new Error(`Posição inexistente em ${controle}: ${posicao}`)
  }
}
