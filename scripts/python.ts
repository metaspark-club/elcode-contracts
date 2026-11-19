// Locates the repository's Python virtual environment (.venv), on Windows or Unix,
// and makes sure it runs the Python version CI uses, so generated output matches.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { repoRoot } from './lib.ts';

export const venvDir = join(repoRoot, '.venv');
export const PYTHON_VERSION = '3.12';

export function venvExecutable(name: string): string | undefined {
  return [join(venvDir, 'Scripts', `${name}.exe`), join(venvDir, 'bin', name)].find((path) =>
    existsSync(path),
  );
}

/** Throws when .venv exists but runs a different Python version than CI. */
export function assertVenvPythonVersion(): void {
  const python = venvExecutable('python');
  if (!python) return;
  const version = execFileSync(
    python,
    ['-c', 'import sys; print(f"{sys.version_info[0]}.{sys.version_info[1]}")'],
    { encoding: 'utf8' },
  ).trim();
  if (version !== PYTHON_VERSION) {
    throw new Error(
      `.venv uses Python ${version}, but ${PYTHON_VERSION} is required. Delete .venv and run \`pnpm py:setup\`.`,
    );
  }
}

export function requireVenvExecutable(name: string): string {
  assertVenvPythonVersion();
  const path = venvExecutable(name);
  if (!path) {
    throw new Error(
      `${name} not found in .venv. Run \`pnpm py:setup\` first (needs Python ${PYTHON_VERSION}).`,
    );
  }
  return path;
}
