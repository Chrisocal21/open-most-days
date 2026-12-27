import { execSync } from 'node:child_process';
import { defineConfig } from 'vitest/config';

/** Which commit this is, so a report from a player says exactly which game they had. */
const version = () => {
  try { return (process.env.VERCEL_GIT_COMMIT_SHA ?? execSync('git rev-parse HEAD', { encoding: 'utf8' })).trim().slice(0, 7); } catch { return 'unknown'; }
};

export default defineConfig({
  server: { port: 3001, strictPort: true },
  preview: { port: 3001, strictPort: true },
  define: { __VERSION__: JSON.stringify(version()), __BUILT__: JSON.stringify(new Date().toISOString()) },
  worker: { format: 'es' },
  build: { target: 'es2023', chunkSizeWarningLimit: 1500 },
  test: { environment: 'node', include: ['tests/**/*.test.ts'], testTimeout: 60_000, hookTimeout: 60_000 },
});
