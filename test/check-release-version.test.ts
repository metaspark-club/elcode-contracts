import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/check-release-version.ts', import.meta.url));

function runCheck(
  t: TestContext,
  tag: string,
  {
    npmVersion = '0.1.0',
    pythonVersion = '0.1.0',
  }: {
    npmVersion?: string | null;
    pythonVersion?: string | null;
  } = {},
) {
  const cwd = mkdtempSync(join(tmpdir(), 'contracts-release-'));
  t.after(() => {
    rmSync(cwd, { recursive: true, force: true });
  });
  mkdirSync(join(cwd, 'generated/python'), { recursive: true });
  writeFileSync(
    join(cwd, 'package.json'),
    JSON.stringify(npmVersion === null ? {} : { version: npmVersion }),
  );
  const pythonVersionLine = pythonVersion === null ? '' : `version = "${pythonVersion}"\n`;
  writeFileSync(
    join(cwd, 'generated/python/pyproject.toml'),
    `[tool.example]\nversion = "0.1.0"\n\n[project]\nname = "elcode-contracts"\n${pythonVersionLine}`,
  );
  return spawnSync(process.execPath, [script, tag], { cwd, encoding: 'utf8' });
}

test('accepts a tag that matches both package versions', (t) => {
  const result = runCheck(t, 'v0.1.0');
  assert.equal(result.status, 0, result.stderr);
});

test('rejects a tag that differs from package.json', (t) => {
  const result = runCheck(t, 'v0.1.0', { npmVersion: '0.2.0' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /package\.json version "0\.2\.0" does not match tag "v0\.1\.0"/);
});

test('rejects a tag that differs from pyproject.toml', (t) => {
  const result = runCheck(t, 'v0.1.0', { pythonVersion: '0.2.0' });
  assert.equal(result.status, 1);
  assert.match(
    result.stderr,
    /generated\/python\/pyproject\.toml version "0\.2\.0" does not match tag "v0\.1\.0"/,
  );
});

test('rejects a pyproject.toml with no version in [project]', (t) => {
  const result = runCheck(t, 'v0.1.0', { pythonVersion: null });
  assert.equal(result.status, 1, result.stderr);
  assert.equal(result.stderr.trim(), 'generated/python/pyproject.toml has no version');
});

test('rejects a package.json with no version', (t) => {
  const result = runCheck(t, 'v0.1.0', { npmVersion: null });
  assert.equal(result.status, 1, result.stderr);
  assert.equal(result.stderr.trim(), 'package.json has no version');
});

test('rejects tags outside the vX.Y.Z release format', (t) => {
  for (const tag of ['0.1.0', 'v0.1', 'v00.1.0', 'v0.1.0-rc.1', 'v0.1.0+build']) {
    const result = runCheck(t, tag);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Invalid release tag .*expected vX\.Y\.Z/);
  }
});
