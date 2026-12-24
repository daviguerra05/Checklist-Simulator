import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/visoes.html')
})

test('o botão alterna as visões, e a posição das chaves é a mesma nas duas', async ({ page }) => {
  await page.locator('[data-painel="electrical"]').click()
  await page.getByTestId('ampliado').locator('[data-controle="gen-1"] .acionavel').click()

  await page.getByRole('button', { name: 'Ver em primeira pessoa' }).click()
  await page.getByRole('button', { name: 'Console esquerdo' }).click()
  const gen1 = page.getByTestId('cena').locator('[data-controle="gen-1"]')
  await expect(gen1).toHaveAttribute('data-posicao', 'AUTO')
  await gen1.locator('.acionavel').click()
  await expect(gen1).toHaveAttribute('data-posicao', 'OFF')

  await page.getByRole('button', { name: 'Ver em visão plana' }).click()
  await expect(page.locator('.miniatura [data-controle="gen-1"]')).toHaveAttribute(
    'data-posicao',
    'OFF',
  )
})

test('as quatro direções também respondem às setas', async ({ page }) => {
  await page.getByRole('button', { name: 'Ver em primeira pessoa' }).click()
  for (const [tecla, nome] of [
    ['ArrowLeft', 'Console esquerdo'],
    ['ArrowDown', 'Pedestal'],
    ['ArrowUp', 'Teto'],
    ['ArrowRight', 'Painel principal'],
  ] as const) {
    await page.keyboard.press(tecla)
    await expect(page.getByRole('button', { name: nome })).toHaveAttribute('aria-pressed', 'true')
  }
})

test('mede o tempo para achar o controle pedido em cada visão', async ({ page }) => {
  await page.getByRole('button', { name: 'Ver em primeira pessoa' }).click()
  await page.getByRole('button', { name: 'Medir' }).click()
  const id = await page.getByTestId('pedido').getAttribute('data-pedido')
  await page.getByRole('button', { name: 'Console esquerdo' }).click()
  await page
    .getByTestId('cena')
    .locator(`[data-controle="${id}"] .acionavel`)
    .last()
    .click()
  await expect(page.getByTestId('tempo-pessoa')).toContainText('1 controle')
  await expect(page.getByTestId('tempo-plana')).toContainText('sem medida')
  // Cada busca começa do mesmo ponto: olhando para a frente.
  await expect(page.getByRole('button', { name: 'Painel principal' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})
