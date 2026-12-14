# Changelog

## 0.8.0 - 2026-12-14

### Added

- `operation-usage` and `operation-usage-entry`: what a finished operation used, as the AI service reports it. The service's processing time, and per model and kind (`text`, `vision`, `image`, `embedding`) the sends including repairs and failures, the reported tokens and the provider's reported cost as a decimal string with its ISO 4217 currency. A missing cost is null, never zero, and `unpriced_requests` counts the sends without one (D-49).

### Changed

- `operation-status-not-failed` and `operation-status-failed` (and `operation-status`) accept an optional `usage` object, sent with a finished state only. Bumped to schema version 3. The wire version stays 2, and a status without `usage` is unchanged.
- **Order for services:** a consumer on 0.7.0 or earlier rejects a status that carries `usage`. The API installs 0.8.0 before any AI service sends it.

## 0.7.0 - 2026-12-09

### Added

- `OperationInputs` and `OperationOutputs`: the generated input and output type for each operation type, built from the same table as `operationSchemas`.
- `isOperationInput(type, value)` and `isOperationOutput(type, value)`: type guards that validate like `validateOperationInput` and `validateOperationOutput` and narrow the value to the operation's generated type.

## 0.6.0 - 2026-12-08

### Added

- Optional photo sources for visual drafts, with shared-bucket keys for reading the snapshot's pinned photos.
- The `content.remove_background` operation, which returns a generated mask asset for a pinned photo revision.

### Changed

- Updated the operation registry and its dependent schema lock versions. AI requests and results continue to use wire version 2.

## 0.5.0 - 2026-12-08

### Added

- Optional brand-role decorations, text styling and backing chips for poster templates.

### Changed

- Redesigned six posters with distinct sports-inspired compositions and bumped their template versions to 2.0.0.
- Bumped the poster-template and poster-template-text-slot schema versions to 2. Existing template payloads remain valid.

## 0.4.0 - 2026-12-07

### Added

- Seven poster templates, their catalogue and shared validation schemas.

### Changed

- Design documents now require format 2. Layers support rotation, visibility, locking, shadows, off-canvas bounds, text layout, image crops and polygon shapes with gradients.
- Visual draft and background regeneration outputs now require an ordered `background_candidates` list.

### Deprecated

- `openapi/elcode-api.openapi.json`, the `api-*` schemas (`api-brand`, `api-brand-list`, `api-error`, `api-health-live`, `api-health-ready`, `api-operation`, `api-operation-created`) and their fixtures. The HTTP API description and its response schemas now live in `elcode-api`, and the web app generates its types from there (D-28). They are no longer updated and are removed in the next AI release.

## 0.3.0 - 2026-11-23

### Added

- Contracts and fixtures for `content.generate_captions`, `content.rewrite_caption_field`, `content.clarify`, `content.generate_visual_draft`, `content.regenerate_background` and `content.interpret_feedback`, with generated TypeScript types and Pydantic models.
- The embedded context snapshot and provisional editable design document, plus provisional `generated_assets` records in both visual outputs.
- The `unsupported_language` and `needs_input` error codes.
- Non-retryable file errors `file_unreadable`, `no_text_layer`, `unsupported_file_type` and `file_too_large`, for ingestion (parsing and photos).
- Optional `prices` in the caption brief, the `content-price` schema, and a C6 claim variant for prices supported by the brief.
- Contracts and fixtures for `ingestion.parse_document`, `ingestion.screen_passages`, `ingestion.classify_source`, `ingestion.extract_evidence`, `ingestion.describe_photo`, `ingestion.embed_texts`, `ingestion.detect_conflicts`, `ingestion.generate_questions`, `ingestion.analyse_answers` and `ingestion.suggest_answers`, with generated TypeScript types and Pydantic models.
- Non-retryable file errors `file_unreadable`, `no_text_layer`, `unsupported_file_type` and `file_too_large`.

### Changed

- The AI operation envelope moves to `schema_version` 2 (requests, submissions, statuses and results). Operation requests and results now require `brand_id` (breaking for 0.1.0 and 0.2.0 senders).
- Operation statuses can report the current or last pipeline `stage`. Result provenance can include per-call records, snapshot metadata and image seeds.
- Content operations use envelope revision pins and snapshot IDs, and report `warnings`, `needs_input` and `injection_suspected` in their outputs.
- `content-asset-id` accepts hyphens, so the app's `asset_<uuid>` ids are valid.
- Operation-input fixtures embed the minimal ElCode snapshot; the full, sparse and second-brand snapshots remain `context-snapshot` fixtures.
- Product prices come from the post brief, and `price` is no longer a fact type (D-23).
- Facts, passages, photos and logos in the context snapshot carry a required `brand_id`, so the AI service can drop any item from another brand.
- `operation-type` v2 includes the ten ingestion operations. The envelope stays at `schema_version` 2 (version 2 was never released), so `operation-request`, `operation-result` and `api-operation` are unchanged.
- `ingestion.analyse_answers` requires one pin per answer (`answer_revision`) and `answer_id` is a UUID that identifies the answer revision. `ingestion.suggest_answers` and `ingestion.detect_conflicts` require `source_revision` pins for the sources behind their evidence or statements. `embed_texts` and `generate_questions` need no pins.
- `source_revision_id` in the `ingestion.parse_document` and `ingestion.describe_photo` inputs is a UUID, equal to the `record_id` of the request's `source_revision` pin.
- `extract_evidence` items have no `fact` type; the ledger's own types are the fact types.

## 0.2.1 - 2026-11-23

### Added

- `api-brand` and `api-brand-list` response schemas with fixtures and generated types and models.
- `GET /brands` and `POST /brands` routes in the OpenAPI description (public API 0.2.0).

### Changed

- `api-error` lists the `BRAND_EXISTS` code.

## 0.2.0 - 2026-11-21

### Added

- Generated OpenAPI description of the public HTTP API, shipped in the package.
- Public `api-*` response schemas, fixtures, and generated TypeScript and Python models.
- Redocly recommended OpenAPI lint, including relative schema reference resolution.

### Changed

- None to existing schemas.

## 0.1.0 - 2026-11-19

### Added

- JSON Schemas for AI operation requests, submissions, statuses and results, with shared error, provenance and revision reference formats.
- The `system.echo` operation contract for checking the operation pipeline, with input and output schemas.
- Valid and invalid fixtures for every schema and a lockfile that records schema version hashes.
- Generated TypeScript types and an Ajv-backed `validate()` helper, operation validators, schemas and fixtures in `@elcode-org/contracts`.
- Generated Pydantic v2 models and schema and operation model mappings in the installable `elcode-contracts` Python package.
