import type { LinhaCadastrada } from '../../conteudo/esquema'
import type { Treinavel } from '../dados'
import { executar } from '../motor/motor'
import type { Comando, Dados, Estado } from '../motor/tipos'
import type { Evento } from './registro'

export type Treino = {
  readonly etapa: Treinavel
  readonly modo: 'leitura' | 'scan'
  readonly inicio: number
  readonly eventos: readonly Evento[]
}

export type Sessao = {
  readonly motor: Estado
  readonly treino: Treino | null
  /** O que foi feito desde que o cursor chegou ao item atual, com ou sem treino. */
  readonly gestos: readonly Evento[]
}

export type AcaoDaSessao =
  | { readonly tipo: 'motor'; readonly comando: Comando; readonly instante: number }
  | { readonly tipo: 'conferir'; readonly controle: string; readonly instante: number }
  | { readonly tipo: 'avancar'; readonly instante: number }
  | { readonly tipo: 'comecar'; readonly motor: Estado; readonly treino: Treino | null }
  | { readonly tipo: 'encerrar' }

export function reduzirSessao(
  dados: Dados<LinhaCadastrada>,
  sessao: Sessao,
  acao: AcaoDaSessao,
): Sessao {
  switch (acao.tipo) {
    case 'comecar':
      return { motor: acao.motor, treino: acao.treino, gestos: [] }
    case 'encerrar':
      return { ...sessao, treino: null }
    case 'avancar':
      return registrar(sessao, [{ tipo: 'avancar', instante: acao.instante }])
    case 'conferir': {
      const { controle, instante } = acao
      const posicao = sessao.motor.cabine[controle]
      if (posicao === undefined) return sessao
      return registrar(sessao, [{ tipo: 'conferir', controle, posicao, instante }])
    }
    case 'motor': {
      const motor = executar(dados, sessao.motor, acao.comando)
      if (motor === sessao.motor) return sessao
      const { treino } = sessao
      const daCabine = gestosDe(sessao.motor, motor, acao.instante)
      const doMfd = treino ? noChecklist(sessao.motor, motor, treino.etapa, acao.instante) : []
      const depois = registrar({ ...sessao, motor }, [...daCabine, ...doMfd])
      return mesmoItem(sessao.motor, motor) ? depois : { ...depois, gestos: [] }
    }
  }
}

function registrar(sessao: Sessao, novos: readonly Evento[]): Sessao {
  if (novos.length === 0) return sessao
  const { treino } = sessao
  return {
    ...sessao,
    gestos: [...sessao.gestos, ...novos],
    treino: treino && { ...treino, eventos: [...treino.eventos, ...novos] },
  }
}

function mesmoItem(antes: Estado, depois: Estado): boolean {
  const a = antes.local
  const b = depois.local
  return (
    a.checklist === b.checklist &&
    a.cursor.em === b.cursor.em &&
    (a.cursor.em !== 'item' || b.cursor.em !== 'item' || a.cursor.linha === b.cursor.linha)
  )
}

/** O registro nasce do que mudou no motor: a tela não precisa contar nada ao treino. */
function gestosDe(antes: Estado, depois: Estado, instante: number): Evento[] {
  const eventos: Evento[] = []
  for (const [controle, posicao] of Object.entries(depois.cabine)) {
    if (antes.cabine[controle] !== posicao) {
      eventos.push({ tipo: 'mover', controle, posicao, instante })
    }
  }
  const pagina = depois.sistemas?.sinotico
  if (pagina && pagina !== antes.sistemas?.sinotico) eventos.push({ tipo: 'ler', pagina, instante })
  return eventos
}

function noChecklist(
  antes: Estado,
  depois: Estado,
  { id, tipo }: Treinavel,
  instante: number,
): Evento[] {
  if (tipo !== 'etapa') return []
  const eventos: Evento[] = []

  if (depois.aberta && !antes.aberta) eventos.push({ tipo: 'abrir-checklist', instante })

  const jaMarcados = antes.marcados[id] ?? []
  for (const linha of depois.marcados[id] ?? []) {
    if (!jaMarcados.includes(linha)) {
      eventos.push({ tipo: 'marcar', linha, instante, cabine: depois.cabine })
    }
  }
  return eventos
}
