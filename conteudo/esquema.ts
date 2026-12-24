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
  acoes: z.array(
    z.strictObject({
      controle: texto,
      posicao: texto.nullable(),
      /** Controles que também servem, como HDG ou NAV para o modo lateral. */
      ou: z.array(texto).optional(),
    }),
  ),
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

const esquemaLinhaDeRoteiro = z.discriminatedUnion('tipo', [
  esquemaItem.extend({ quem: texto }),
  z.strictObject({
    tipo: z.enum(['momento', 'condicao', 'nota', 'caution', 'warning']),
    texto,
    fonte: esquemaFonte,
    conferido: z.boolean(),
  }),
  z.strictObject({
    tipo: z.literal('chamada'),
    /** PF, PM, LSP ou RSP, como no SOP. O usuário executa tudo. */
    quem: texto,
    texto,
    fonte: esquemaFonte,
    conferido: z.boolean(),
  }),
  z.strictObject({
    tipo: z.literal('tabela'),
    colunas: z.array(texto),
    linhas: z.array(z.array(texto)),
    fonte: esquemaFonte,
    conferido: z.boolean(),
  }),
])

/** Procedimento por fase de voo ou itens de memória de uma emergência. Não aparece no MFD. */
export const esquemaProcedimento = z
  .strictObject({
    id: texto,
    nome: texto,
    tipo: z.enum(['procedimento', 'emergencia']),
    /** Etapa normal depois da qual ele acontece: define como a cabine está. */
    depoisDe: texto,
    /** O que está diferente na cabine nesse momento. É da simulação, não do manual. */
    cabine: z.record(texto, texto),
    /** Em id de controle e em texto, # é o motor afetado: 1 ou 2, sorteado no treino. */
    linhas: z.array(esquemaLinhaDeRoteiro).min(1),
  })
  .refine((p) => p.linhas[0]?.tipo === 'momento', 'Começa por um momento')

export type Procedimento = z.infer<typeof esquemaProcedimento>
export type ChecklistCadastrado = z.infer<typeof esquemaChecklist>
export type LinhaCadastrada = ChecklistCadastrado['linhas'][number]
/** Linha de etapa ou de procedimento: o que o treino sabe ler. */
export type LinhaDeRoteiro = LinhaCadastrada | Procedimento['linhas'][number]
