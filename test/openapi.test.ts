import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { isObject, readJson, refsIn, repoRoot } from '../scripts/lib.ts';

const documentPath = 'openapi/elcode-api.openapi.json';
const refs = refsIn(readJson(join(repoRoot, documentPath)));

test('OpenAPI references existing schema files and ships them in the package', (t) => {
  assert.ok(refs.length > 0);
  const required = new Set([documentPath]);
  for (const ref of refs) {
    assert.match(ref, /^\.\.\/schemas\/[a-z0-9-]+\.json$/);
    const path = ref.slice('../'.length);
    assert.ok(existsSync(join(repoRoot, path)), `missing ${ref}`);
    required.add(path);
  }

  // pnpm has no pack --dry-run; packing into a temporary directory is offline and
  // exercises pnpm's real pack list without publishing or installing anything.
  const destination = mkdtempSync(join(tmpdir(), 'contracts-pack-'));
  t.after(() => {
    rmSync(destination, { recursive: true, force: true });
  });
  const pnpm = process.env.npm_execpath;
  assert.ok(pnpm, 'run through pnpm test');
  const packed = spawnSync(process.execPath, [pnpm, 'pack', '--pack-destination', destination], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  assert.equal(packed.status, 0, packed.stderr);
  const archive = readdirSync(destination).find((file) => file.endsWith('.tgz'));
  assert.ok(archive, packed.stdout);
  const listing = spawnSync('tar', ['-tzf', archive], { cwd: destination, encoding: 'utf8' });
  assert.equal(listing.status, 0, listing.stderr);
  const files = new Set(
    listing.stdout
      .trim()
      .split(/\r?\n/)
      .map((file) => file.replace(/^package\//, '')),
  );
  // Include transitive schema references, not just those directly in OpenAPI.
  for (const file of readdirSync(join(repoRoot, 'schemas'))) {
    required.add(`schemas/${file}`);
  }
  for (const file of required) assert.ok(files.has(file), `package is missing ${file}`);
  const pkg = readJson(join(repoRoot, 'package.json'));
  assert.ok(isObject(pkg) && isObject(pkg.exports));
  assert.equal(pkg.exports['./openapi/*'], './openapi/*');
});
