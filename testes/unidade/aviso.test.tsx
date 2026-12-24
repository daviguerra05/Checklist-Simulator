import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { App } from '../../src/App'

test('a página traz o aviso de estudo', () => {
  expect(renderToStaticMarkup(<App />)).toContain('somente para estudo, não usar em voo')
})
