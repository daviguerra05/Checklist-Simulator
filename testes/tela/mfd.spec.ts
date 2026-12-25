import { expect, type Page, test } from '@playwright/test'
import beforeStart from '../../conteudo/before-start.json' with { type: 'json' }
import inspecao from '../../conteudo/cockpit-cabin-safety-inspection.json' with { type: 'json' }

const itens = beforeStart.linhas
const controle = (page: Page, nome: string) => page.getByRole('button', { name: nome, exact: true })
const linhas = (page: Page) => page.getByTestId('linha')
const selecionada = (page: Page) => page.locator('[data-testid=linha][data-selecionada=true]')
const marcadas = (page: Page) => page.locator('[data-testid=linha][data-marcada=true]')
const fim = (page: Page) => page.getByTestId('fim')
const nome = (indice: number) => itens[indice]!.desafio

/** O FMS pequeno cobre o centro do grande: clica entre os dois. */
async function clicarNoAnel(page: Page, button: 'left' | 'right') {
  const caixa = (await controle(page, 'FMS grande').boundingBox())!
  await page.mouse.click(caixa.x + caixa.width * 0.12, caixa.y + caixa.height / 2, { button })
}

/** Do primeiro item ao campo CHECKLIST. Repete até a página terminar de montar e ouvir o teclado. */
async function irAoCampo(page: Page) {
  const campo = page.getByTestId('campo-checklist')
  await expect(async () => {
    await page.keyboard.press('ArrowLeft')
    await expect(campo).toHaveAttribute('data-selecionado', 'true', { timeout: 200 })
  }).toPass()
}

/** Escolhe BEFORE START, o terceiro checklist do grupo. */
async function abrirBeforeStart(page: Page) {
  await irAoCampo(page)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('campo-checklist')).toHaveText('BEFORE START')
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('a inspeção de cabine inteira: a lista rola com o cursor e segue para POWER UP', async ({
  page,
}) => {
  await expect(page.getByTestId('campo-checklist')).toHaveText(inspecao.nome)
  for (const linha of inspecao.linhas) {
    if (linha.tipo !== 'item') continue
    await expect(selecionada(page)).toContainText(linha.desafio!)
    await expect(selecionada(page)).toBeInViewport({ ratio: 1 })
    if (linha.detalhe) await expect(selecionada(page)).toContainText(linha.detalhe)
    await controle(page, 'ENT').click()
  }
  await expect(fim(page)).toHaveText('GO TO NEXT CHECKLIST?')
  await controle(page, 'ENT').click()
  await expect(page.getByTestId('campo-checklist')).toHaveText('POWER UP')
})

test('BEFORE START inteiro, só com os controles do MFD', async ({ page }) => {
  await clicarNoAnel(page, 'left')
  await controle(page, 'FMS pequeno').click({ button: 'right' })
  await controle(page, 'FMS pequeno').click({ button: 'right' })
  await controle(page, 'ENT').click()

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
  await expect(fim(page)).toHaveText('GO TO NEXT CHECKLIST?')
  await expect(fim(page)).toHaveAttribute('data-selecionada', 'true')

  await controle(page, 'ENT').click()
  await expect(page.getByTestId('campo-checklist')).toHaveText('AFTER START')
})

test('no último checklist do grupo, EXIT CHECKLISTS? sai da página', async ({ page }) => {
  await irAoCampo(page)
  for (let i = 0; i < 15; i++) await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('campo-checklist')).toHaveText('TURBULENT AIR PENETRATION')
  for (let i = 0; i < 3; i++) await controle(page, 'ENT').click()
  await expect(fim(page)).toHaveText('EXIT CHECKLISTS?')
  await controle(page, 'ENT').click()
  await expect(page.getByTestId('pagina-checklist')).toHaveCount(0)
  await expect(controle(page, 'CHKLIST')).toBeVisible()
})

test('knobs FMS por clique e pela roda do mouse', async ({ page }) => {
  await abrirBeforeStart(page)
  await controle(page, 'FMS pequeno').click({ button: 'right' })
  await expect(selecionada(page)).toContainText(nome(1))
  await clicarNoAnel(page, 'right')
  await expect(selecionada(page)).toContainText(nome(2))
  await controle(page, 'FMS pequeno').click()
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
  await abrirBeforeStart(page)
  await controle(page, 'ENT').click()
  await controle(page, 'ENT').click()
  await expect(marcadas(page)).toHaveCount(2)

  await controle(page, 'FMS pequeno').click()
  await controle(page, 'UNCHECK').click()
  await expect(marcadas(page)).toHaveCount(1)
  await expect(controle(page, 'CHECK')).toBeVisible()

  await controle(page, 'FMS pequeno').click()
  await controle(page, 'CLR').click()
  await expect(marcadas(page)).toHaveCount(0)
})

test('chegar ao fim com pendência avisa em amarelo', async ({ page }) => {
  await abrirBeforeStart(page)
  for (let i = 0; i < itens.length; i++) await controle(page, 'FMS pequeno').click({ button: 'right' })
  await expect(page.getByTestId('mensagem')).toHaveText('*CHECKLIST NOT FINISHED*')
  await expect(page.getByTestId('mensagem')).toHaveAttribute('data-cor', 'amarelo')
})

test('EXIT sai e CHKLIST volta ao último item', async ({ page }) => {
  await abrirBeforeStart(page)
  await controle(page, 'ENT').click()
  await controle(page, 'EXIT').click()
  await expect(page.getByTestId('pagina-checklist')).toHaveCount(0)
  await controle(page, 'CHKLIST').click()
  await expect(selecionada(page)).toContainText(nome(1))
  await expect(marcadas(page)).toHaveCount(1)
})

test('teclado: setas, Enter e Backspace', async ({ page }) => {
  await abrirBeforeStart(page)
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

test('lê FUEL, ELEC e STATUS por SYSTEM e volta ao mesmo item do checklist', async ({ page }) => {
  await abrirBeforeStart(page)
  await controle(page, 'ENT').click()

  await controle(page, 'SYSTEM').click()
  await controle(page, 'FUEL').click()
  const sinotico = page.getByTestId('sinotico')
  await expect(sinotico).toContainText('TOTAL')
  await expect(sinotico).toContainText('1000')
  await expect(sinotico.getByText('500')).toHaveCount(2)

  await controle(page, 'ELEC').click()
  await expect(sinotico).toContainText('BATT 1')
  await expect(sinotico.getByText('28.0')).toHaveCount(2)

  await controle(page, 'STATUS').click()
  await expect(sinotico).toContainText('OXY')
  await expect(sinotico).toContainText('DOORS')
  await expect(page.getByTestId('oxy')).toHaveAttribute('data-cor', 'verde')

  await controle(page, 'CHKLIST').click()
  await expect(selecionada(page)).toContainText(nome(1))
  await expect(marcadas(page)).toHaveCount(1)

  await controle(page, 'SYSTEM').click()
  await controle(page, 'FUEL').click()
  await controle(page, 'BACK').click()
  await expect(selecionada(page)).toContainText(nome(1))
})

test('RETURN fica apagada fora da emergência e não responde', async ({ page }) => {
  await abrirBeforeStart(page)
  await expect(controle(page, 'RETURN')).toHaveAttribute('aria-disabled', 'true')
  await controle(page, 'RETURN').click({ force: true })
  await expect(selecionada(page)).toContainText(nome(0))
})

test('EMERGCY, escolha do bloco e do checklist, e RETURN ao mesmo item', async ({ page }) => {
  await abrirBeforeStart(page)
  await controle(page, 'ENT').click()
  await controle(page, 'EMERGCY').click()
  await expect(page.getByTestId('campo-grupo')).toHaveText('Smoke')

  // Knob grande até GROUP, pequeno até Electrical, ENT, e o primeiro checklist do bloco.
  await page.keyboard.press('ArrowLeft')
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowDown')
  await expect(page.getByTestId('campo-grupo')).toHaveText('Electrical')
  await controle(page, 'ENT').click()
  await controle(page, 'ENT').click()
  await expect(page.getByTestId('campo-checklist')).toHaveText('ELEC EMERGENCY')
  await controle(page, 'ENT').click()

  await controle(page, 'RETURN').click()
  await expect(page.getByTestId('campo-checklist')).toHaveText('BEFORE START')
  await expect(selecionada(page)).toContainText(nome(1))
  await expect(marcadas(page)).toHaveCount(1)
})

for (const [width, height] of [
  [1280, 720],
  [1366, 768],
  [1920, 1080],
] as const) {
  test(`o MFD inteiro cabe em ${width} x ${height}, com texto legível`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await abrirBeforeStart(page)
    await expect(page.getByTestId('mfd')).toBeInViewport({ ratio: 1 })
    await expect(linhas(page).last()).toBeInViewport({ ratio: 1 })
    const texto = linhas(page).first()
    const tamanho = await texto.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))
    expect(tamanho).toBeGreaterThanOrEqual(13)
  })
}
