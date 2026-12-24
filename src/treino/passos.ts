import type { LinhaDeRoteiro } from '../../conteudo/esquema'
import type { Sinotico } from '../motor/tipos'

/** O que o item pede na cabine ou no MFD. Posição null: a que o voo exigir, mas o piloto precisa olhar. */
export type Exigencia =
  | {
      readonly tipo: 'controle'
      readonly controle: string
      readonly posicao: string | null
      /** Controles que também servem. */
      readonly ou?: readonly string[] | undefined
    }
  | { readonly tipo: 'pagina'; readonly pagina: Sinotico }

export type Passo = {
  /** Índice do item na etapa. */
  readonly linha: number
  readonly exigencias: readonly Exigencia[]
  /**
   * O manual só dá a ordem dos itens. Dentro de um item, vale qualquer ordem: é o caso dos pares 1 e 2.
   * A exceção é o item que repete um controle ou usa mola, como TEST: seleciona e só depois aperta.
   */
  readonly livre: boolean
}

export type Molas = Readonly<Record<string, Readonly<Record<string, string>>>>

/** Passos que entram na ordem. Item fora da cabine não gera passo. */
export function passosDe(linhas: readonly LinhaDeRoteiro[], molas: Molas): readonly Passo[] {
  return linhas.flatMap((l, linha) => {
    if (l.tipo !== 'item') return []
    const exigencias: Exigencia[] = l.acoes.map((a) => ({ tipo: 'controle', ...a }))
    if (l.consulta) exigencias.push({ tipo: 'pagina', pagina: l.consulta })
    if (exigencias.length === 0) return []

    const controles = l.acoes.map((a) => a.controle)
    const repete = new Set(controles).size < controles.length
    const temMola = l.acoes.some((a) => a.posicao !== null && molas[a.controle]?.[a.posicao])
    return [{ linha, exigencias, livre: !repete && !temMola }]
  })
}
