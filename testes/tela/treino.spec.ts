import { expect, type Page, test } from '@playwright/test'

const botao = (page: Page, nome: string) => page.getByRole('button', { name: nome, exact: true })
const escolher = (page: Page, etapa: string) =>
  page.getByLabel('Etapa').selectOption({ label: etapa })
const ampliado = (page: Page) => page.getByTestId('ampliado')
const controle = (page: Page, id: string) => ampliado(page).locator(`[data-controle="${id}"]`)
const posicao = (page: Page, id: string) =>
  page.locator(`.miniatura [data-controle="${id}"]`).getAttribute('data-posicao')

async function abrirPainel(page: Page, id: string) {
  await page.keyboard.press('Escape')
  await page.locator(`[data-painel="${id}"]`).click()
  await page.waitForFunction(() => document
      .getAnimations()
      .every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().iterations === Infinity))
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
})

test('Demonstração: ilumina a chave antes de mover, pausa, avança, volta e completa', async ({
  page,
}) => {
  await page.clock.install()
  await page.goto('/')
  await escolher(page, 'POWER UP')
  await botao(page, 'Demonstração').click()
  await botao(page, 'Começar').click()

  // Primeiro, onde fica na cabine; depois, o painel ampliado.
  await expect(page.getByTestId('area')).toHaveAttribute('data-area', 'electrical')
  await expect(ampliado(page)).toHaveCount(0)
  await page.clock.runFor(1500)
  await expect(controle(page, 'batt-1')).toHaveAttribute('data-posicao', 'OFF')
  await expect(page.getByTestId('destaque')).toHaveCount(1)
  await page.clock.runFor(1100)
  await expect(controle(page, 'batt-1')).toHaveAttribute('data-posicao', 'ON')

  // Durante a demonstração, o usuário não mexe na cabine.
  await controle(page, 'gen-1').locator('.acionavel').click()
  const gen1 = await posicao(page, 'gen-1')

  await botao(page, 'Pausar').click()
  await page.clock.runFor(10_000)
  await expect(page.locator('[data-marcada=true]')).toHaveCount(0)
  await botao(page, 'Próximo item').click()
  await expect(page.locator('[data-marcada=true]')).toHaveCount(1)
  await botao(page, 'Item anterior').click()
  await expect(page.locator('[data-marcada=true]')).toHaveCount(0)

  await botao(page, 'Continuar').click()
  // Cada quadro só agenda o próximo depois de desenhado.
  await expect(async () => {
    await page.clock.runFor(2100)
    await expect(page.getByTestId('mensagem')).toHaveText('*Checklist Finished*', { timeout: 1 })
  }).toPass({ intervals: [1], timeout: 15_000 })
  expect(await posicao(page, 'gen-1')).toBe(gen1)
  await botao(page, 'Sair').click()
  await expect(page.getByTestId('destaque')).toHaveCount(0)
})

test('Ler e fazer: marcar sem acionar não avisa na hora e aparece na revisão', async ({ page }) => {
  await page.goto('/')
  await escolher(page, 'POWER UP')
  await botao(page, 'Começar').click()
  // Depois do clique em Começar, Enter já é a tecla ENT.
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-marcada=true]')).toHaveCount(1)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.keyboard.press('Enter')

  await abrirPainel(page, 'voice-data-recorder')
  await controle(page, 'voice-data-recorder').locator('.acionavel').click()
  for (let i = 0; i < 3; i++) await page.keyboard.press('Enter')
  await botao(page, 'Terminar').click()

  const itens = page.getByTestId('itens').locator('li')
  await expect(page.getByTestId('placar')).toContainText('1 erro')
  await expect(itens.nth(0)).toContainText('errado: BATT 1: ON; BATT 2: ON')
  await expect(itens.nth(2)).toHaveAttribute('data-situacao', 'certo')
  // O motivo vem com o trecho e a fonte.
  await expect(itens.nth(1)).toContainText('SOP-4590 rev. 7, 3-00, p. 36')
})

test('BEFORE LANDING abre em scan flow; a ordem trocada aparece, e a repetição compara', async ({
  page,
}) => {
  await page.goto('/')
  await escolher(page, 'BEFORE LANDING')
  await expect(botao(page, 'Scan flow')).toHaveAttribute('aria-pressed', 'true')

  const fazer = async (ordem: readonly ('yd' | 'trem' | 'flap')[]) => {
    for (const o of ordem) {
      if (o === 'yd') {
        await abrirPainel(page, 'afcs')
        await controle(page, 'afcs-yd').locator('.acionavel').click()
      } else if (o === 'flap') {
        await abrirPainel(page, 'thrust-flap')
        await ampliado(page).getByRole('button', { name: 'Conferir FLAP', exact: true }).click()
      } else {
        await abrirPainel(page, 'ldg-gear')
        const trem = controle(page, 'ldg-gear')
        if ((await trem.getAttribute('data-posicao')) === 'DN') {
          await ampliado(page).getByRole('button', { name: 'Conferir LDG GEAR', exact: true }).click()
        } else {
          const manopla = (await trem.getByTestId('manopla').boundingBox())!
          const x = manopla.x + manopla.width / 2
          await page.mouse.move(x, manopla.y + manopla.height / 2)
          await page.mouse.down()
          await page.mouse.move(x, manopla.y + 300, { steps: 4 })
          await page.mouse.up()
        }
      }
    }
    await botao(page, 'Terminar').click()
  }

  await botao(page, 'Começar').click()
  await expect(page.getByTestId('pagina-checklist')).toHaveCount(0)
  await fazer(['yd', 'flap', 'trem'])
  await expect(page.getByTestId('placar')).toContainText('1 erro')
  await expect(page.getByTestId('feita').locator('li')).toHaveCount(3)
  await expect(page.getByTestId('correta')).toContainText('fora de ordem')

  await botao(page, 'Repetir a etapa').click()
  await fazer(['yd', 'trem', 'flap'])
  await expect(page.getByTestId('placar')).toContainText('Sem erros')
  await expect(page.getByTestId('placar')).toContainText('Da última vez: 1 erro')
})

test('Motivo: três opções, com o trecho do manual depois da resposta', async ({ page }) => {
  await page.goto('/')
  await escolher(page, 'POWER UP')
  await botao(page, 'Motivo').click()
  await botao(page, 'Começar').click()
  await expect(page.getByTestId('pergunta')).toContainText('GPU Button: AS REQUIRED')
  for (let i = 0; i < 4; i++) {
    await expect(page.locator('.opcoes button')).toHaveCount(3)
    await expect(page.getByTestId('resposta')).toHaveCount(0)
    await page.locator('.opcoes button').first().click()
    await expect(page.getByTestId('resposta')).toContainText('SOP-4590 rev. 7')
    await page.getByRole('button', { name: /Próximo|Ver o resultado/ }).click()
  }
  await expect(page.getByTestId('placar')).toContainText('de 4 certos')
})
