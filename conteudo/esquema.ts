import { z } from 'zod'

const texto = z.string().trim().min(1)

const esquemaFonte = z.strictObject({
  doc: texto,
  rev: z.number().int().nonnegative(),
  pagina: texto,
})

// Por enquanto só "item": os outros tipos de linha entram quando um checklist os usar.
// A ação na cabine entra com os painéis, na fase 3.
const esquemaItem = z.strictObject({
  tipo: z.literal('item'),
  desafio: texto,
  resposta: texto,
  motivo: texto.nullable(),
  memoria: z.boolean(),
  fonte: esquemaFonte,
  /** Só o usuário muda para true. */
  conferido: z.boolean(),
})

export const esquemaChecklist = z.strictObject({
  id: texto,
  nome: texto,
  linhas: z.array(esquemaItem).min(1),
})

export type ChecklistCadastrado = z.infer<typeof esquemaChecklist>
export type LinhaCadastrada = ChecklistCadastrado['linhas'][number]
