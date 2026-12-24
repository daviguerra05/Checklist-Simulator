import { defineConfig } from '@playwright/test'

const url = 'http://localhost:5199'

export default defineConfig({
  testDir: './testes/tela',
  fullyParallel: true,
  workers: 4,
  use: {
    baseURL: url,
    // Usa o Edge que já vem no Windows, sem baixar outro navegador.
    channel: 'msedge',
  },
  webServer: {
    // Testa a versão do build: funciona mesmo com o `npm run dev` aberto.
    command: 'npx vite build && npx vite preview --port 5199 --strictPort',
    url,
  },
})
