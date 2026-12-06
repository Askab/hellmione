import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:8000',
      '/sanctum': 'http://localhost:8000',
      '/broadcasting': 'http://localhost:8000',
    },
  },
  test: {
    environment: 'jsdom',
    // Tests live in tests/, mirroring src/ (helpers in tests/support/)
    include: ['tests/**/*.test.{js,jsx}'],
    setupFiles: ['./tests/support/setup.js'],
    // Lets Testing Library register its automatic cleanup after each test
    globals: true,
    restoreMocks: true,
  },
})
