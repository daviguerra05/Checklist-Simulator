import { expect, test } from '@playwright/test'

test('a página abre só com o aviso de estudo, sem erros', async ({ page }) => {
  const erros: string[] = []
  page.on('pageerror', (erro) => erros.push(erro.message))

  await page.goto('/')

  await expect(page.getByText('somente para estudo, não usar em voo')).toBeInViewport()
  await expect(page.locator('body')).toHaveText('somente para estudo, não usar em voo')
  expect(erros).toEqual([])
})
