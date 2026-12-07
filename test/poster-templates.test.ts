import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { it } from 'node:test';

import { isObject, readJson, repoRoot } from '../scripts/lib.ts';
import { validate } from '../src/index.ts';

const templatesDir = join(repoRoot, 'templates');
const catalogueFile = 'catalogue.json';
const templateFiles = readdirSync(templatesDir)
  .filter((file) => file.endsWith('.json') && file !== catalogueFile)
  .sort();

it('the poster catalogue lists every template file exactly once', () => {
  const catalogue = readJson(join(templatesDir, catalogueFile));
  assert.ok(isObject(catalogue) && Array.isArray(catalogue.templates));
  const listedFiles = catalogue.templates.map((id) => {
    assert.ok(typeof id === 'string');
    return `${id}.json`;
  });
  assert.deepEqual(templateFiles, listedFiles.sort());
  assert.ok(templateFiles.length > 0);
});

for (const file of templateFiles) {
  it(`validates poster template ${file}`, () => {
    const template = readJson(join(templatesDir, file));
    assert.ok(isObject(template));
    assert.deepEqual(validate('poster-template', template), { valid: true });
    assert.equal(template.template_id, basename(file, '.json'));
  });
}
