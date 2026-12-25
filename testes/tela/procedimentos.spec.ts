import { expect, type Page, test } from '@playwright/test'

const botao = (page: Page, nome: string) => page.getByRole('button', { name: nome, exact: true })
const escolher = (page: Page, etapa: string) =>
  page.getByLabel('Etapa').selectOption({ label: etapa })
const controle = (page: Page, id: string) =>
  page.getByTestId('ampliado').locator(`[data-controle="${id}"]`)
const faixa = (page: Page) => page.getByTestId('faixa')
const momento = (page: Page) => page.getByTestId('momento')

async function abrirPainel(page: Page, id: string) {
  await page.keyboard.press('Escape')
  await page.locator(`[data-painel="${id}"]`).click()
  await page.waitForFunction(() => document
      .getAnimations()
      .every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().iterations === Infinity))
}

/** Arrasta a alavanca até a posição, pela marca gravada ao lado dela. */
async function levar(page: Page, id: string, posicao: string) {
  const c = controle(page, id)
  const manopla = (await c.getByTestId('manopla').boundingBox())!
  const marca = (await c.locator('.marca', { hasText: new RegExp(`^${posicao}$`) }).boundingBox())!
  const x = manopla.x + manopla.width / 2
  await page.mouse.move(x, manopla.y + manopla.height / 2)
  await page.mouse.down()
  await page.mouse.move(x, marca.y + marca.height / 2, { steps: 5 })
  await page.mouse.up()
  await expect(c).toHaveAttribute('data-posicao', posicao)
}

const conferir = (page: Page, nome: string) => botao(page, `Conferir ${nome}`).click()

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/')
})

test('aproximação visual completa, com as chamadas', async ({ page }) => {
  await escolher(page, 'VISUAL APPROACH')
  await botao(page, 'Começar').click()

  await expect(momento(page)).toHaveText('At abeam runway midpoint:')
  await expect(faixa(page)).toContainText('LDG GEAR Lever: UP')
  await abrirPainel(page, 'ldg-gear')
  await conferir(page, 'LDG GEAR')
  await expect(faixa(page)).toContainText('PF “FLAP 1”')
  await expect(faixa(page)).toContainText('Airspeed: 150 KIAS')
  await abrirPainel(page, 'thrust-flap')
  await levar(page, 'flap', '1')

  await expect(momento(page)).toHaveText('At abeam threshold:')
  await expect(faixa(page)).toContainText('“LANDING GEAR DOWN”')
  await abrirPainel(page, 'ldg-gear')
  await levar(page, 'ldg-gear', 'DN')
  await abrirPainel(page, 'thrust-flap')
  await levar(page, 'flap', '2')

  await expect(momento(page)).toHaveText('At base leg:')
  await conferir(page, 'FLAP')

  await expect(momento(page)).toHaveText('At final:')
  await levar(page, 'flap', 'FULL')
  await expect(faixa(page)).toContainText('“Set Go-Around Altitude”')
  await abrirPainel(page, 'afcs')
  await controle(page, 'afcs-alt-sel').locator('.acionavel').click()

  await expect(faixa(page)).toContainText('Fim do procedimento')
  await botao(page, 'Terminar').click()
  await expect(page.getByTestId('placar')).toContainText('Sem erros')
})

test('no scan flow, a faixa dá o momento e as chamadas, mas não a ação', async ({ page }) => {
  await escolher(page, 'TAKEOFF')
  await botao(page, 'Scan flow').click()
  await botao(page, 'Começar').click()
  await expect(momento(page)).toHaveText('TAKEOFF')
  await expect(faixa(page)).toContainText('“V1”')
  await expect(faixa(page)).not.toContainText('Thrust Levers')
  await abrirPainel(page, 'thrust-flap')
  await levar(page, 'thrust-1', 'TO/GA')
  await levar(page, 'thrust-2', 'TO/GA')
  // Momento sem ação na cabine: o usuário avança.
  await expect(momento(page)).toHaveText('At VR:')
  await botao(page, 'Próximo momento').click()
  await expect(momento(page)).toHaveText('With positive rate of climb:')
})

test('emergência abre de memória e cobra o motor certo', async ({ page }) => {
  await escolher(page, 'ENGINE FIRE, SEVERE DAMAGE OR SEPARATION')
  await expect(botao(page, 'Scan flow')).toHaveAttribute('aria-pressed', 'true')
  await botao(page, 'Começar').click()
  const motor = (await momento(page).innerText()).includes('ENGINE 1') ? 1 : 2
  const outro = motor === 1 ? 2 : 1

  await abrirPainel(page, 'thrust-flap')
  await levar(page, `thrust-${motor}`, 'IDLE')
  await abrirPainel(page, 'engine-trim')
  // Corta o motor errado, e depois o certo.
  await controle(page, `start-stop-${outro}`).locator('.acionavel').click()
  await controle(page, `start-stop-${motor}`).locator('.acionavel').click()
  const shutoff = controle(page, `shutoff-${motor}`)
  await shutoff.getByTestId('capa').click()
  await page.waitForFunction(() => document
      .getAnimations()
      .every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().iterations === Infinity))
  await shutoff.getByTestId('botao').click()

  await botao(page, 'Terminar').click()
  await expect(page.getByTestId('placar')).toContainText('1 erro')
  await expect(page.getByTestId('feita')).toContainText(`ENGINE START/STOP ${outro}: STOP`)
  await expect(page.getByTestId('feita')).toContainText('a mais')
})

test('a Demonstração de um procedimento mostra o momento e as chamadas', async ({ page }) => {
  await escolher(page, 'GO-AROUND')
  await botao(page, 'Demonstração').click()
  await botao(page, 'Começar').click()
  await expect(momento(page)).toHaveText('GO-AROUND')
  await expect(faixa(page)).toContainText('“Go-Around”')
  await expect(faixa(page)).toContainText('TO/GA Buttons: PRESS')
  await expect(page.getByTestId('destaque')).toHaveCount(1)
})

test('prova: três situações sem ajuda nem resultado parcial, e tudo no fim', async ({ page }) => {
  await botao(page, 'Prova').click()
  await expect(page.getByLabel('Etapa')).toHaveCount(0)
  for (const n of [1, 2]) {
    await expect(page.getByText(`Situação ${n} de 3`)).toBeVisible()
    await botao(page, 'Próxima situação').click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
  await botao(page, 'Terminar a prova').click()
  await expect(page.getByTestId('placar')).toContainText('0 de 3 situações sem erro')
  await expect(page.locator('details')).toHaveCount(3)
})

for (const [width, height] of [
  [1280, 720],
  [1366, 768],
] as const) {
  test(`a faixa cabe em ${width} x ${height} em todos os momentos`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    const nomes = await page
      .getByLabel('Etapa')
      .locator('optgroup')
      .evaluateAll((gs) =>
        gs.slice(2, 5).flatMap((g) => [...g.querySelectorAll('option')].map((o) => o.value)),
      )
    expect(nomes).toHaveLength(18)
    for (const nome of nomes) {
      await page.getByLabel('Etapa').selectOption(nome)
      await botao(page, 'Ler e fazer').click()
      await botao(page, 'Começar').click()
      while (await momento(page).count()) {
        const onde = `${nome}, ${await momento(page).innerText()}`
        const caixa = (await faixa(page).boundingBox())!
        expect(caixa.y + caixa.height, onde).toBeLessThanOrEqual(height)
        await expect(faixa(page).locator('li').first()).toBeInViewport()
        const aviso = (await page.locator('.aviso').boundingBox())!
        expect(caixa.y + caixa.height, onde).toBeLessThanOrEqual(aviso.y)
        await page.getByRole('button', { name: /momento$/ }).click()
      }
      await botao(page, 'Terminar').click()
      await botao(page, 'Fechar').click()
    }
  })
}
