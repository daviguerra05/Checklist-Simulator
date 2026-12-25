import type { LinhaDeRoteiro } from '../../conteudo/esquema'
import { atende } from './avaliar'
import { type Exigencia, type Molas, passosDe } from './passos'
import type { Evento } from './registro'

export type Andamento = {
  /** Índice do momento do voo. */
  readonly momento: number
  /** Linhas que a faixa mostra agora: até a próxima ação. */
  readonly visiveis: readonly number[]
  /** Item à espera de ação na cabine. */
  readonly pendente: number | null
  /** O que esse item ainda pede. */
  readonly faltam: readonly Exigencia[]
  /** O momento não tem ação na cabine: só o usuário sabe quando seguir. */
  readonly precisaAvancar: boolean
  readonly terminou: boolean
}

/** Onde o procedimento está, calculado do que o usuário já fez. */
export function andamento(
  linhas: readonly LinhaDeRoteiro[],
  eventos: readonly Evento[],
  molas: Molas,
): Andamento {
  const inicios = linhas.flatMap((l, i) => (l.tipo === 'momento' ? [i] : []))
  const passos = passosDe(linhas, molas)
  const faltaDe = (m: number) =>
    passos
      .filter((p) => p.linha > inicios[m]! && p.linha < (inicios[m + 1] ?? linhas.length))
      .flatMap((p) => p.exigencias.map((exigencia) => ({ linha: p.linha, exigencia })))

  let momento = 0
  let falta = faltaDe(0)
  let feitas = -1
  const seguir = () => {
    momento++
    falta = momento < inicios.length ? faltaDe(momento) : []
    feitas = -1
  }

  for (const e of eventos) {
    if (momento >= inicios.length) break
    if (e.tipo === 'avancar') {
      seguir()
      continue
    }
    if (e.tipo !== 'mover' && e.tipo !== 'conferir' && e.tipo !== 'ler') continue
    const i = falta.findIndex((f) => atende(e, f.exigencia))
    if (i < 0) continue
    const [feita] = falta.splice(i, 1)
    if (falta.every((f) => f.linha !== feita!.linha)) feitas = Math.max(feitas, feita!.linha)
    if (falta.length === 0) seguir()
  }

  if (momento >= inicios.length) {
    return { momento, visiveis: [], pendente: null, faltam: [], precisaAvancar: false, terminou: true }
  }
  const pendente = falta[0]?.linha ?? null
  const fim = inicios[momento + 1] ?? linhas.length
  const ultima = falta.every((f) => f.linha === pendente)
  const de = Math.max(inicios[momento]!, feitas) + 1
  const ate = pendente === null || ultima ? fim : pendente + 1
  return {
    momento,
    visiveis: Array.from({ length: Math.max(0, ate - de) }, (_, i) => de + i),
    pendente,
    faltam: passos.find((p) => p.linha === pendente)?.livre
      ? falta.filter((f) => f.linha === pendente).map((f) => f.exigencia)
      : falta.slice(0, 1).map((f) => f.exigencia),
    precisaAvancar: pendente === null,
    terminou: false,
  }
}
