// pnpm py:test: installs generated/python into .venv as a real package, then runs the Python tests.
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

import { repoRoot } from './lib.ts';
import { requireVenvExecutable } from './python.ts';

const python = requireVenvExecutable('python');
const run = (args: string[]): void => {
  execFileSync(python, args, { stdio: 'inherit', cwd: repoRoot });
};

run([
  '-m',
  'pip',
  'install',
  '--quiet',
  '--force-reinstall',
  '--no-deps',
  join(repoRoot, 'generated/python'),
]);
run(['-m', 'pytest', '-q', 'python/tests']);
