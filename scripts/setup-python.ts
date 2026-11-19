// pnpm py:setup: creates .venv with Python 3.12 and installs the pinned tools from
// python/requirements-dev.txt. Uses uv when available, otherwise the standard venv module.
import { execFileSync, spawnSync } from 'node:child_process';
import { join } from 'node:path';

import { repoRoot } from './lib.ts';
import { PYTHON_VERSION, requireVenvExecutable, venvDir, venvExecutable } from './python.ts';

const requirements = join(repoRoot, 'python/requirements-dev.txt');

function works(command: string, args: string[]): boolean {
  return spawnSync(command, args, { stdio: 'ignore' }).status === 0;
}

function run(command: string, args: string[]): void {
  execFileSync(command, args, { stdio: 'inherit' });
}

if (works('uv', ['--version'])) {
  if (!venvExecutable('python')) run('uv', ['venv', '--python', PYTHON_VERSION, venvDir]);
  run('uv', ['pip', 'install', '--python', requireVenvExecutable('python'), '-r', requirements]);
} else {
  if (!venvExecutable('python')) {
    const launcher = [
      ['py', [`-${PYTHON_VERSION}`]],
      [`python${PYTHON_VERSION}`, []],
    ].find(([command, args]) => works(command as string, [...(args as string[]), '--version'])) as
      [string, string[]] | undefined;
    if (!launcher)
      throw new Error(`Python ${PYTHON_VERSION} not found. Install it, or install uv.`);
    run(launcher[0], [...launcher[1], '-m', 'venv', venvDir]);
  }
  const python = requireVenvExecutable('python');
  run(python, ['-m', 'pip', 'install', '--quiet', '--upgrade', 'pip']);
  run(python, ['-m', 'pip', 'install', '--quiet', '-r', requirements]);
}
console.log('Python environment ready in .venv');
