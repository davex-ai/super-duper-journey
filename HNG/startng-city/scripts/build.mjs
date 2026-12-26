#!/usr/bin/env node
/**
 * Build the City into dist/:
 *   1. type-check + emit TS -> .build/
 *   2. assemble dist/ (js, index.html, styles, data snapshot, public assets)
 * No bundler dependency; output stays small and inspectable.
 */
import { spawnSync } from 'node:child_process';
import { cp, mkdir, rm, stat, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const PROJECT = join(ROOT, '..');
const DIST = join(PROJECT, 'dist');

async function dirSize(dir) {
  let total = 0;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) total += await dirSize(p);
    else total += (await stat(p)).size;
  }
  return total;
}

async function main() {
  console.log('• type-check + emit');
  const tscBin = join(PROJECT, 'node_modules', 'typescript', 'bin', 'tsc');
  const tsc = spawnSync(process.execPath, [tscBin, '-p', 'tsconfig.build.json'], {
    cwd: PROJECT,
    stdio: 'inherit',
  });
  if (tsc.status !== 0) process.exit(tsc.status ?? 1);

  console.log('• assemble dist/');
  await rm(DIST, { recursive: true, force: true });
  await mkdir(DIST, { recursive: true });
  await cp(join(PROJECT, '.build'), join(DIST, 'js'), { recursive: true });
  await cp(join(PROJECT, 'index.html'), join(DIST, 'index.html'));
  await cp(join(PROJECT, 'styles'), join(DIST, 'styles'), { recursive: true });
  await mkdir(join(DIST, 'data'), { recursive: true });
  await cp(join(PROJECT, 'data', 'snapshot.json'), join(DIST, 'data', 'snapshot.json'));
  try {
    await cp(join(PROJECT, 'public'), join(DIST), { recursive: true });
  } catch { /* no public assets */ }
  await rm(join(DIST, 'js', 'tsconfig.tsbuildinfo'), { force: true }).catch(() => {});

  const bytes = await dirSize(DIST);
  console.log(`• done: dist/ (${(bytes / 1024).toFixed(1)} KB total)`);
}

main().catch((err) => { console.error(err); process.exit(1); });
