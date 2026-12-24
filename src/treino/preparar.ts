import type { LinhaDeRoteiro } from '../../conteudo/esquema'
import type { Cabine } from '../motor/tipos'
import type { Molas, Passo } from './passos'

type Etapa = {
  readonly linhas: readonly LinhaDeRoteiro[]
  /** O que muda na cabine entre a etapa anterior e esta, fora de qualquer checklist. */
  readonly antes?: Cabine
}

/** Cabine como as etapas anteriores a deixam. A primeira do voo começa como a última do voo passado. */
export function cabineAntes(
  etapas: readonly Etapa[],
  indice: number,
  repouso: Cabine,
  molas: Molas,
): Cabine {
  const cabine: Record<string, string> = { ...repouso }
  for (const { linhas, antes } of [...etapas, ...etapas.slice(0, indice)]) {
    Object.assign(cabine, antes)
    for (const l of linhas) {
      if (l.tipo !== 'item') continue
      for (const { controle, posicao } of l.acoes) {
        if (posicao !== null && !molas[controle]?.[posicao]) cabine[controle] = posicao
      }
    }
  }
  return Object.assign(cabine, etapas[indice]?.antes)
}

/** Tira da posição algumas das chaves que a etapa cobra e que já estariam certas. */
export function sortear(
  passos: readonly Passo[],
  cabine: Cabine,
  controles: Readonly<Record<string, readonly string[]>>,
  molas: Molas,
  aleatorio: () => number,
): Cabine {
  const pedida = new Map<string, string>()
  for (const x of passos.flatMap((p) => p.exigencias)) {
    if (x.tipo !== 'controle' || x.posicao === null || molas[x.controle]?.[x.posicao]) continue
    // Item em sequência pede mais de uma posição: vale a última.
    pedida.set(x.controle, x.posicao)
  }
  const certas = [...pedida].filter(([c, p]) => cabine[c] === p)
  const quantas = Math.min(certas.length, Math.max(2, Math.round(certas.length * 0.4)))

  const nova: Record<string, string> = { ...cabine }
  for (let i = 0; i < quantas; i++) {
    const [[controle, posicao] = ['', '']] = certas.splice(
      Math.floor(aleatorio() * certas.length),
      1,
    )
    const outras = (controles[controle] ?? []).filter(
      (p) => p !== posicao && !molas[controle]?.[p],
    )
    const sorteada = outras[Math.floor(aleatorio() * outras.length)]
    if (sorteada) nova[controle] = sorteada
  }
  return nova
}
