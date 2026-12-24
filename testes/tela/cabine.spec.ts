import { expect, type Locator, type Page, test } from '@playwright/test'
import inspecao from '../../conteudo/cockpit-cabin-safety-inspection.json' with { type: 'json' }

const ampliado = (page: Page) => page.getByTestId('ampliado')
const botao = (page: Page, id: string) => page.locator(`[data-painel="${id}"]`)
const caixa = async (l: Locator) => (await l.boundingBox())!

async function ampliar(page: Page, id: string) {
  await page.keyboard.press('Escape')
  await botao(page, id).click()
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running'),
  )
}

/** Id do painel de cada controle, lido da própria página. */
const paineis = (page: Page) =>
  page.locator('[data-painel]').evaluateAll((es) => es.map((e) => e.getAttribute('data-painel')!))

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/')
})

test('clique amplia, clique fora ou Esc volta', async ({ page }) => {
  await expect(ampliado(page)).toHaveCount(0)
  await ampliar(page, 'electrical')
  await expect(ampliado(page)).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(ampliado(page)).toHaveCount(0)

  await ampliar(page, 'electrical')
  const cabine = await caixa(page.getByTestId('cabine'))
  await page.mouse.click(cabine.x + cabine.width / 2, cabine.y + 4)
  await expect(ampliado(page)).toHaveCount(0)
})

test('cada painel ampliado fica sobre o próprio lugar, dentro da cabine e sem cobrir o MFD', async ({
  page,
}) => {
  const mfd = await caixa(page.getByTestId('mfd'))
  const cabine = await caixa(page.getByTestId('cabine'))
  const ids = await paineis(page)
  expect(ids).toHaveLength(15)

  for (const id of ids) {
    const antes = await caixa(botao(page, id))
    await ampliar(page, id)
    const depois = await caixa(ampliado(page).locator('.chapa'))
    const x = antes.x + antes.width / 2
    const y = antes.y + antes.height / 2
    expect(x > depois.x && x < depois.x + depois.width, `${id}: x`).toBe(true)
    expect(y > depois.y && y < depois.y + depois.height, `${id}: y`).toBe(true)
    expect(depois.x, id).toBeGreaterThanOrEqual(cabine.x)
    expect(depois.y, id).toBeGreaterThanOrEqual(cabine.y)
    expect(depois.y + depois.height, id).toBeLessThanOrEqual(cabine.y + cabine.height)
    expect(depois.x + depois.width, id).toBeLessThan(mfd.x)
    expect(await caixa(page.getByTestId('mfd'))).toEqual(mfd)
  }
})

test('nomes legíveis, sem se sobrepor e sem sair do painel', async ({ page }) => {
  const problemas: string[] = []
  for (const id of await paineis(page)) {
    await ampliar(page, id)
    problemas.push(
      ...(await ampliado(page).evaluate((raiz, painel) => {
        const achados: string[] = []
        const chapa = raiz.querySelector('.chapa')!.getBoundingClientRect()
        const textos = [...raiz.querySelectorAll('text')].map((t) => {
          const r = t.getBoundingClientRect()
          const corpo = parseFloat(getComputedStyle(t).fontSize) * t.getScreenCTM()!.a
          // O retângulo do texto tem folga em cima e embaixo: usa só a altura das maiúsculas.
          const folga = (r.height - r.height * 0.7) / 2
          return { nome: t.textContent!, corpo, l: r.left, r: r.right, t: r.top + folga, b: r.bottom - folga }
        })
        for (const [i, a] of textos.entries()) {
          if (a.corpo < 10) achados.push(`${painel}: "${a.nome}" com ${a.corpo.toFixed(1)} px`)
          if (a.l < chapa.left || a.r > chapa.right || a.t < chapa.top || a.b > chapa.bottom)
            achados.push(`${painel}: "${a.nome}" sai do painel`)
          for (const b of textos.slice(i + 1))
            if (a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b)
              achados.push(`${painel}: "${a.nome}" sobre "${b.nome}"`)
        }
        return achados
      }, id)),
    )
  }
  expect(problemas).toEqual([])
})

test('a inspeção inteira: aciona cada chave na cabine e marca cada item no MFD', async ({ page }) => {
  test.setTimeout(60_000)
  await page.getByRole('button', { name: 'CHKLIST', exact: true }).click()

  // Em que painel está cada controle.
  const painelDe = new Map<string, string>()
  for (const [i, id] of (await paineis(page)).entries()) {
    const controles = page.locator('.miniatura').nth(i).locator('[data-controle]')
    for (const c of await controles.evaluateAll((es) => es.map((e) => e.getAttribute('data-controle')!)))
      painelDe.set(c, id)
  }

  let aberto = ''
  for (const linha of inspecao.linhas) {
    if (linha.tipo !== 'item') continue
    for (const { controle, posicao } of linha.acoes ?? []) {
      if (posicao === null) continue
      const painel = painelDe.get(controle)!
      if (painel !== aberto) await ampliar(page, painel)
      aberto = painel
      await acionar(ampliado(page).locator(`[data-controle="${controle}"]`), posicao)
    }
    await page.getByRole('button', { name: 'ENT', exact: true }).click()
  }

  await expect(page.getByTestId('mensagem')).toHaveText('*Checklist Finished*')
  for (const { controle, posicao } of inspecao.linhas.flatMap((l) => l.acoes ?? [])) {
    if (posicao === null) continue
    await expect(page.locator(`.miniatura [data-controle="${controle}"]`)).toHaveAttribute(
      'data-posicao',
      posicao,
    )
  }
})

/** Leva o controle até a posição pelos mesmos gestos do usuário. */
async function acionar(controle: Locator, posicao: string) {
  await expect(controle).not.toHaveAttribute('data-posicao', posicao)
  const page = controle.page()
  if (await controle.getByTestId('manopla').count()) {
    const manopla = await caixa(controle.getByTestId('manopla'))
    const trilho = await caixa(controle.getByTestId('trilho'))
    const x = manopla.x + manopla.width / 2
    const y = manopla.y + manopla.height / 2
    const sobe = y > trilho.y + trilho.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, sobe ? trilho.y : trilho.y + trilho.height, { steps: 4 })
    await page.mouse.up()
  } else {
    const alvo = controle.locator('.acionavel').first()
    for (const button of ['left', 'left', 'left', 'right', 'right', 'right'] as const) {
      if ((await controle.getAttribute('data-posicao')) === posicao) break
      await alvo.click({ button })
    }
  }
  await expect(controle).toHaveAttribute('data-posicao', posicao)
}

test('acionar a chave não marca o item, e marcar não exige a chave certa nem avisa', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'CHKLIST', exact: true }).click()
  await ampliar(page, 'electrical')
  await ampliado(page).locator('[data-controle="gen-1"] .acionavel').click()
  await expect(page.locator('[data-marcada=true]')).toHaveCount(0)
  // GEN 1 não tem relação com o primeiro item: ele é aceito mesmo assim, sem mensagem.
  await page.getByRole('button', { name: 'ENT', exact: true }).click()
  await expect(page.locator('[data-marcada=true]')).toHaveCount(1)
  await expect(page.locator('[data-marcada=true]')).toHaveAttribute('data-cor', 'verde')
  await expect(page.getByTestId('mensagem')).toHaveText('')
})
