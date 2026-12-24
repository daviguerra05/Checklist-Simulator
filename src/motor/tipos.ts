// Dados: não mudam durante o treino.

export type TipoLinha =
  | 'item'
  | 'nota'
  | 'caution'
  | 'warning'
  | 'condicao'
  | 'decisao'
  | 'espera'
  | 'divisoria'
  | 'remissao'
  | 'tabela'
  | 'texto'
  | 'fim'

/** O motor só lê o tipo. `L`, nos tipos abaixo, é a linha completa do conteúdo, que passa por ele intacta. */
export type Linha = { readonly tipo: TipoLinha }

/** O id é único entre todos os grupos: é a chave das marcações. */
export type Checklist<L extends Linha = Linha> = {
  readonly id: string
  readonly nome: string
  readonly linhas: readonly L[]
}

export type Grupo<L extends Linha = Linha> = {
  readonly id: string
  readonly nome: string
  readonly emergencia: boolean
  readonly checklists: readonly Checklist<L>[]
}

export type Dados<L extends Linha = Linha> = {
  readonly cartao: 'valido' | 'invalido' | 'ausente'
  readonly grupos: readonly Grupo<L>[]
  /** controle -> posições válidas */
  readonly controles: Readonly<Record<string, readonly string[]>>
}

// Estado: tudo o que muda.

export type Cursor =
  /** Campo do alto da página. `opcao` é a que está em vista, ainda sem ENT. */
  | { readonly em: 'grupo' | 'checklist'; readonly opcao: number }
  /** `linha` é o índice em Checklist.linhas, sempre de um item. */
  | { readonly em: 'item'; readonly linha: number }
  /** GO TO NEXT CHECKLIST? ou EXIT CHECKLISTS? */
  | { readonly em: 'fim' }

/** Páginas de sistemas que o simulador mostra, na ordem das teclas do MFD. */
export const SINOTICOS = ['STATUS', 'ELEC', 'FUEL'] as const
export type Sinotico = (typeof SINOTICOS)[number]

export type Local = {
  readonly grupo: string
  readonly checklist: string
  readonly cursor: Cursor
}

export type Cabine = Readonly<Record<string, string>>

export type Estado = {
  /** Página de checklist na tela. */
  readonly aberta: boolean
  /**
   * Nível de teclas aberto por SYSTEM, por cima da página atual. null: fora dele.
   * `sinotico` é a página de sistema na tela, ainda null logo depois de SYSTEM.
   */
  readonly sistemas: { readonly sinotico: Sinotico | null } | null
  /** Mantido após EXIT: é a volta ao último item. */
  readonly local: Local
  /** Para onde RETURN volta. Só existe dentro da emergência. */
  readonly retorno: Local | null
  /** checklist -> linhas marcadas */
  readonly marcados: Readonly<Record<string, readonly number[]>>
  /** controle -> posição. Independente das marcações. */
  readonly cabine: Cabine
}

// Comandos: tudo o que o usuário, ou a Demonstração, pode fazer.

export type Tecla =
  | 'CHKLIST'
  | 'CHECK'
  | 'RETURN'
  | 'EXIT'
  | 'EMERGCY'
  | 'SYSTEM'
  | 'BACK'
  | Sinotico

export type Comando =
  | { readonly tipo: 'fms'; readonly knob: 'grande' | 'pequeno'; readonly giro: 1 | -1 }
  | { readonly tipo: 'ent' }
  | { readonly tipo: 'clr' }
  | { readonly tipo: 'tecla'; readonly tecla: Tecla }
  /** Busca por mensagem CAS: abre direto um checklist, sem passar por GROUP e CHECKLIST. */
  | { readonly tipo: 'abrir'; readonly checklist: string }
  | { readonly tipo: 'mover'; readonly controle: string; readonly posicao: string }

// Visão: o que a tela mostra, sempre calculado a partir do estado.

export type Cor = 'azul-claro' | 'branco' | 'verde' | 'cinza' | 'amarelo' | 'vermelho'

export type LinhaVista<L extends Linha = Linha> = {
  readonly linha: L
  readonly marcada: boolean
  readonly selecionada: boolean
  /** null: o guia Garmin não define cor para este tipo de linha. */
  readonly cor: Cor | null
}

export type Visao<L extends Linha = Linha> = {
  /** Teclas que respondem agora. */
  readonly teclas: Readonly<Record<Tecla, boolean>>
  /** Nível de teclas de SYSTEM. */
  readonly sistemas: boolean
  /** Página de sistema na tela. */
  readonly sinotico: Sinotico | null
  /** null com a página de checklist fechada ou atrás de uma página de sistema. */
  readonly pagina: {
    readonly grupo: { readonly nome: string; readonly selecionado: boolean }
    readonly checklist: { readonly nome: string; readonly selecionado: boolean }
    readonly linhas: readonly LinhaVista<L>[]
    readonly rotuloCheck: 'CHECK' | 'UNCHECK'
    readonly mensagem: { readonly texto: string; readonly cor: Cor } | null
    readonly fim: { readonly texto: string; readonly selecionado: boolean }
  } | null
}
