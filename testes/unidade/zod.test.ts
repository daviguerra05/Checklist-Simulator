import { expect, test } from 'vitest'
import { z } from 'zod'

// Só prova que o Zod está instalado e valida. Os esquemas reais vêm nas próximas fases.
const exemploFicticio = z.strictObject({ nome: z.string().min(1), conferido: z.boolean() })

test('o Zod aceita dado válido e recusa dado inválido', () => {
  expect(exemploFicticio.safeParse({ nome: 'FICTÍCIO', conferido: false }).success).toBe(true)
  expect(exemploFicticio.safeParse({ nome: '', conferido: false }).success).toBe(false)
  expect(exemploFicticio.safeParse({ nome: 'FICTÍCIO' }).success).toBe(false)
})
