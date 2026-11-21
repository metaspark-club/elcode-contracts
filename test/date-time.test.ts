import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fixtures, validate } from '../src/index.ts';

test('public operation timestamps require RFC 3339 date-times', () => {
  const operation = fixtures['api-operation']?.valid.example;
  assert.ok(typeof operation === 'object' && operation !== null);
  for (const value of ['2026-11-20T00:00:00.000Z', '2024-02-29T23:30:00+02:00']) {
    assert.equal(validate('api-operation', { ...operation, created_at: value }).valid, true, value);
  }
  for (const value of [
    'not-a-date',
    '2026-02-29T00:00:00Z',
    '2026-11-20',
    '2026-11-20T25:00:00Z',
  ]) {
    assert.equal(
      validate('api-operation', { ...operation, created_at: value }).valid,
      false,
      value,
    );
  }
});
