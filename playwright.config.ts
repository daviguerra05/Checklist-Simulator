import { defineConfig } from '@playwright/test'

const url = 'http://localhost:5199'

export default defineConfig({
  testDir: './testes/tela',
  use: {
    baseURL: url,
    // Usa o Edge que já vem no Windows, sem baixar outro navegador.
    channel: 'msedge',
  },
  webServer: {
    command: 'npm run dev -- --port 5199 --strictPort',
    url,
  },
})
