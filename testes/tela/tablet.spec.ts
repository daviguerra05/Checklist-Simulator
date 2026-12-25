import { expect, type Locator, type Page, test } from '@playwright/test'

const botao = (page: Page, nome: string) => page.getByRole('button', { name: nome, exact: true })
const ampliado = (page: Page) => page.getByTestId('ampliado')
const controle = (page: Page, id: string) => ampliado(page).locator(`[data-controle="${id}"]`)

async function abrirPainel(page: Page, id: string) {
  await page.keyboard.press('Escape')
  await page.locator(`[data-painel="${id}"]`).tap()
  await page.waitForFunction(() => document
      .getAnimations()
      .every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().iterations === Infinity))
}

/** Toca em um ponto do elemento, em fração da largura e da altura. */
async function tocar(page: Page, alvo: Locator, x: number, y: number) {
  const c = (await alvo.boundingBox())!
  await page.touchscreen.tap(c.x + c.width * x, c.y + c.height * y)
}

for (const [nome, largura, altura] of [
  ['em pé', 820, 1180],
  ['deitado', 1180, 820],
] as const) {
  test.describe(`tablet ${nome}`, () => {
    test.use({ viewport: { width: largura, height: altura }, hasTouch: true, isMobile: true })

    test.beforeEach(async ({ page }) => {
      await page.goto('/')
    })

    test('tudo cabe na tela, com MFD e nomes legíveis em todos os painéis', async ({ page }) => {
      const linha = page.getByTestId('linha').first()
      const corpo = await linha.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))
      expect(corpo).toBeGreaterThanOrEqual(12)
      await expect(botao(page, 'Começar')).toBeInViewport({ ratio: 1 })
      const rolagem = await page.evaluate(() => [
        document.documentElement.scrollWidth - innerWidth,
        document.documentElement.scrollHeight - innerHeight,
      ])
      expect(rolagem).toEqual([0, 0])

      const mfd = (await page.getByTestId('mfd').boundingBox())!
      const miudos: string[] = []
      for (const p of await page.locator('[data-painel]').all()) {
        const id = (await p.getAttribute('data-painel'))!
        await abrirPainel(page, id)
        const menor = await ampliado(page).evaluate((raiz) =>
          Math.min(
            ...[...raiz.querySelectorAll('text')].map(
              (t) => parseFloat(getComputedStyle(t).fontSize) * t.getScreenCTM()!.a,
            ),
          ),
        )
        if (menor < 9) miudos.push(`${id}: ${menor.toFixed(1)}`)
        const c = (await ampliado(page).locator('.chapa').boundingBox())!
        const cobre =
          c.x < mfd.x + mfd.width && mfd.x < c.x + c.width && c.y < mfd.y + mfd.height && mfd.y < c.y + c.height
        expect(cobre, id).toBe(false)
      }
      expect(miudos).toEqual([])
    })

    test('o lado tocado diz para onde a chave e o knob vão', async ({ page }) => {
      await abrirPainel(page, 'fuel-hyd')
      const signs = controle(page, 'signs-outlet')
      const chave = signs.locator('.acionavel')
      await expect(signs).toHaveAttribute('data-posicao', 'OFF/ON')
      await tocar(page, chave, 0.5, 0.2)
      await expect(signs).toHaveAttribute('data-posicao', 'BELTS/ON')
      await tocar(page, chave, 0.5, 0.2)
      await expect(signs).toHaveAttribute('data-posicao', 'PED-BELTS/OFF')
      await tocar(page, chave, 0.5, 0.8)
      await expect(signs).toHaveAttribute('data-posicao', 'BELTS/ON')

      const hyd = controle(page, 'hyd-pump')
      await expect(hyd).toHaveAttribute('data-posicao', 'ON')
      await tocar(page, hyd.locator('.acionavel'), 0.2, 0.5)
      await expect(hyd).toHaveAttribute('data-posicao', 'AUTO')
      await tocar(page, hyd.locator('.acionavel'), 0.8, 0.5)
      await expect(hyd).toHaveAttribute('data-posicao', 'ON')
    })

    test('a janela do sistema não cobre o painel nem o botão de começar', async ({ page }) => {
      await page.getByLabel('Etapa').selectOption({ label: 'POWER UP' })
      await abrirPainel(page, 'electrical')
      await controle(page, 'batt-1').locator('.acionavel').tap()
      const j = (await page.getByTestId('sistema').boundingBox())!
      for (const alvo of [ampliado(page).locator('.chapa'), botao(page, 'Começar'), botao(page, 'ENT')]) {
        const c = (await alvo.boundingBox())!
        const separados =
          j.x + j.width <= c.x + 1 || c.x + c.width <= j.x + 1 || j.y + j.height <= c.y + 1 || c.y + c.height <= j.y + 1
        expect(separados).toBe(true)
      }
      await controle(page, 'batt-2').locator('.acionavel').tap()
      await expect(page.getByTestId('inicio-do-mfd')).toBeVisible()
    })

    test('o checklist se faz só com toques no MFD', async ({ page }) => {
      await tocar(page, botao(page, 'FMS pequeno'), 0.8, 0.5)
      const selecionada = page.locator('[data-testid=linha][data-selecionada=true]')
      await expect(selecionada).toContainText('Emergency Door Locking Pin')
      await tocar(page, botao(page, 'FMS pequeno'), 0.2, 0.5)
      await expect(selecionada).toContainText('Courtesy Light')
      await botao(page, 'ENT').tap()
      await expect(page.locator('[data-marcada=true]')).toHaveCount(1)
    })

    test('a ajuda explica o toque, não o mouse', async ({ page }) => {
      await expect(page.getByText('Arraste as alavancas')).toBeVisible()
      await expect(page.getByText('Botão esquerdo')).toBeHidden()
    })
  })
}
