import type { Sinotico } from '../motor/tipos'

/** O que o usuário fez, com o instante em milissegundos. */
export type Evento = { readonly instante: number } & (
  | { readonly tipo: 'mover'; readonly controle: string; readonly posicao: string }
  /** Clique no nome: conferiu a posição atual, sem mover. */
  | { readonly tipo: 'conferir'; readonly controle: string; readonly posicao: string }
  | { readonly tipo: 'ler'; readonly pagina: Sinotico }
  | { readonly tipo: 'marcar'; readonly linha: number; readonly cabine: Readonly<Record<string, string>> }
  /** No scan flow, daqui em diante já não é de memória. */
  | { readonly tipo: 'abrir-checklist' }
  /** Nos procedimentos, segue para o próximo momento do voo. */
  | { readonly tipo: 'avancar' }
)
