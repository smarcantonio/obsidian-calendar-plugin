import { readFile } from 'node:fs/promises';

const lockfilePath = new URL('../bun.lock', import.meta.url);
const lockfileContent = await readFile(lockfilePath, 'utf8');

if (/nexus-repository/i.test(lockfileContent)) {
  console.error(
    'bun.lock contains Nexus URLs. Regenerate lockfile with repo bunfig.toml settings.',
  );
  process.exit(1);
}
