import type { Prestada } from './ResultadoDaProva'

export type Prova = { readonly fila: readonly string[]; readonly prestadas: readonly Prestada[] }

type Sorteavel = { readonly id: string; readonly tipo: 'etapa' | 'procedimento' | 'emergencia' }

/** Uma etapa normal, um procedimento e uma emergência, em ordem sorteada. */
export function sortearProva(todos: readonly Sorteavel[], aleatorio: () => number): Prova {
  const um = <T>(lista: readonly T[]) => lista[Math.floor(aleatorio() * lista.length)]!
  const tipos: Sorteavel['tipo'][] = ['etapa', 'procedimento', 'emergencia']
  const fila = tipos.map((tipo) => um(todos.filter((t) => t.tipo === tipo)).id)
  for (let i = fila.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1))
    ;[fila[i], fila[j]] = [fila[j]!, fila[i]!]
  }
  return { fila, prestadas: [] }
}
