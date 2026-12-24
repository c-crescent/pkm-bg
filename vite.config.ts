import { execSync } from 'node:child_process';
import { defineConfig } from 'vitest/config';
import pkg from './package.json' with { type: 'json' };

/** Which build wrote a saved game: another build's saves can't be continued (src/ui/save.ts), and the lab replays a log on its commit. `+edits`: no commit holds it. */
function build() {
  const git = (args: string) => execSync(`git ${args}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  try { return `${pkg.version}+${git('rev-parse --short=12 HEAD')}${git('status --porcelain src') ? '+edits' : ''}`; } catch { return pkg.version; }
}

export default defineConfig({
  base: './',
  define: { __BUILD__: JSON.stringify(build()) },
  test: { include: ['tests/**/*.test.ts'] },
});
