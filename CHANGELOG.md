# Changelog

## 0.2.0 - Unreleased

### Added

- Contracts and fixtures for `content.generate_captions`, `content.rewrite_caption_field`, `content.clarify`, `content.generate_visual_draft`, `content.regenerate_background` and `content.interpret_feedback`, with generated TypeScript types and Pydantic models.
- The embedded context snapshot and provisional editable design document, plus provisional `generated_assets` records in both visual outputs.
- The `unsupported_language` and `needs_input` error codes.

### Changed

- Operation requests and results now require `brand_id` (breaking for 0.1.0 senders).
- Operation statuses can report the current or last pipeline `stage`. Result provenance can include per-call records, snapshot metadata and image seeds.
- Content operations use envelope revision pins and snapshot IDs, and report `warnings`, `needs_input` and `injection_suspected` in their outputs.

## 0.1.0 - 2026-11-19

### Added

- JSON Schemas for AI operation requests, submissions, statuses and results, with shared error, provenance and revision reference formats.
- The `system.echo` operation contract for checking the operation pipeline, with input and output schemas.
- Valid and invalid fixtures for every schema and a lockfile that records schema version hashes.
- Generated TypeScript types and an Ajv-backed `validate()` helper, operation validators, schemas and fixtures in `@elcode-org/contracts`.
- Generated Pydantic v2 models and schema and operation model mappings in the installable `elcode-contracts` Python package.
