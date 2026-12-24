import { z } from 'zod'
import { SINOTICOS } from '../src/motor/tipos'

const texto = z.string().trim().min(1)

const esquemaFonte = z.strictObject({
  doc: texto,
  rev: z.number().int().nonnegative(),
  pagina: texto,
})

/** Por que o item existe. Sem trecho de manual que o sustente, o motivo é null. */
const esquemaMotivo = z.strictObject({
  texto,
  /** Literal, no idioma do manual. */
  trecho: texto,
  fonte: esquemaFonte,
  /** Só o usuário muda para true. */
  conferido: z.boolean(),
})

const esquemaItem = z.strictObject({
  tipo: z.literal('item'),
  desafio: texto,
  resposta: texto,
  /** Texto do manual logo abaixo do item. */
  detalhe: texto.optional(),
  /**
   * Controles da cabine que o item pede. Posição null: a que o voo exigir.
   * Lista vazia: nada a acionar na cabine.
   */
  acoes: z.array(z.strictObject({ controle: texto, posicao: texto.nullable() })),
  /** Página do MFD em que se lê o item. */
  consulta: z.enum(SINOTICOS).optional(),
  motivo: esquemaMotivo.nullable(),
  memoria: z.boolean(),
  fonte: esquemaFonte,
  /** Só o usuário muda para true. */
  conferido: z.boolean(),
})

/** Linhas que só se leem. A divisória separa momentos do voo dentro da etapa. */
const esquemaTexto = z.strictObject({
  tipo: z.enum(['nota', 'caution', 'warning', 'divisoria']),
  texto,
  fonte: esquemaFonte,
  /** Só o usuário muda para true. */
  conferido: z.boolean(),
})

export const esquemaChecklist = z.strictObject({
  id: texto,
  nome: texto,
  linhas: z.array(z.discriminatedUnion('tipo', [esquemaItem, esquemaTexto])).min(1),
})

export type ChecklistCadastrado = z.infer<typeof esquemaChecklist>
export type LinhaCadastrada = ChecklistCadastrado['linhas'][number]
