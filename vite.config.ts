import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  server: {
    // Aceita conexões de outros aparelhos da rede, como o tablet.
    host: '0.0.0.0',
    fs: {
      // Os manuais são confidenciais: o servidor nunca os entrega. Os quatro primeiros são o padrão do Vite.
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem}',
        '**/.git/**',
        '**/Docs Aeronave Phenom 100/**',
        '**/Docs Painel Garmin 1000 Prodigy/**',
        '*.{pdf,jpg,jpeg,png,webp}',
      ],
    },
  },
  preview: {
    host: '0.0.0.0',
  },
  build: {
    rolldownOptions: {
      input: ['index.html', 'controles.html'],
    },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'testes/unidade/**/*.test.{ts,tsx}'],
  },
})
