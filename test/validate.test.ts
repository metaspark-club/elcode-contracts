// Behaviour of the public validation helpers.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { validate, validateOperationInput, validateOperationOutput } from '../src/index.ts';

describe('validate()', () => {
  it('reports where and why data is invalid', () => {
    const result = validate('system-echo-input', { message: '' });
    assert.ok(!result.valid);
    assert.deepEqual(
      result.errors.map((error) => error.path),
      ['/message'],
    );
    assert.ok(result.errors[0]?.message);
  });

  it('follows references to other schemas', () => {
    const result = validate('operation-status', {
      schema_version: 1,
      operation_id: 'op_1',
      request_id: 'not-a-uuid',
      state: 'queued',
    });
    assert.equal(result.valid, false);
  });

  it('rejects an unknown schema name', () => {
    assert.throws(() => validate('no-such-schema' as never, {}), /unknown schema/i);
  });
});

describe('operation input and output', () => {
  it('validates input by operation type', () => {
    assert.equal(validateOperationInput('system.echo', { message: 'hello' }).valid, true);
    assert.equal(validateOperationInput('system.echo', { text: 'hello' }).valid, false);
  });

  it('validates output by operation type', () => {
    assert.equal(validateOperationOutput('system.echo', { message: 'hello' }).valid, true);
    assert.equal(validateOperationOutput('system.echo', {}).valid, false);
  });

  it('rejects an unknown operation type', () => {
    assert.throws(
      () => validateOperationInput('parse_document' as never, {}),
      /unknown operation/i,
    );
  });
});
