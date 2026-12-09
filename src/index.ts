// Public entry point of @elcode-org/contracts.
import { Ajv2020, type ValidateFunction } from 'ajv/dist/2020.js';
import { isDateTime } from './date-time.ts';

import {
  operationSchemas,
  type OperationInputs,
  type OperationOutputs,
} from '../generated/ts/operations.ts';
import { schemaNames, schemas, type SchemaName } from '../generated/ts/schemas.ts';
import type { OperationType } from '../generated/ts/types.ts';

export type * from '../generated/ts/types.ts';
export { fixtures, type FixtureSet } from '../generated/ts/fixtures.ts';
export {
  operationSchemas,
  type OperationInputs,
  type OperationOutputs,
} from '../generated/ts/operations.ts';
export { schemaNames, schemas, type SchemaName } from '../generated/ts/schemas.ts';

/** One problem found by validation. `path` is a JSON Pointer into the data, `''` for the root. */
export interface ValidationIssue {
  path: string;
  message: string;
  keyword: string;
}

export type ValidationResult = { valid: true } | { valid: false; errors: ValidationIssue[] };

// allErrors stays off: the data is often untrusted (AI responses), so stop at the first problem.
const ajv = new Ajv2020({ strict: true });
ajv.addFormat('date-time', isDateTime);
ajv.addVocabulary(['x-schema-version']);
for (const name of schemaNames) ajv.addSchema({ ...schemas[name] }, `${name}.json`);

const compiled = new Map<SchemaName, ValidateFunction>();

function validatorFor(name: SchemaName): ValidateFunction {
  const cached = compiled.get(name);
  if (cached) return cached;
  const fn = ajv.getSchema(`${name}.json`);
  if (!fn) throw new Error(`Unknown schema: ${name}`);
  compiled.set(name, fn);
  return fn;
}

/** Validates data against one contract schema, by name (its file name without `.json`). */
export function validate(name: SchemaName, data: unknown): ValidationResult {
  const fn = validatorFor(name);
  if (fn(data)) return { valid: true };
  return {
    valid: false,
    errors: (fn.errors ?? []).map((error) => ({
      path: error.instancePath,
      message: error.message ?? 'is invalid',
      keyword: error.keyword,
    })),
  };
}

function schemasFor(type: OperationType): { input: SchemaName; output: SchemaName } {
  const entry = (operationSchemas as Partial<typeof operationSchemas>)[type];
  if (!entry) throw new Error(`Unknown operation type: ${type}`);
  return entry;
}

/** Validates an operation's `input` against the input schema for its type. */
export function validateOperationInput(type: OperationType, input: unknown): ValidationResult {
  return validate(schemasFor(type).input, input);
}

/** Validates an operation's `output` against the output schema for its type. */
export function validateOperationOutput(type: OperationType, output: unknown): ValidationResult {
  return validate(schemasFor(type).output, output);
}

/** Whether `input` is valid input for `type`. If so, it has that operation's generated input type. */
export function isOperationInput<T extends OperationType>(
  type: T,
  input: unknown,
): input is OperationInputs[T] {
  return validateOperationInput(type, input).valid;
}

/** Whether `output` is valid output for `type`. If so, it has that operation's generated output type. */
export function isOperationOutput<T extends OperationType>(
  type: T,
  output: unknown,
): output is OperationOutputs[T] {
  return validateOperationOutput(type, output).valid;
}
