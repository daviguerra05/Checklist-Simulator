import { expect, type Page, test } from '@playwright/test'
import mensagens from '../../conteudo/cas/mensagens.json' with { type: 'json' }

const botao = (page: Page, nome: string) => page.getByRole('button', { name: nome, exact: true })
const busca = (page: Page) => page.getByLabel('Mensagem CAS')
const checklist = (page: Page) => page.getByTestId('campo-checklist')

async function abrirCas(page: Page, mensagem: string) {
  await busca(page).fill(mensagem)
  await page.getByTestId('achadas').getByRole('button').first().click()
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/')
})

test('busca por mensagem CAS abre o procedimento, e RETURN volta', async ({ page }) => {
  await botao(page, 'CHKLIST').click()
  await busca(page).fill('hyd')
  await expect(page.getByTestId('achadas').getByRole('button')).toHaveText([
    /HYD HI TEMP/,
    /HYD LO PRES/,
  ])
  await page.getByRole('button', { name: /HYD LO PRES/ }).click()
  await expect(checklist(page)).toHaveText('HYD LO PRES')
  await expect(page.getByTestId('campo-grupo')).toHaveText('Hydraulic')
  // A busca se fecha, e Enter volta a ser ENT.
  await expect(page.getByTestId('achadas')).toHaveCount(0)
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-marcada=true]')).toHaveCount(1)
  await botao(page, 'RETURN').click()
  await expect(checklist(page)).toHaveText('COCKPIT/CABIN SAFETY INSPECTION')
})

test('E2 FIRE leva ao procedimento dos dois motores; crew awareness não abre nada', async ({
  page,
}) => {
  await abrirCas(page, 'E2 FIRE')
  await expect(checklist(page)).toHaveText('E1 (2) FIRE')
  await busca(page).fill('GPU CONNECTED')
  await expect(page.getByTestId('achadas')).toContainText('Crew awareness')
  await expect(page.getByTestId('achadas').getByRole('button')).toHaveCount(0)
  await busca(page).fill('NAO EXISTE')
  await expect(page.getByTestId('achadas')).toContainText('Nenhuma mensagem')
})

test('a decisão aparece em texto corrido: If Yes recuado, If No depois do END', async ({ page }) => {
  await abrirCas(page, 'GEN OVLD')
  const texto = await page.getByTestId('pagina-checklist').locator('ul').innerText()
  const ordem = ['GEN OVLD MESSAGE EXTINGUISHES?', 'If Yes:', 'END', 'If No:', 'WSHLD 2 Switch']
  const lugares = ordem.map((t) => texto.indexOf(t))
  expect(lugares.every((l) => l >= 0)).toBe(true)
  expect([...lugares].sort((a, b) => a - b)).toEqual(lugares)
})

test('em todo procedimento, cada linha chega a aparecer girando o FMS', async ({ page }) => {
  test.setTimeout(90_000)
  const vistos = new Set<string>()
  const escondidas: string[] = []
  for (const m of mensagens) {
    if (!m.checklist || vistos.has(m.checklist)) continue
    vistos.add(m.checklist)
    await abrirCas(page, m.mensagem)
    escondidas.push(
      ...(await page.evaluate(async (nome) => {
        const lista = document.querySelector('[data-testid=pagina-checklist] ul')!
        const linhas = [...lista.children]
        const viu = new Set<Element>()
        const quadro = () => new Promise((r) => requestAnimationFrame(() => r(null)))
        for (let i = 0; i < 60; i++) {
          await quadro()
          const v = lista.getBoundingClientRect()
          for (const l of linhas) {
            const r = l.getBoundingClientRect()
            if (r.top >= v.top - 2 && r.bottom <= v.bottom + 2) viu.add(l)
          }
          const antes = lista.scrollTop
          const noFim = document.querySelector('[data-testid=fim][data-selecionada=true]')
          window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }))
          await quadro()
          if (noFim && lista.scrollTop === antes) break
        }
        return linhas.filter((l) => !viu.has(l)).map((l) => `${nome}: ${l.textContent!.slice(0, 60)}`)
      }, m.mensagem)),
    )
  }
  expect(vistos.size).toBeGreaterThan(80)
  expect(escondidas).toEqual([])
})
