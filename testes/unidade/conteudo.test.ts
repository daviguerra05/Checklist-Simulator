import { expect, test } from 'vitest'
import beforeStart from '../../conteudo/before-start.json'
import { esquemaChecklist } from '../../conteudo/esquema'

test('BEFORE START segue o esquema', () => {
  expect(() => esquemaChecklist.parse(beforeStart)).not.toThrow()
})

test('linha sem fonte, com campo desconhecido ou resposta vazia é recusada', () => {
  const [linha] = beforeStart.linhas
  const com = (outra: object) => esquemaChecklist.safeParse({ ...beforeStart, linhas: [outra] })
  expect(com({ ...linha }).success).toBe(true)
  expect(com({ ...linha, fonte: undefined }).success).toBe(false)
  expect(com({ ...linha, respondidoPor: 'FICTÍCIO' }).success).toBe(false)
  expect(com({ ...linha, resposta: '' }).success).toBe(false)
})
