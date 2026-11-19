import { readFileSync } from 'node:fs';

import { isObject, readJson } from './lib.ts';

const tag = process.argv[2] ?? '';
const version = /^v((?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*))$/.exec(tag)?.[1];
const pyprojectPath = 'generated/python/pyproject.toml';

function requireMatchingVersion(path: string, actual: string | undefined): void {
  if (actual === undefined) throw new Error(`${path} has no version`);
  if (actual !== version) {
    throw new Error(
      `${path} version ${JSON.stringify(actual)} does not match tag ${JSON.stringify(tag)}`,
    );
  }
}

try {
  if (!version) throw new Error(`Invalid release tag ${JSON.stringify(tag)}: expected vX.Y.Z`);

  const pkg = readJson('package.json');
  requireMatchingVersion(
    'package.json',
    isObject(pkg) && typeof pkg.version === 'string' ? pkg.version : undefined,
  );

  // The generator writes a double-quoted version in the [project] table.
  const project = readFileSync(pyprojectPath, 'utf8')
    .split(/^(?=\[)/m)
    .find((section) => /^\[project\]\r?$/m.test(section));
  const pythonVersion = /^version[ \t]*=[ \t]*"([^"\r\n]+)"[ \t]*\r?$/m.exec(project ?? '')?.[1];
  requireMatchingVersion(pyprojectPath, pythonVersion);
  console.log(`Release tag ${tag} matches both package versions.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
