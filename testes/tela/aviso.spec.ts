import { expect, test } from '@playwright/test'

test('o aviso de estudo fica visível, e a página abre sem erros', async ({ page }) => {
  const erros: string[] = []
  page.on('pageerror', (erro) => erros.push(erro.message))
  page.on('console', (m) => m.type() === 'error' && erros.push(m.text()))

  await page.goto('/')
  const aviso = page.getByText('somente para estudo, não usar em voo')
  await expect(aviso).toBeInViewport({ ratio: 1 })
  await page.getByRole('button', { name: 'CHKLIST', exact: true }).click()
  await expect(aviso).toBeInViewport({ ratio: 1 })
  expect(erros).toEqual([])
})
