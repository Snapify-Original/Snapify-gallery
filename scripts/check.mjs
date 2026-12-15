// Bundles src/gallery.check.ts and runs it: no test framework, no browser.
import { buildSync } from 'esbuild';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'gallery-check-'));
const out = join(dir, 'check.cjs');
try {
  buildSync({ entryPoints: ['src/gallery.check.ts'], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'error' });
  const run = spawnSync(process.execPath, [out], { stdio: 'inherit' });
  process.exitCode = run.status ?? 1;
} finally {
  rmSync(dir, { recursive: true, force: true });
}
