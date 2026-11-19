// Shared helpers for the build scripts and tests. Not part of the published package.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const repoRoot = resolve(import.meta.dirname, '..');
export const schemasDir = join(repoRoot, 'schemas');
export const fixturesDir = join(repoRoot, 'fixtures');
export const lockFile = join(repoRoot, 'schema-versions.lock.json');

export type JsonValue =
  null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };
export type JsonObject = { [key: string]: JsonValue };

export interface SchemaFile {
  /** File name without `.json`, for example `operation-request`. Also the schema's name in `validate()`. */
  name: string;
  schema: JsonObject;
  version: number;
  title: string;
}

export function readJson(path: string): JsonValue {
  return JSON.parse(readFileSync(path, 'utf8')) as JsonValue;
}

export function isObject(value: JsonValue | undefined): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function loadSchemas(): SchemaFile[] {
  return readdirSync(schemasDir)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((file) => {
      const schema = readJson(join(schemasDir, file));
      if (!isObject(schema)) throw new Error(`${file}: a schema must be a JSON object`);
      const version = schema['x-schema-version'];
      const title = schema.title;
      if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
        throw new Error(`${file}: x-schema-version must be a positive integer`);
      }
      if (typeof title !== 'string' || !/^[A-Z][A-Za-z0-9]*$/.test(title)) {
        throw new Error(`${file}: title must be a PascalCase type name`);
      }
      return { name: file.slice(0, -'.json'.length), schema, version, title };
    });
}

/** JSON with object keys sorted, so formatting changes don't count as schema changes. */
export function canonicalJson(value: JsonValue): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (isObject(value)) {
    const keys = Object.keys(value).sort();
    return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key] ?? null)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

/** Every `$ref` value inside a schema. */
export function refsIn(value: JsonValue): string[] {
  if (Array.isArray(value)) return value.flatMap(refsIn);
  if (!isObject(value)) return [];
  return Object.entries(value).flatMap(([key, child]) =>
    key === '$ref' && typeof child === 'string' ? [child] : refsIn(child),
  );
}

/**
 * Hash of a schema together with the hashes of every schema it refers to, so a change in a
 * referenced file (for example error.json) also changes the hash of each schema that uses it.
 */
export function schemaHash(
  name: string,
  files: readonly SchemaFile[],
  seen: string[] = [],
): string {
  if (seen.includes(name)) throw new Error(`circular $ref: ${[...seen, name].join(' -> ')}`);
  const file = files.find((candidate) => candidate.name === name);
  if (!file) throw new Error(`unknown schema ${name}`);
  const refs: JsonObject = {};
  for (const ref of [...new Set(refsIn(file.schema))].sort()) {
    const refName = ref.slice(0, -'.json'.length);
    refs[refName] = schemaHash(refName, files, [...seen, name]);
  }
  const digest = createHash('sha256')
    .update(canonicalJson({ schema: file.schema, refs }))
    .digest('hex');
  return `sha256:${digest}`;
}

/** Recorded hash per schema name and version. Entries are only ever added. */
export type VersionLock = Record<string, Record<string, string>>;

export function readLock(): VersionLock {
  return readJson(lockFile) as unknown as VersionLock;
}

export interface FixtureSet {
  valid: Record<string, JsonValue>;
  invalid: Record<string, JsonValue>;
}

export function loadFixtures(): Record<string, FixtureSet> {
  const result: Record<string, FixtureSet> = {};
  for (const name of readdirSync(fixturesDir).sort()) {
    const set: FixtureSet = { valid: {}, invalid: {} };
    for (const kind of ['valid', 'invalid'] as const) {
      const dir = join(fixturesDir, name, kind);
      const files = existsSync(dir)
        ? readdirSync(dir)
            .filter((file) => file.endsWith('.json'))
            .sort()
        : [];
      for (const file of files) {
        set[kind][file.slice(0, -'.json'.length)] = readJson(join(dir, file));
      }
    }
    result[name] = set;
  }
  return result;
}

/** system.echo -> system-echo; parse_document -> parse-document. */
export function operationFileStem(operationType: string): string {
  return operationType.replaceAll(/[._]/g, '-');
}
