import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    env: {
      DATABASE_URL: 'postgresql://balcao:balcao@localhost:5432/balcao',
      UPLOAD_DIR: 'uploads-test',
      CORS_ORIGIN: 'http://127.0.0.1',
      AI_MODE: 'fake',
    },
  },
})
