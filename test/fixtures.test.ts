// Every valid fixture passes and every invalid fixture fails, through the public validate().
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { loadFixtures, loadSchemas } from '../scripts/lib.ts';
import { schemaNames, validate, type SchemaName } from '../src/index.ts';

const fixtures = loadFixtures();
const schemaFiles = loadSchemas();

function isSchemaName(name: string): name is SchemaName {
  return (schemaNames as readonly string[]).includes(name);
}

describe('fixtures', () => {
  it('cover every schema with at least one valid and one invalid example', () => {
    for (const { name } of schemaFiles) {
      const set = fixtures[name];
      assert.ok(set, `no fixtures folder for ${name}`);
      assert.ok(Object.keys(set.valid).length > 0, `no valid fixture for ${name}`);
      assert.ok(Object.keys(set.invalid).length > 0, `no invalid fixture for ${name}`);
    }
  });

  it('have no folder without a schema', () => {
    for (const name of Object.keys(fixtures)) {
      assert.ok(isSchemaName(name), `fixtures/${name} has no matching schema`);
    }
  });

  for (const [name, set] of Object.entries(fixtures)) {
    if (!isSchemaName(name)) continue;
    for (const [fixture, data] of Object.entries(set.valid)) {
      it(`${name}: valid/${fixture} passes`, () => {
        const result = validate(name, data);
        assert.deepEqual(result.valid ? [] : result.errors, []);
      });
    }
    for (const [fixture, data] of Object.entries(set.invalid)) {
      it(`${name}: invalid/${fixture} fails`, () => {
        const result = validate(name, data);
        assert.equal(result.valid, false);
      });
    }
  }
});
