// Behaviour of the public validation helpers.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  fixtures,
  isOperationInput,
  isOperationOutput,
  operationSchemas,
  validate,
  validateOperationInput,
  validateOperationOutput,
  type OperationInputs,
  type OperationOutputs,
  type OperationType,
  type SystemEchoOutput,
} from '../src/index.ts';

// Compile-time checks: the type maps have exactly one entry per operation type.
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const inputKeysMatch: Same<keyof OperationInputs, OperationType> = true;
const outputKeysMatch: Same<keyof OperationOutputs, OperationType> = true;
const echoOutputMapped: Same<OperationOutputs['system.echo'], SystemEchoOutput> = true;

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

  it('dispatches ingestion inputs and outputs to their registered schemas', () => {
    for (const type of Object.keys(operationSchemas) as OperationType[]) {
      if (!type.startsWith('ingestion.')) continue;

      const { input, output } = operationSchemas[type];
      const inputFixtures = fixtures[input];
      const outputFixtures = fixtures[output];
      assert.ok(inputFixtures && outputFixtures, type);

      for (const fixture of Object.values(inputFixtures.valid)) {
        assert.equal(validateOperationInput(type, fixture).valid, true, type);
      }
      for (const fixture of Object.values(outputFixtures.valid)) {
        assert.equal(validateOperationOutput(type, fixture).valid, true, type);
      }
    }
  });

  it('rejects an unknown operation type', () => {
    assert.throws(
      () => validateOperationInput('parse_document' as never, {}),
      /unknown operation/i,
    );
  });
});

describe('typed operation guards', () => {
  it('maps every operation type', () => {
    assert.deepEqual([inputKeysMatch, outputKeysMatch, echoOutputMapped], [true, true, true]);
  });

  it('narrows valid output to its contract type', () => {
    const value: unknown = { message: 'hello' };
    assert.equal(isOperationOutput('system.echo', value), true);
    if (isOperationOutput('system.echo', value)) {
      const typed: SystemEchoOutput = value;
      assert.equal(typed.message, 'hello');
    }
    assert.equal(isOperationOutput('system.echo', {}), false);
  });

  it('narrows valid input to its contract type', () => {
    assert.equal(isOperationInput('system.echo', { message: 'hello' }), true);
    assert.equal(isOperationInput('system.echo', { text: 'hello' }), false);
  });

  it('agrees with the validators on every operation fixture', () => {
    for (const type of Object.keys(operationSchemas) as OperationType[]) {
      const { input, output } = operationSchemas[type];
      for (const [name, guard, set] of [
        ['input', isOperationInput, fixtures[input]],
        ['output', isOperationOutput, fixtures[output]],
      ] as const) {
        assert.ok(set, `${type} ${name} has fixtures`);
        for (const fixture of Object.values(set.valid))
          assert.equal(guard(type, fixture), true, `${type} valid ${name}`);
        for (const fixture of Object.values(set.invalid))
          assert.equal(guard(type, fixture), false, `${type} invalid ${name}`);
      }
    }
  });

  it('rejects an unknown operation type', () => {
    assert.throws(() => isOperationOutput('parse_document' as never, {}), /unknown operation/i);
  });
});
