import { execSync } from 'node:child_process';
import { defineConfig } from 'vitest/config';
import pkg from './package.json' with { type: 'json' };

/** Which build wrote a saved game: another build's saves are dropped (src/ui/save.ts). */
function build() {
  try { return `${pkg.version}+${execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()}`; } catch { return pkg.version; }
}

export default defineConfig({
  base: './',
  define: { __BUILD__: JSON.stringify(build()) },
  test: { include: ['tests/**/*.test.ts'] },
});
