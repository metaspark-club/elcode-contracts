// pnpm schemas:lock: records the hash of each schema at its current x-schema-version.
// It only adds entries. A changed schema whose version already has an entry is refused:
// bump x-schema-version instead.
import { existsSync, writeFileSync } from 'node:fs';

import { loadSchemas, lockFile, readLock, schemaHash, type VersionLock } from './lib.ts';

const lock: VersionLock = existsSync(lockFile) ? readLock() : {};
const refused: string[] = [];
let added = 0;

const files = loadSchemas();
for (const { name, version } of files) {
  const hash = schemaHash(name, files);
  const versions = (lock[name] ??= {});
  const recorded = versions[String(version)];
  if (recorded === undefined) {
    versions[String(version)] = hash;
    added += 1;
  } else if (recorded !== hash) {
    refused.push(`${name} v${String(version)}`);
  }
}

if (refused.length > 0) {
  console.error(
    `Changed without a version bump: ${refused.join(', ')}. Increase x-schema-version in each, then run again.`,
  );
  process.exit(1);
}

const sorted: VersionLock = Object.fromEntries(
  Object.keys(lock)
    .sort()
    .map((name) => [name, lock[name] ?? {}]),
);
writeFileSync(lockFile, `${JSON.stringify(sorted, null, 2)}\n`, 'utf8');
console.log(`Lock updated: ${String(added)} new entr${added === 1 ? 'y' : 'ies'}.`);
