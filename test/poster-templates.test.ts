import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { it } from 'node:test';

import { isObject, readJson, repoRoot } from '../scripts/lib.ts';
import { validate, type PosterTemplate } from '../src/index.ts';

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

    const { canvas, text_slots, decorations = [] } = template as unknown as PosterTemplate;
    for (const slot of text_slots) {
      assert.ok(slot.font_size_min >= 24, `${slot.role} must fit at 24px or larger`);
    }
    for (const { bbox, points } of decorations) {
      assert.ok(bbox.x + bbox.w <= canvas.w && bbox.y + bbox.h <= canvas.h);
      if (!points) continue;

      // Every segment of a convex decoration has all other vertices on one side.
      let nonzeroArea = false;
      for (const [index, a] of points.entries()) {
        const b = points[(index + 1) % points.length] ?? a;
        assert.notDeepEqual(a, b, 'Decoration vertices must not repeat in sequence');
        const sides = points.map((p) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x));
        const positive = sides.some((side) => side > 1e-9);
        const negative = sides.some((side) => side < -1e-9);
        assert.ok(!(positive && negative), 'Decoration polygons must be convex');
        nonzeroArea ||= positive || negative;
      }
      assert.ok(nonzeroArea, 'Decoration polygons must have a nonzero area');
    }
  });
}
