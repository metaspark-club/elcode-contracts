# elcode-contracts

The shared definitions for **ELCODE Marketing Intelligence**: the formats the API, the web app and the AI service use to talk to each other. One source, JSON Schema 2020-12, generates TypeScript types and Python (Pydantic v2) models, so every side agrees on the same shapes.

Plans, decisions and task state live in the planning repository, [`ELCODE-org/elcode-marketing-intelligence`](https://github.com/ELCODE-org/elcode-marketing-intelligence).

## What's in it

| Path                                                     | What                                                                                       |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `openapi/`                                               | Deprecated (D-28): the former public HTTP API description, now owned by `elcode-api`       |
| `schemas/`                                               | The JSON Schemas. One file per shape; files refer to each other by file name               |
| `fixtures/<schema>/valid/`, `fixtures/<schema>/invalid/` | Example payloads for every schema, used by the tests here and by consumers' contract tests |
| `templates/`                                             | Seven poster templates and their catalogue                                                 |
| `generated/ts/`                                          | TypeScript types, the schemas and fixtures as modules, the operation registry. Generated   |
| `generated/python/`                                      | The `elcode-contracts` Python package with the Pydantic models. Generated                  |
| `src/index.ts`                                           | The package entry point: types, `validate()` and the operation helpers                     |
| `schema-versions.lock.json`                              | The recorded hash of every schema version                                                  |

### Schemas

| Name                                                        | Used for                                                                                                                                   |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `api-brand`, `api-brand-list`                               | Deprecated (D-28). Public API brand workspace create (201) and list responses                                                              |
| `api-operation-created`                                     | Deprecated (D-28). Public API create-operation response (202)                                                                              |
| `api-operation`                                             | Deprecated (D-28). Public API read and cancel responses, including failures and proposals                                                  |
| `api-error`                                                 | Deprecated (D-28). Public API error envelope with upper-case codes and `request_id`; readiness details only for `DEPENDENCIES_UNAVAILABLE` |
| `api-health-live`, `api-health-ready`                       | Deprecated (D-28). Public API liveness and dependency readiness reports                                                                    |
| `operation-request`                                         | Body of `POST /v1/operations` (API worker → AI service)                                                                                    |
| `operation-submission`                                      | Response to `POST /v1/operations`                                                                                                          |
| `operation-status`                                          | Response to `GET /v1/operations/{id}` and `POST /v1/operations/{id}/cancel`: `operation-status-not-failed` or `operation-status-failed`    |
| `operation-result`                                          | Response to `GET /v1/operations/{id}/result`                                                                                               |
| `error`                                                     | AI-service error format                                                                                                                    |
| `provenance`                                                | Prompt, model and pipeline versions behind a result                                                                                        |
| `operation-usage`, `operation-usage-entry`                  | Optional `usage` on a finished status: processing time, and per model the sends, tokens and the provider's reported cost                   |
| `operation-type`, `operation-state`, `revision-ref`, `uuid` | Shared building blocks                                                                                                                     |
| `system-echo-input`, `system-echo-output`                   | `system.echo`, a harmless test operation that checks the whole pipeline                                                                    |

Every operation type in `operation-type` has an input and an output schema named after it: `system.echo` uses `system-echo-input` and `system-echo-output`.

| Group                 | Schemas                                                                                                                                                                                                                                           | Used for                                                                                                               |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Content operations    | `content-generate-captions-input`, `content-generate-captions-output`                                                                                                                                                                             | Generate caption proposals from a brief or an open request                                                             |
| Content operations    | `content-rewrite-caption-field-input`, `content-rewrite-caption-field-output`                                                                                                                                                                     | Rewrite one caption field or poster text layer                                                                         |
| Content operations    | `content-clarify-input`, `content-clarify-output`                                                                                                                                                                                                 | Ask a focused question with selectable options; no snapshot                                                            |
| Content operations    | `content-generate-visual-draft-input`, `content-generate-visual-draft-output`                                                                                                                                                                     | Propose an editable visual from an approved caption                                                                    |
| Content operations    | `content-regenerate-background-input`, `content-regenerate-background-output`                                                                                                                                                                     | Replace only the background of a pinned design                                                                         |
| Content operations    | `content-remove-background-input`, `content-remove-background-output`                                                                                                                                                                             | Generate a mask from a photo pinned by a `source_revision` dependency                                                  |
| Content operations    | `content-interpret-feedback-input`, `content-interpret-feedback-output`                                                                                                                                                                           | Route a comment and optionally propose a property patch without applying it                                            |
| Content operations    | Other schemas with the operation's stem (for example, `content-generate-captions-candidate`)                                                                                                                                                      | Operation-specific building blocks and variants                                                                        |
| Ingestion operations  | `ingestion-parse-document-input`, `ingestion-parse-document-output`                                                                                                                                                                               | Parse an uploaded document or replacement text into passages                                                           |
| Ingestion operations  | `ingestion-screen-passages-input`, `ingestion-screen-passages-output`                                                                                                                                                                             | Screen passages for instruction-like text                                                                              |
| Ingestion operations  | `ingestion-classify-source-input`, `ingestion-classify-source-output`                                                                                                                                                                             | Classify a source and identify relevant brand package sections                                                         |
| Ingestion operations  | `ingestion-extract-evidence-input`, `ingestion-extract-evidence-output`                                                                                                                                                                           | Extract evidence with verified quotes from source passages                                                             |
| Ingestion operations  | `ingestion-describe-photo-input`, `ingestion-describe-photo-output`                                                                                                                                                                               | Describe a photo and suggest ways to use it                                                                            |
| Ingestion operations  | `ingestion-embed-texts-input`, `ingestion-embed-texts-output`                                                                                                                                                                                     | Build text and generate embeddings for search                                                                          |
| Ingestion operations  | `ingestion-detect-conflicts-input`, `ingestion-detect-conflicts-output`                                                                                                                                                                           | Find conflicting statements in related source material. Pinned: `source_revision` entries for the statements           |
| Ingestion operations  | `ingestion-generate-questions-input`, `ingestion-generate-questions-output`                                                                                                                                                                       | Ask follow-up questions about gaps in a draft brand package                                                            |
| Ingestion operations  | `ingestion-analyse-answers-input`, `ingestion-analyse-answers-output`                                                                                                                                                                             | Extract statements and claims from answers and identify remaining gaps. Pinned: one `answer_revision` entry per answer |
| Ingestion operations  | `ingestion-suggest-answers-input`, `ingestion-suggest-answers-output`                                                                                                                                                                             | Suggest evidence-backed answers to existing questions. Pinned: `source_revision` entries for the evidence              |
| Context snapshot      | `context-snapshot`, `context-snapshot-*`                                                                                                                                                                                                          | Frozen brand package fields, eligible facts and assets, voice examples and known gaps; embedded in the input           |
| Design document       | `design-document`, `design-layer` and other `design-*` schemas                                                                                                                                                                                    | Editable format 2 for posters, including off-canvas layers                                                             |
| Poster templates      | `poster-template` and its component schemas                                                                                                                                                                                                       | Brand-agnostic poster layouts                                                                                          |
| Shared content blocks | `content-id`, `content-fact-id`, `content-asset-id`, `content-hash`, `content-date`, `content-hex-colour`, `content-language`, `content-platform`, `content-warning`, `content-needs-input-item`, `content-claim-used`, `content-generated-asset` | Reusable scalars, claim references, diagnostics and generated asset records                                            |

Format 2 keeps layers in back-to-front order with exactly one background layer at the start. Visual outputs list up to three generated background asset IDs in `background_candidates`, with the selected asset first. Use an empty list when the design uses no generated background.

## Using it

### TypeScript (API and web app)

Install the package as described in [Consumer setup](#consumer-setup).

```ts
import { isOperationOutput, validate, type OperationRequest } from '@elcode-org/contracts';

const result = validate('operation-result', body);
if (!result.valid) console.log(result.errors); // [{ path: '/input_hash', message: '...', keyword: 'pattern' }]

// A type guard: valid output is narrowed to the operation's generated output type.
if (isOperationOutput('system.echo', output)) console.log(output.message); // output: SystemEchoOutput
```

Exports: every generated type, `validate(schemaName, data)`, `validateOperationInput(type, input)`, `validateOperationOutput(type, output)`, the type guards `isOperationInput(type, input)` and `isOperationOutput(type, output)` with the type maps `OperationInputs` and `OperationOutputs`, `schemas`, `schemaNames`, `operationSchemas` and `fixtures`. The raw files are also available as `@elcode-org/contracts/schemas/<name>.json`, `@elcode-org/contracts/fixtures/...` and `@elcode-org/contracts/templates/<file>.json`. Use `templates/catalogue.json` to discover the shipped template IDs.

### Python (AI service)

Install the models as described in [Consumer setup](#consumer-setup).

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
- **AI-service errors:** AI-service error bodies follow `error`. Public HTTP API errors follow `api-error` instead, with upper-case codes and `request_id`. Known AI-service codes:

  | Code                    | Meaning                                                                                                                       | Retryable |
  | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------- | --------- |
  | `unauthorized`          | Missing or wrong shared secret                                                                                                | no        |
  | `invalid_request`       | The request doesn't match the contract                                                                                        | no        |
  | `not_found`             | Unknown operation ID                                                                                                          | no        |
  | `request_conflict`      | `request_id` reused with a different `input_hash`                                                                             | no        |
  | `unavailable`           | The service is starting, overloaded or down                                                                                   | yes       |
  | `timeout`               | The operation passed its deadline                                                                                             | no        |
  | `invalid_output`        | The model's output failed validation                                                                                          | no        |
  | `internal`              | Unexpected failure                                                                                                            | yes       |
  | `unsupported_language`  | The request's language isn't supported; detected before any model call                                                        | no        |
  | `needs_input`           | The brand package lacks information the operation can't safely invent; `details.needs_input` lists the missing package fields | no        |
  | `file_unreadable`       | The file is corrupt, encrypted or cannot be opened                                                                            | no        |
  | `no_text_layer`         | The PDF has no text layer, as with some scanned documents                                                                     | no        |
  | `unsupported_file_type` | The file is outside the supported formats (PDF, DOCX, TXT, Markdown, JPEG, PNG and WebP)                                      | no        |
  | `file_too_large`        | The file exceeds the size or page limit                                                                                       | no        |

  New codes may be added in a minor release. A consumer that meets an unknown code acts on `retryable`.

- **Operation stages.** AI operation statuses may report the current or last pipeline step in `stage`. Ingestion stages are `parsing`, `screening`, `classifying`, `extracting`, `checking_quotes`, `describing`, `embedding`, `detecting_conflicts` and `generating_questions`.

- **Semantic rules** that a schema can't express are written in the schema's `description` and checked by the API, for example: `system.echo` output must repeat the input message.

## Public API description (deprecated)

**Deprecated (D-28).** The HTTP API description now lives in `elcode-api`: it commits `openapi/elcode-api.openapi.json` with its own `api-*` response schemas, and the web app generates its client types from that file. This package is released only when an AI-shared definition changes.

`openapi/elcode-api.openapi.json`, the `api-*` schemas and their fixtures stay in this repository and in published versions up to 0.3.0, so existing installs keep working, but they are no longer updated and don't describe routes added after 0.3.0. They are removed in the next AI release. Don't read them in new code. `pnpm lint` keeps linting the file with Redocly until it is removed.

## Changing a contract

Follow "Contract changes across repositories" in the planning repo's `.agents/workflow.md`. In this repository:

1. Edit the schema in `schemas/`. Changes to AI formats are reviewed by the AI team.
2. Increase its `x-schema-version`, and that of every schema that refers to it, directly or through another file. The test suite fails if a schema, or anything it refers to, changes while its version stays the same. The request and result `schema_version` fields track the wire protocol and stay at version 2 for additive operation registry changes.
3. Add or update fixtures: at least one valid and one invalid example.
4. Run `pnpm schemas:lock`, which records the new version's hash (it never rewrites an old one), then `pnpm generate`.
5. Run the checks below and open a PR. CI fails if the generated files differ from a fresh `pnpm generate`.

## Commands

Needs Node 24 LTS, pnpm and Python 3.12 (`uv` is used when installed).

| Command             | What it does                                                                         |
| ------------------- | ------------------------------------------------------------------------------------ |
| `pnpm install`      | Install Node dependencies                                                            |
| `pnpm py:setup`     | Create `.venv` with Python 3.12 and the pinned generator and test tools              |
| `pnpm generate`     | Regenerate `generated/ts` and `generated/python` from the schemas and fixtures       |
| `pnpm schemas:lock` | Record the hash of new schema versions                                               |
| `pnpm lint`         | ESLint, Prettier and Redocly recommended OpenAPI lint (relative references resolved) |
| `pnpm typecheck`    | Type-check                                                                           |
| `pnpm test`         | TypeScript tests: fixtures, schema rules, version lock, `validate()`                 |
| `pnpm py:test`      | Install the Python package into `.venv`, then run the Python tests                   |
| `pnpm build`        | Build the package into `dist/`                                                       |

## Versioning

Use semantic versions.

- A **major** bump is required if a consumer on either version can reject a payload valid under the other. Most schemas are closed, so adding any field, even an optional one, is breaking. So are removing or renaming a field, tightening a rule, and changing a type.
- A **minor** bump covers additions older consumers still accept, such as new error codes or new schemas or fixtures unused by existing messages. Error codes match a pattern, and consumers use `retryable` for unknown codes.
- A **patch** bump covers descriptions, docs, and fixes that preserve which payloads validate.

Add an entry to `CHANGELOG.md` for every release. `package.json` is the source for the release version. `pnpm generate` copies it into the Python package.

## Releasing

1. Set the new version in `package.json` and run `pnpm generate`.
2. Add the release to `CHANGELOG.md`. Open a PR with the version, changelog and generated files.
3. In the release PR, replace `Unreleased` with the release date (`YYYY-MM-DD`). Merge after CI passes.
4. Update your local `main` with `git switch main` and `git pull --ff-only`. Run `git tag -a vX.Y.Z -m "Release vX.Y.Z"` on the merged release commit.
5. Get permission to publish, then run `git push origin vX.Y.Z`.

The release workflow checks that the tag points to a commit on `main` and that `vX.Y.Z` matches the versions in `package.json` and `generated/python/pyproject.toml`. It runs lint, type checks, generation and the generated-file check, TypeScript and Python tests, and the build. It then packs and publishes to GitHub Packages. A re-run succeeds without publishing if the registry already has the same tarball. It fails if the published checksums differ.

## Consumer setup

### TypeScript

Add the scope to the consumer's project `.npmrc`, and commit it:

```ini
@elcode-org:registry=https://npm.pkg.github.com
```

The token line goes in your user-level `~/.npmrc`, never in the project. pnpm 11 ignores registry credentials from a project `.npmrc`, so the install fails with `401`.

```ini
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

For local development, set `NODE_AUTH_TOKEN` to a personal access token (classic) with `read:packages` and access to the package. In consumer CI, `actions/setup-node` with `registry-url: https://npm.pkg.github.com` writes the token line to the user-level config for you. Set `NODE_AUTH_TOKEN` to the job's `GITHUB_TOKEN` and grant it `packages: read` under `permissions`. In the package's **Manage Actions access** settings, grant read access to `elcode-api` and `elcode-web`.

Install the exact version and commit the lockfile.

```sh
pnpm add -E @elcode-org/contracts@0.4.0
```

Use `pnpm install --frozen-lockfile` in CI.

### Python

Install the models from the release tag (D-17).

```sh
pip install "git+https://github.com/ELCODE-org/elcode-contracts@v0.8.0#subdirectory=generated/python"
```

The AI team needs read access to `ELCODE-org/elcode-contracts`. In the AI team's CI, configure Git to authenticate the clone with a token that has `Contents: read` on that repository, such as a GitHub App installation token with that access.
