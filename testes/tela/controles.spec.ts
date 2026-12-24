import { expect, type Page, test } from '@playwright/test'

const controle = (page: Page, id: string) => page.locator(`[data-controle="${id}"]`)
const espera = (page: Page, id: string, posicao: string) =>
  expect(controle(page, id)).toHaveAttribute('data-posicao', posicao)

async function segurar(page: Page, id: string, button: 'left' | 'right' = 'left') {
  await controle(page, id).hover()
  await page.mouse.down({ button })
}

test.beforeEach(async ({ page }) => {
  await page.goto('/controles.html')
})

test('chave de 2 posições: cada clique troca', async ({ page }) => {
  await espera(page, 'gen-1', 'OFF')
  await controle(page, 'gen-1').click()
  await espera(page, 'gen-1', 'AUTO')
  await controle(page, 'gen-1').click()
  await espera(page, 'gen-1', 'OFF')
})

test('chave de 3 posições: botão direito avança, esquerdo volta, e para nas pontas', async ({
  page,
}) => {
  const id = 'signs-outlet'
  await espera(page, id, 'OFF/ON')
  await controle(page, id).click({ button: 'right' })
  await espera(page, id, 'OFF/ON')
  await controle(page, id).click()
  await espera(page, id, 'BELTS/ON')
  await controle(page, id).click()
  await espera(page, id, 'PED-BELTS/OFF')
  await controle(page, id).click({ button: 'right' })
  await espera(page, id, 'BELTS/ON')
})

test('chave com mola: fica enquanto o botão está apertado e volta ao soltar', async ({ page }) => {
  const id = 'yaw-trim'
  await espera(page, id, 'NEUTRO')
  await segurar(page, id, 'right')
  await espera(page, id, 'RIGHT')
  await page.mouse.up({ button: 'right' })
  await espera(page, id, 'NEUTRO')
  await segurar(page, id)
  await espera(page, id, 'LEFT')
  await page.mouse.up()
  await espera(page, id, 'NEUTRO')
})

test('knob: gira entre as marcas, e START volta para RUN ao soltar', async ({ page }) => {
  await controle(page, 'bus-tie').click()
  await espera(page, 'bus-tie', 'AUTO')

  const id = 'start-stop-1'
  await controle(page, id).click()
  await espera(page, id, 'STOP')
  await controle(page, id).click({ button: 'right' })
  await espera(page, id, 'RUN')
  await segurar(page, id, 'right')
  await espera(page, id, 'START')
  await page.mouse.up({ button: 'right' })
  await espera(page, id, 'RUN')
})

test('botão: entra e sai, com a barra branca só fora da posição normal', async ({ page }) => {
  const barra = controle(page, 'gpu').getByTestId('barra')
  await espera(page, 'gpu', 'PUSHED OUT')
  await expect(barra).toHaveCSS('opacity', '0')
  await controle(page, 'gpu').click()
  await espera(page, 'gpu', 'PUSHED IN')
  await expect(barra).toHaveCSS('opacity', '1')
  await controle(page, 'gpu').click()
  await espera(page, 'gpu', 'PUSHED OUT')

  await segurar(page, 'to-config')
  await espera(page, 'to-config', 'PUSHED IN')
  await page.mouse.up()
  await espera(page, 'to-config', 'PUSHED OUT')
})

test('botão com proteção: a capa abre antes, e só então o botão entra', async ({ page }) => {
  const id = 'elec-emer'
  const capa = controle(page, id).getByTestId('capa')
  await expect(capa).toHaveAttribute('data-aberta', 'false')
  await capa.click()
  await expect(capa).toHaveAttribute('data-aberta', 'true')
  await espera(page, id, 'PUSHED OUT')
  await controle(page, id).getByTestId('botao').click()
  await espera(page, id, 'PUSHED IN')
  // Com o botão apertado, a capa não fecha.
  await capa.click()
  await expect(capa).toHaveAttribute('data-aberta', 'true')
  await controle(page, id).getByTestId('botao').click()
  await espera(page, id, 'PUSHED OUT')
  await capa.click()
  await expect(capa).toHaveAttribute('data-aberta', 'false')
})

test('alavanca: é arrastada e encaixa na posição mais próxima', async ({ page }) => {
  const manopla = controle(page, 'flap').getByTestId('manopla')
  await espera(page, 'flap', 'FULL')
  await manopla.click()
  await espera(page, 'flap', 'FULL')

  const caixa = (await manopla.boundingBox())!
  const x = caixa.x + caixa.width / 2
  const y = caixa.y + caixa.height / 2
  const curso = (await controle(page, 'flap').getByTestId('trilho').boundingBox())!
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, curso.y + curso.height / 2, { steps: 5 })
  await espera(page, 'flap', '2')
  await page.mouse.move(x, curso.y - 50, { steps: 5 })
  await espera(page, 'flap', '0')
  await page.mouse.up()
  await page.mouse.move(x, y)
  await espera(page, 'flap', '0')
})

test('punho: puxa e empurra', async ({ page }) => {
  for (const [id, a, b] of [
    ['oxygen-bottle', 'PULLED', 'PUSHED'],
    ['parking-brake', 'RELEASED', 'SET'],
  ] as const) {
    await espera(page, id, a)
    await controle(page, id).click()
    await espera(page, id, b)
    await controle(page, id).click()
    await espera(page, id, a)
  }
})

test('clicar no nome registra "conferi" e não move', async ({ page }) => {
  await page.getByRole('button', { name: 'Conferir GEN 1', exact: true }).click()
  await expect(page.getByTestId('conferido-gen-1')).toHaveText('conferido')
  await espera(page, 'gen-1', 'OFF')
})
