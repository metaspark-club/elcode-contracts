// Rules every schema file follows, and the version lock that catches unversioned changes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import {
  isObject,
  loadSchemas,
  operationFileStem,
  readJson,
  readLock,
  refsIn,
  repoRoot,
  schemaHash,
  type JsonValue,
} from '../scripts/lib.ts';

const schemaFiles = loadSchemas();
const byName = new Map(schemaFiles.map((file) => [file.name, file]));

function enumOf(name: string, property?: string): JsonValue[] {
  const schema = byName.get(name)?.schema;
  const properties = schema?.properties;
  const target =
    property === undefined ? schema : isObject(properties) ? properties[property] : undefined;
  const values = isObject(target) ? target.enum : undefined;
  assert.ok(Array.isArray(values), `${name} has no enum`);
  return values;
}

describe('schema files', () => {
  for (const { name, schema, title } of schemaFiles) {
    it(`${name}: uses draft 2020-12 and its file name as $id`, () => {
      assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
      assert.equal(schema.$id, `${name}.json`);
    });

    it(`${name}: refers only to other schema files, never to inner definitions`, () => {
      for (const ref of refsIn(schema)) {
        assert.match(ref, /^[a-z0-9-]+\.json$/, `${name} has $ref ${ref}`);
        assert.ok(byName.has(ref.slice(0, -'.json'.length)), `${name} refers to missing ${ref}`);
      }
      assert.equal(schema.$defs, undefined, 'put shared shapes in their own file');
    });

    it(`${name}: has a unique title`, () => {
      assert.equal(schemaFiles.filter((file) => file.title === title).length, 1);
    });
  }

  const additiveOnWire2 = new Set([
    'operation-request',
    'operation-result',
    'operation-status-failed',
    'operation-status-not-failed',
  ]);

  it('envelopes carry their wire protocol version', () => {
    for (const { name, schema, version } of schemaFiles) {
      const properties = schema.properties;
      if (!isObject(properties) || !isObject(properties.schema_version)) continue;
      // The request and result lock versions also track changes to the operation registry, and
      // the status lock versions track the optional `usage` (0.8.0). Additive changes keep wire 2.
      const wireVersion = additiveOnWire2.has(name) ? 2 : version;
      assert.equal(properties.schema_version.const, wireVersion, name);
    }
  });
});

describe('version lock', () => {
  const lock = readLock();

  for (const { name, version } of schemaFiles) {
    it(`${name}: v${String(version)} matches the hash recorded for that version`, () => {
      const recorded = lock[name]?.[String(version)];
      assert.ok(
        recorded,
        `${name} v${String(version)} is not in schema-versions.lock.json. Run pnpm schemas:lock.`,
      );
      assert.equal(
        schemaHash(name, schemaFiles),
        recorded,
        `${name} or a schema it refers to changed without a version bump. Increase x-schema-version here (and in the changed file), then run pnpm schemas:lock.`,
      );
    });
  }
});

describe('operations', () => {
  it('every operation type has an input and an output schema', () => {
    for (const type of enumOf('operation-type')) {
      if (typeof type !== 'string') assert.fail('operation types are strings');
      const stem = operationFileStem(type);
      assert.ok(byName.has(`${stem}-input`), `missing ${stem}-input.json`);
      assert.ok(byName.has(`${stem}-output`), `missing ${stem}-output.json`);
    }
  });

  it('the two status shapes together cover every operation state', () => {
    const notFailed = enumOf('operation-status-not-failed', 'state');
    assert.deepEqual([...notFailed, 'failed'].sort(), [...enumOf('operation-state')].sort());
  });
});

describe('generated Python package', () => {
  it('has the same version as the npm package', () => {
    const pkg = readJson(join(repoRoot, 'package.json'));
    assert.ok(isObject(pkg) && typeof pkg.version === 'string');
    const pyproject = readFileSync(join(repoRoot, 'generated/python/pyproject.toml'), 'utf8');
    assert.ok(pyproject.split('\n').includes(`version = "${pkg.version}"`), pyproject);
  });
});
