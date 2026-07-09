import { readFile } from 'node:fs/promises';

const lockfilePath = new URL('../package-lock.json', import.meta.url);
const lockfileContent = await readFile(lockfilePath, 'utf8');

if (/nexus-repository/i.test(lockfileContent)) {
  console.error(
    'package-lock.json contains Nexus URLs. Regenerate lockfile with repo .npmrc settings.',
  );
  process.exit(1);
}
