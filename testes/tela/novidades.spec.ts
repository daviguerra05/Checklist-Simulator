import { expect, type Page, test } from '@playwright/test'

const botao = (page: Page, nome: string) => page.getByRole('button', { name: nome, exact: true })
const escolher = (page: Page, etapa: string) =>
  page.getByLabel('Etapa').selectOption({ label: etapa })
const ampliado = (page: Page) => page.getByTestId('ampliado')
const chave = (page: Page, id: string) =>
  ampliado(page).locator(`[data-controle="${id}"] .acionavel`)
const interruptor = (page: Page, nome: RegExp) => page.getByRole('switch', { name: nome })
const alvos = (page: Page) =>
  page.locator('.miniatura [data-testid=alvo]').evaluateAll((es) => es.map((e) => e.getAttribute('data-alvo')))

async function abrirPainel(page: Page, id: string) {
  await page.keyboard.press('Escape')
  await page.locator(`[data-painel="${id}"]`).click()
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/')
})

test('todo checklist da lista abre no MFD assim que é escolhido', async ({ page }) => {
  const opcoes = await page
    .getByLabel('Etapa')
    .locator('option')
    .evaluateAll((os) => os.map((o) => [(o as HTMLOptionElement).value, o.textContent!, (o.parentElement as HTMLOptGroupElement).label]))
  expect(opcoes.length).toBe(176)
  for (const [valor, nome, grupo] of opcoes) {
    await page.getByLabel('Etapa').selectOption(valor!)
    const pagina = page.getByTestId('campo-checklist')
    // Os do SOP abrem a página do QRH ou da fase do voo que corresponde a eles.
    if (grupo === 'Procedimentos' || grupo!.endsWith('SOP')) await expect(pagina).not.toBeEmpty()
    else await expect(pagina).toHaveText(nome!)
  }
})

test('destaque: painel e chave antes da ação, ENT depois, e some com OFF', async ({ page }) => {
  await escolher(page, 'POWER UP')
  await botao(page, 'Começar').click()
  await expect(page.getByTestId('area')).toContainText('Console esquerdo')
  const primeiras = await alvos(page)
  expect(primeiras.length).toBeGreaterThan(0)
  await expect(page.getByTestId('como')).toContainText('Console esquerdo › BATT')

  await abrirPainel(page, 'electrical')
  for (const id of primeiras) await chave(page, id!).click()
  await expect(page.getByTestId('alvo')).toHaveCount(0)
  await expect(botao(page, 'ENT')).toHaveAttribute('data-realcado', 'true')

  await interruptor(page, /Cockpit Flow/).click()
  await expect(botao(page, 'ENT')).toHaveAttribute('data-realcado', 'false')
  await page.reload()
  await expect(interruptor(page, /Cockpit Flow/)).toHaveAttribute('aria-checked', 'false')
  await expect(page.getByTestId('area')).toHaveCount(0)
})

test('de memória não há destaque, no scan flow nem na prova', async ({ page }) => {
  await escolher(page, 'POWER UP')
  await expect(page.getByTestId('area')).toHaveCount(1)
  await botao(page, 'Scan flow').click()
  await botao(page, 'Começar').click()
  await expect(page.getByTestId('area')).toHaveCount(0)
  await botao(page, 'Terminar').click()
  await botao(page, 'Fechar').click()
  await botao(page, 'Prova').click()
  await expect(page.getByTestId('area')).toHaveCount(0)
})

test('baterias: PFD 1 liga primeiro, o MFD passa pela inicialização, e ENT segue sem marcar', async ({
  page,
}) => {
  await escolher(page, 'POWER UP')
  await expect(page.getByTestId('pfd-1')).toHaveAttribute('data-fase', 'apagada')
  await abrirPainel(page, 'electrical')
  await chave(page, 'batt-1').click()
  await expect(page.locator('.cabine [data-testid=pfd-1]')).toHaveAttribute('data-fase', 'ligando')
  await expect(page.getByTestId('pfds-ligando')).toContainText('Keep Wings Level')
  await expect(page.getByTestId('inicio-do-mfd')).toHaveCount(0)

  await chave(page, 'batt-2').click()
  await expect(page.getByTestId('inicio-do-mfd')).toContainText('PRODIGY')
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('inicio-do-mfd')).toHaveCount(0)
  await expect(page.locator('[data-marcada=true]')).toHaveCount(0)
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-marcada=true]')).toHaveCount(1)
  // Sem ENT, a apresentação normal chega sozinha.
  await expect(page.locator('.cabine [data-testid=pfd-2]')).toHaveAttribute('data-fase', 'ligada', { timeout: 9000 })
})

test('só a GPU já energiza as três telas', async ({ page }) => {
  await escolher(page, 'POWER UP')
  await abrirPainel(page, 'electrical')
  await chave(page, 'gpu').click()
  await expect(page.getByTestId('inicio-do-mfd')).toBeVisible()
  await expect(page.locator('.cabine [data-fase=ligando]').first()).toBeAttached()
  await expect(page.getByTestId('sistema').locator('[data-no="SHED BUS"]')).toHaveAttribute('data-ativo', 'true')
})

test('sinótico: mostra o que mudou, com a fonte, e respeita o OFF', async ({ page }) => {
  await escolher(page, 'POWER UP')
  await abrirPainel(page, 'electrical')
  await chave(page, 'batt-1').click()
  const janela = page.getByTestId('sistema')
  await expect(janela).toHaveAttribute('data-sistema', 'eletrico')
  await expect(page.getByTestId('mudancas')).toContainText('EMER BUS: 24 V')
  await expect(janela).toContainText('POH-2761, 6-04-40')
  await chave(page, 'batt-2').click()
  await expect(page.getByTestId('mudancas')).toContainText('DC BUS 1: 24 V')
  // A janela não cobre o painel ampliado nem o MFD.
  const j = (await janela.boundingBox())!
  const p = (await ampliado(page).locator('.chapa').boundingBox())!
  const m = (await page.getByTestId('mfd').boundingBox())!
  expect(j.y + j.height).toBeLessThanOrEqual(p.y + 1)
  expect(j.x + j.width).toBeLessThan(m.x)
  await page.getByRole('button', { name: 'Fechar a janela do sistema' }).click()
  await expect(janela).toHaveCount(0)

  await escolher(page, 'BLEED 1 FAIL')
  await expect(janela).toHaveCount(0)
  await abrirPainel(page, 'press-air')
  await chave(page, 'bleed').click({ button: 'right' })
  await expect(janela).toHaveAttribute('data-sistema', 'pneumatico')
  await expect(page.getByTestId('mudancas')).toContainText('PRSOV 1: fechada')

  await interruptor(page, /Synoptic/).click()
  await expect(janela).toHaveCount(0)
  await chave(page, 'bleed').click()
  await expect(janela).toHaveCount(0)
})

test('intervalo da Demonstração: espera entre um item e o próximo', async ({ page }) => {
  await page.clock.install()
  await page.reload()
  await escolher(page, 'BEFORE LANDING')
  await botao(page, 'Demonstração').click()
  const controle = page.getByRole('slider', { name: /Intervalo/ })
  await controle.fill('10')
  await expect(page.locator('.intervalo output')).toHaveText('10 s')
  await botao(page, 'Começar').click()
  const marcadas = page.locator('[data-marcada=true]')
  await expect(async () => {
    await page.clock.runFor(300)
    await expect(marcadas).toHaveCount(1, { timeout: 1 })
  }).toPass({ intervals: [1], timeout: 10_000 })
  // O item acabou de ser marcado: por mais de 9 segundos, nada começa.
  await page.clock.runFor(9000)
  await expect(page.getByTestId('area')).toHaveCount(0)
  await expect(ampliado(page)).toHaveCount(0)
  await page.clock.runFor(1600)
  await expect(page.getByTestId('area').or(ampliado(page)).first()).toBeAttached()
})

for (const [width, height] of [[1280, 720], [1366, 768], [1920, 1080]] as const) {
  test(`barra de configurações em uma linha, sem cobrir nada, em ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    const barra = (await page.locator('.configuracoes').boundingBox())!
    expect(barra.height).toBeLessThanOrEqual(44)
    for (const alvo of [page.getByTestId('cabine'), page.locator('.treino'), page.locator('.ajuda.para-mouse')]) {
      const c = (await alvo.boundingBox())!
      expect(c.y + c.height).toBeLessThanOrEqual(barra.y + 1)
    }
  })
}
