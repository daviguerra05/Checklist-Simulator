import { expect, type Page, test } from '@playwright/test'
import beforeStart from '../../conteudo/before-start.json' with { type: 'json' }

const itens = beforeStart.linhas
const controle = (page: Page, nome: string) => page.getByRole('button', { name: nome, exact: true })
const linhas = (page: Page) => page.getByTestId('linha')
const selecionada = (page: Page) => page.locator('[data-testid=linha][data-selecionada=true]')
const marcadas = (page: Page) => page.locator('[data-testid=linha][data-marcada=true]')
const fim = (page: Page) => page.getByTestId('fim')
const nome = (indice: number) => itens[indice]!.desafio

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('BEFORE START inteiro, só com os controles do MFD', async ({ page }) => {
  await expect(page.getByTestId('pagina-checklist')).toHaveCount(0)
  await controle(page, 'CHKLIST').click()

  await expect(page.getByTestId('campo-grupo')).toHaveText('Normal')
  await expect(page.getByTestId('campo-checklist')).toHaveText('BEFORE START')
  await expect(linhas(page)).toHaveCount(itens.length)

  for (const [i, item] of itens.entries()) {
    await expect(selecionada(page)).toContainText(item.desafio)
    await expect(selecionada(page)).toContainText(item.resposta)
    // Alterna as duas formas de marcar.
    await controle(page, i % 2 === 0 ? 'ENT' : 'CHECK').click()
    await expect(linhas(page).nth(i)).toHaveAttribute('data-marcada', 'true')
    await expect(linhas(page).nth(i)).toHaveAttribute('data-cor', 'verde')
  }

  await expect(page.getByTestId('mensagem')).toHaveText('*Checklist Finished*')
  await expect(page.getByTestId('mensagem')).toHaveAttribute('data-cor', 'verde')
  await expect(fim(page)).toHaveText('EXIT CHECKLISTS?')
  await expect(fim(page)).toHaveAttribute('data-selecionada', 'true')

  await controle(page, 'ENT').click()
  await expect(page.getByTestId('pagina-checklist')).toHaveCount(0)
  await expect(controle(page, 'CHKLIST')).toBeVisible()
})

test('knobs FMS por clique e pela roda do mouse', async ({ page }) => {
  await controle(page, 'CHKLIST').click()
  await controle(page, 'FMS pequeno').click()
  await expect(selecionada(page)).toContainText(nome(1))
  await controle(page, 'FMS grande').click({ position: { x: 4, y: 40 } })
  await expect(selecionada(page)).toContainText(nome(2))
  await controle(page, 'FMS pequeno').click({ button: 'right' })
  await expect(selecionada(page)).toContainText(nome(1))

  await controle(page, 'FMS pequeno').hover()
  await page.mouse.wheel(0, 100)
  await expect(selecionada(page)).toContainText(nome(2))
  await page.mouse.wheel(0, -100)
  await page.mouse.wheel(0, -100)
  await expect(selecionada(page)).toContainText(nome(0))

  // No primeiro item, o pequeno para e o grande sobe para o campo CHECKLIST.
  await page.mouse.wheel(0, -100)
  await expect(selecionada(page)).toContainText(nome(0))
  await page.keyboard.down('Shift')
  await page.mouse.wheel(0, -100)
  await page.keyboard.up('Shift')
  await expect(page.getByTestId('campo-checklist')).toHaveAttribute('data-selecionado', 'true')
  await expect(marcadas(page)).toHaveCount(0)
})

test('UNCHECK e CLR desmarcam', async ({ page }) => {
  await controle(page, 'CHKLIST').click()
  await controle(page, 'ENT').click()
  await controle(page, 'ENT').click()
  await expect(marcadas(page)).toHaveCount(2)

  await controle(page, 'FMS pequeno').click({ button: 'right' })
  await controle(page, 'UNCHECK').click()
  await expect(marcadas(page)).toHaveCount(1)
  await expect(controle(page, 'CHECK')).toBeVisible()

  await controle(page, 'FMS pequeno').click({ button: 'right' })
  await controle(page, 'CLR').click()
  await expect(marcadas(page)).toHaveCount(0)
})

test('chegar ao fim com pendência avisa em amarelo', async ({ page }) => {
  await controle(page, 'CHKLIST').click()
  for (let i = 0; i < itens.length; i++) await controle(page, 'FMS pequeno').click()
  await expect(page.getByTestId('mensagem')).toHaveText('*CHECKLIST NOT FINISHED*')
  await expect(page.getByTestId('mensagem')).toHaveAttribute('data-cor', 'amarelo')
})

test('EXIT sai e CHKLIST volta ao último item', async ({ page }) => {
  await controle(page, 'CHKLIST').click()
  await controle(page, 'ENT').click()
  await controle(page, 'EXIT').click()
  await expect(page.getByTestId('pagina-checklist')).toHaveCount(0)
  await controle(page, 'CHKLIST').click()
  await expect(selecionada(page)).toContainText(nome(1))
  await expect(marcadas(page)).toHaveCount(1)
})

test('teclado: setas, Enter e Backspace', async ({ page }) => {
  await controle(page, 'CHKLIST').click()
  await page.keyboard.press('Enter')
  await expect(marcadas(page)).toHaveCount(1)
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Backspace')
  await expect(marcadas(page)).toHaveCount(0)
  await page.keyboard.press('ArrowDown')
  await expect(selecionada(page)).toContainText(nome(1))
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByTestId('campo-checklist')).toHaveAttribute('data-selecionado', 'true')
})

test('RETURN e EMERGCY aparecem apagadas e não respondem', async ({ page }) => {
  await controle(page, 'CHKLIST').click()
  for (const tecla of ['RETURN', 'EMERGCY']) {
    await expect(controle(page, tecla)).toHaveAttribute('aria-disabled', 'true')
    await controle(page, tecla).click({ force: true })
    await expect(selecionada(page)).toContainText(nome(0))
  }
})

for (const [width, height] of [
  [1366, 768],
  [1920, 1080],
  [1024, 768],
] as const) {
  test(`o MFD inteiro cabe em ${width} x ${height}, com texto legível`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await controle(page, 'CHKLIST').click()
    await expect(page.getByTestId('mfd')).toBeInViewport({ ratio: 1 })
    await expect(linhas(page).last()).toBeInViewport({ ratio: 1 })
    const texto = linhas(page).first()
    const tamanho = await texto.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))
    expect(tamanho).toBeGreaterThanOrEqual(14)
  })
}
