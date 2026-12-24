import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      input: ['index.html', 'controles.html', 'visoes.html'],
    },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'testes/unidade/**/*.test.{ts,tsx}'],
  },
})
