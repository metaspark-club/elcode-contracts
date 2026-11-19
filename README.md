# elcode-contracts

The shared definitions for **ELCODE Marketing Intelligence**: the formats the API, the web app and the AI service use to talk to each other. One source, JSON Schema 2020-12, generates TypeScript types and Python (Pydantic v2) models, so every side agrees on the same shapes.

Plans, decisions and task state live in the planning repository, [`ELCODE-org/elcode-marketing-intelligence`](https://github.com/ELCODE-org/elcode-marketing-intelligence).

## What's in it

| Path                                                     | What                                                                                       |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `schemas/`                                               | The JSON Schemas. One file per shape; files refer to each other by file name               |
| `fixtures/<schema>/valid/`, `fixtures/<schema>/invalid/` | Example payloads for every schema, used by the tests here and by consumers' contract tests |
| `generated/ts/`                                          | TypeScript types, the schemas and fixtures as modules, the operation registry. Generated   |
| `generated/python/`                                      | The `elcode-contracts` Python package with the Pydantic models. Generated                  |
| `src/index.ts`                                           | The package entry point: types, `validate()` and the operation helpers                     |
| `schema-versions.lock.json`                              | The recorded hash of every schema version                                                  |

### Schemas

| Name                                                        | Used for                                                                                                                                |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `operation-request`                                         | Body of `POST /v1/operations` (API worker → AI service)                                                                                 |
| `operation-submission`                                      | Response to `POST /v1/operations`                                                                                                       |
| `operation-status`                                          | Response to `GET /v1/operations/{id}` and `POST /v1/operations/{id}/cancel`: `operation-status-not-failed` or `operation-status-failed` |
| `operation-result`                                          | Response to `GET /v1/operations/{id}/result`                                                                                            |
| `error`                                                     | The one error format                                                                                                                    |
| `provenance`                                                | Prompt, model and pipeline versions behind a result                                                                                     |
| `operation-type`, `operation-state`, `revision-ref`, `uuid` | Shared building blocks                                                                                                                  |
| `system-echo-input`, `system-echo-output`                   | `system.echo`, a harmless test operation that checks the whole pipeline                                                                 |

Every operation type in `operation-type` has an input and an output schema named after it: `system.echo` uses `system-echo-input` and `system-echo-output`.

## Using it

### TypeScript (API and web app)

The package is published to GitHub Packages as `@elcode-org/contracts`. Install an exact version:

```sh
pnpm add -E @elcode-org/contracts@<version>
```

With this in the consumer's `.npmrc`, and a token that can read the organisation's packages:

```ini
@elcode-org:registry=https://npm.pkg.github.com
```

```ts
import { validate, validateOperationOutput, type OperationRequest } from '@elcode-org/contracts';

const result = validate('operation-result', body);
if (!result.valid) console.log(result.errors); // [{ path: '/input_hash', message: '...', keyword: 'pattern' }]
```

Exports: every generated type, `validate(schemaName, data)`, `validateOperationInput(type, input)`, `validateOperationOutput(type, output)`, `schemas`, `schemaNames`, `operationSchemas` and `fixtures`. The raw files are also available as `@elcode-org/contracts/schemas/<name>.json` and `@elcode-org/contracts/fixtures/...`.

### Python (AI service)

Install the models from the release tag (D-17). This needs read access to this repository.

```sh
pip install "git+https://github.com/ELCODE-org/elcode-contracts@v<version>#subdirectory=generated/python"
```

```python
from elcode_contracts import OperationRequest, OPERATION_MODELS

request = OperationRequest.model_validate_json(body)
input_model, output_model = OPERATION_MODELS[request.operation_type.value]
```

`SCHEMA_MODELS` maps every schema name to its model.

## Rules of the contract

- **Names:** fields and enum values are `snake_case`.
- **Service authentication (D-15):** every call between the API and the AI service carries the shared secret for its environment in the `X-Service-Secret` header, over HTTPS. A missing or wrong secret gets `401` with an `error` body whose code is `unauthorized`.
- **Idempotency:** `request_id` is the idempotency key. Sending the same `request_id` with the same `input_hash` returns the existing operation (`created: false`). The same `request_id` with a different `input_hash` is rejected with `409` and the code `request_conflict`.
- **Errors:** every error body follows `error`. Known codes:

  | Code               | Meaning                                           | Retryable |
  | ------------------ | ------------------------------------------------- | --------- |
  | `unauthorized`     | Missing or wrong shared secret                    | no        |
  | `invalid_request`  | The request doesn't match the contract            | no        |
  | `not_found`        | Unknown operation ID                              | no        |
  | `request_conflict` | `request_id` reused with a different `input_hash` | no        |
  | `unavailable`      | The service is starting, overloaded or down       | yes       |
  | `timeout`          | The operation passed its deadline                 | no        |
  | `invalid_output`   | The model's output failed validation              | no        |
  | `internal`         | Unexpected failure                                | yes       |

  New codes may be added in a minor release. A consumer that meets an unknown code acts on `retryable`.

- **Semantic rules** that a schema can't express are written in the schema's `description` and checked by the API, for example: `system.echo` output must repeat the input message.

## Changing a contract

Follow "Contract changes across repositories" in the planning repo's `.agents/workflow.md`. In this repository:

1. Edit the schema in `schemas/`. Changes to AI formats are reviewed by the AI team.
2. Increase its `x-schema-version`, and that of every schema that refers to it, directly or through another file. The test suite fails if a schema, or anything it refers to, changes while its version stays the same. Envelopes also carry the version in their `schema_version` field.
3. Add or update fixtures: at least one valid and one invalid example.
4. Run `pnpm schemas:lock`, which records the new version's hash (it never rewrites an old one), then `pnpm generate`.
5. Run the checks below and open a PR. CI fails if the generated files differ from a fresh `pnpm generate`.

A breaking change (removing or renaming a field, tightening a rule, changing a type) is a major release.

## Commands

Needs Node 24 LTS, pnpm and Python 3.12 (`uv` is used when installed).

| Command             | What it does                                                                   |
| ------------------- | ------------------------------------------------------------------------------ |
| `pnpm install`      | Install Node dependencies                                                      |
| `pnpm py:setup`     | Create `.venv` with Python 3.12 and the pinned generator and test tools        |
| `pnpm generate`     | Regenerate `generated/ts` and `generated/python` from the schemas and fixtures |
| `pnpm schemas:lock` | Record the hash of new schema versions                                         |
| `pnpm lint`         | ESLint and Prettier                                                            |
| `pnpm typecheck`    | Type-check                                                                     |
| `pnpm test`         | TypeScript tests: fixtures, schema rules, version lock, `validate()`           |
| `pnpm py:test`      | Install the Python package into `.venv`, then run the Python tests             |
| `pnpm build`        | Build the package into `dist/`                                                 |

Releases and publishing are described in the planning repo (MI-002).
