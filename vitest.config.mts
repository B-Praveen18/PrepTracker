import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    pool: 'vmThreads', // default pool crashes on Node 26 ("reading 'config'")
    include: ['tests/**/*.test.ts'],
  },
});
