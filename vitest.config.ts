import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

// Reuses the Vite config (aliases/plugins). Node environment by default: the
// only DOM-ish thing tests need is IndexedDB, and only the tests that touch
// Dexie import 'fake-indexeddb/auto' (see src/test/fakeDb.ts).
// Throwaway tests live in tests.local/ (gitignored, see WORKFLOW.md, Tests) and
// run only on demand: LOCAL_TESTS=1 npx vitest run
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'node',
      include: process.env.LOCAL_TESTS
        ? ['tests.local/**/*.test.{ts,tsx}']
        : ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
    },
  }),
)
